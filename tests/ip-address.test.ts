import { describe, it, expect, vi, beforeEach } from 'vitest';
import { isPrivateOrReservedIp, resolvePublicAddress } from '../src/common/security/ip-address.js';

const mockLookup = vi.hoisted(() => vi.fn());
vi.mock('node:dns', () => ({
    promises: {
        lookup: mockLookup
    }
}));

describe('Public IP address policy', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
    });

    it.each([
        ['0.0.0.0', true],
        ['10.0.0.1', true],
        ['10.255.255.255', true],
        ['100.64.0.1', true],
        ['127.0.0.1', true],
        ['127.255.255.254', true],
        ['169.254.169.254', true],
        ['172.16.0.1', true],
        ['172.31.255.255', true],
        ['192.168.1.1', true],
        ['198.18.0.1', true],
        ['224.0.0.1', true],
        ['240.0.0.1', true],
        ['255.255.255.255', true],
        ['::', true],
        ['::1', true],
        ['[::1]', true],
        ['::ffff:127.0.0.1', true],
        ['::ffff:7f00:1', true],
        ['::ffff:169.254.169.254', true],
        ['64:ff9b::127.0.0.1', true],
        ['fc00::1', true],
        ['fd12:3456::1', true],
        ['fe80::1', true],
        ['ff02::1', true],
        ['2001:db8::1', true],
        ['not-an-ip', true],
        ['192.88.99.1', true],
        ['2001:1::1', true],
        ['2002::1', true],
        ['3fff::1', true],
        ['2606:2800::1%eth0', true],
        ['64:ff9b::808:808', false],
        ['::ffff:ac10:1', true],
        ['::ffff:ac0f:ffff', false],
        ['64:ff9b::ac1f:ffff', true],
        ['64:ff9b::ac20:0', false],
        ['93.184.216.34', false],
        ['1.1.1.1', false],
        ['8.8.8.8', false],
        ['172.15.255.255', false],
        ['172.32.0.1', false],
        ['2606:2800:220:1:248:1893:25c8:1946', false],
        ['::ffff:93.184.216.34', false]
    ])('isPrivateOrReservedIp(%s) === %s', (ip, expected) => {
        expect(isPrivateOrReservedIp(ip)).toBe(expected);
    });

    it.each(['localhost.', 'Sub.LocalHost.'])('rejects %s before DNS', async host => {
        await expect(resolvePublicAddress(host)).rejects.toThrow(/non-public/i);
        expect(mockLookup).not.toHaveBeenCalled();
    });

    it('rejects localhost and IP literals without invoking DNS', async () => {
        await expect(resolvePublicAddress('localhost')).rejects.toThrow(/non-public/i);
        await expect(resolvePublicAddress('sub.localhost')).rejects.toThrow(/non-public/i);
        await expect(resolvePublicAddress('127.0.0.1')).rejects.toThrow(/non-public/i);
        await expect(resolvePublicAddress('[::1]')).rejects.toThrow(/non-public/i);
        await expect(resolvePublicAddress('169.254.169.254')).rejects.toThrow(/non-public/i);
        expect(mockLookup).not.toHaveBeenCalled();

        const pub = await resolvePublicAddress('93.184.216.34');
        expect(pub).toEqual({ address: '93.184.216.34', family: 4 });
        expect(mockLookup).not.toHaveBeenCalled();
    });

    it('rejects hostnames if any resolved address is non-public', async () => {
        mockLookup.mockResolvedValue([
            { address: '93.184.216.34', family: 4 },
            { address: '127.0.0.1', family: 4 }
        ]);
        await expect(resolvePublicAddress('dual.example.com')).rejects.toThrow(/non-public/i);
    });

});
