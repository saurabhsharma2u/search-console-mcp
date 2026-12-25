import type * as dns from 'node:dns';
import * as http from 'node:http';
import * as https from 'node:https';
import { AddressPolicyError, resolvePublicAddress } from '../security/ip-address.js';

// Only locally authored messages may be returned to the MCP client.
class PublicFetchError extends Error {}

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB
const USER_AGENT = 'Mozilla/5.0 (compatible; SearchConsoleMCP/2.0)';
const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

/**
 * Performs a single HTTP(S) GET request pinned to the already-validated IP address
 * to prevent DNS rebinding (TOCTOU) between validation and connection.
 */
function requestPinned(
    parsed: URL,
    address: string,
    family: 4 | 6,
    signal: AbortSignal
): Promise<{ statusCode: number; location?: string; body?: string }> {
    return new Promise((resolve, reject) => {
        const transport = parsed.protocol === 'https:' ? https : http;
        const pinnedLookup = (
            _hostname: string,
            options: dns.LookupOptions | ((err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void),
            callback?: (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void
        ) => {
            const cb = typeof options === 'function' ? options : callback!;
            const opts = typeof options === 'function' ? {} : options;
            if (opts && opts.all) {
                cb(null, [{ address, family }]);
            } else {
                cb(null, address, family);
            }
        };

        const req = transport.request(
            parsed,
            {
                method: 'GET',
                headers: { 'User-Agent': USER_AGENT },
                lookup: pinnedLookup as any,
                agent: false,
                signal
            },
            (res) => {
                const statusCode = res.statusCode ?? 0;
                if (statusCode < 200 || statusCode >= 300) {
                    const location = res.headers.location;
                    res.destroy();
                    resolve({ statusCode, location });
                    return;
                }

                const chunks: Buffer[] = [];
                let totalBytes = 0;

                res.on('data', (chunk: Buffer) => {
                    if (res.destroyed) return;
                    totalBytes += chunk.length;
                    if (totalBytes > MAX_RESPONSE_BYTES) {
                        res.destroy();
                        reject(new PublicFetchError(`Response exceeded maximum size of ${MAX_RESPONSE_BYTES} bytes`));
                        return;
                    }
                    chunks.push(chunk);
                });

                res.on('end', () => {
                    resolve({
                        statusCode,
                        body: Buffer.concat(chunks).toString('utf8')
                    });
                });

                res.on('error', reject);
            }
        );

        req.on('error', reject);
        req.end();
    });
}

/**
 * Fetches HTML from a public HTTP(S) URL with SSRF protections:
 * - Allows only http: and https: schemes
 * - Resolves and validates every returned IP against non-public ranges
 * - Pins the TCP connection to the validated IP (prevents DNS rebinding)
 * - Manually follows redirects while re-validating each target
 */
export async function fetchPublicHtml(
    urlString: string,
    maxRedirects: number = MAX_REDIRECTS
): Promise<string> {
    // DNS lookups cannot be cancelled. Race each step so a late answer
    // cannot start a connection after the operation has expired.
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
            reject(new PublicFetchError(`Request timed out after ${FETCH_TIMEOUT_MS}ms`));
            controller.abort();
        }, FETCH_TIMEOUT_MS);
    });

    try {
        let currentUrl = urlString;

        for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount++) {
            let parsed: URL;
            try {
                parsed = new URL(currentUrl);
            } catch {
                throw new PublicFetchError('Invalid URL');
            }

            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                throw new PublicFetchError('Unsupported URL protocol');
            }

            const lookupPromise = resolvePublicAddress(parsed.hostname);
            lookupPromise.catch(() => {});
            const { address, family } = await Promise.race([lookupPromise, deadline]);

            const reqPromise = requestPinned(parsed, address, family, controller.signal);
            reqPromise.catch(() => {});
            const res = await Promise.race([reqPromise, deadline]);

            if (REDIRECT_STATUS_CODES.has(res.statusCode) && res.location) {
                if (redirectCount === maxRedirects) {
                    throw new PublicFetchError(`Too many redirects (max ${maxRedirects})`);
                }
                currentUrl = new URL(res.location, parsed).toString();
                continue;
            }

            if (res.statusCode < 200 || res.statusCode >= 300) {
                throw new PublicFetchError(`Failed to fetch URL: ${res.statusCode}`);
            }

            return res.body ?? '';
        }

        throw new PublicFetchError(`Too many redirects (max ${maxRedirects})`);
    } catch (error) {
        if (error instanceof PublicFetchError || error instanceof AddressPolicyError) throw error;
        throw new PublicFetchError('Network request failed');
    } finally {
        clearTimeout(timer!);
    }
}
