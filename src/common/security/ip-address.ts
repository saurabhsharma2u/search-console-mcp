import * as dns from 'node:dns';
import * as net from 'node:net';

/** Address policy failures contain no hostnames or DNS answers. */
export class AddressPolicyError extends Error {}

const blocked = new net.BlockList();
const ipv4Ranges = [
    ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
    ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
    ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
    ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]
] as const;

for (const [address, prefix] of ipv4Ranges) {
    blocked.addSubnet(address, prefix);
    // Apply the same policy to IPv4-mapped addresses and well-known NAT64.
    blocked.addSubnet(`::ffff:${address}`, 96 + prefix, 'ipv6');
    blocked.addSubnet(`64:ff9b::${address}`, 96 + prefix, 'ipv6');
}

// Only consider global unicast and the two explicitly handled translation prefixes.
const candidates = new net.BlockList();
candidates.addSubnet('2000::', 3, 'ipv6');
candidates.addSubnet('::ffff:0:0', 96, 'ipv6');
candidates.addSubnet('64:ff9b::', 96, 'ipv6');
blocked.addSubnet('2001::', 23, 'ipv6'); // Special-purpose assignments
blocked.addSubnet('2001:db8::', 32, 'ipv6'); // Documentation
blocked.addSubnet('2002::', 16, 'ipv6'); // 6to4
blocked.addSubnet('3fff::', 20, 'ipv6'); // Documentation

/** Reject malformed, scoped, and non-public addresses before opening a connection. */
export function isPrivateOrReservedIp(ip: string): boolean {
    const clean = ip.startsWith('[') && ip.endsWith(']') ? ip.slice(1, -1) : ip;
    if (net.isIPv4(clean)) return blocked.check(clean);
    if (!net.isIPv6(clean) || clean.includes('%')) return true;
    return !candidates.check(clean, 'ipv6') || blocked.check(clean, 'ipv6');
}

/**
 * Resolves a hostname and validates that every returned address is publicly routable.
 * IP literals are checked directly without invoking DNS.
 */
export async function resolvePublicAddress(
    hostname: string
): Promise<{ address: string; family: 4 | 6 }> {
    const cleanHost = hostname.startsWith('[') && hostname.endsWith(']')
        ? hostname.slice(1, -1)
        : hostname;
    const lower = cleanHost.toLowerCase().replace(/\.$/, '');

    if (!lower || lower === 'localhost' || lower.endsWith('.localhost')) {
        throw new AddressPolicyError('Refusing non-public host');
    }

    const literalVersion = net.isIP(cleanHost);
    if (literalVersion !== 0) {
        if (isPrivateOrReservedIp(cleanHost)) {
            throw new AddressPolicyError('Refusing non-public host');
        }
        return { address: cleanHost, family: literalVersion as 4 | 6 };
    }

    const results = await dns.promises.lookup(cleanHost, { all: true, verbatim: true });
    if (!results.length) {
        throw new AddressPolicyError('Failed to resolve host');
    }

    for (const entry of results) {
        if (isPrivateOrReservedIp(entry.address)) {
            throw new AddressPolicyError('Refusing non-public host');
        }
    }

    return {
        address: results[0].address,
        family: (results[0].family === 6 ? 6 : 4)
    };
}
