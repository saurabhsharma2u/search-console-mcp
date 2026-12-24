import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from 'node:events';
import { fetchPublicHtml } from '../src/common/http/fetch-public-html.js';
import { validateSchema } from '../src/common/tools/schema-validator.js';

const mockLookup = vi.hoisted(() => vi.fn());
const mockHttpRequest = vi.hoisted(() => vi.fn());
const mockHttpsRequest = vi.hoisted(() => vi.fn());

vi.mock('node:dns', () => ({
    promises: {
        lookup: mockLookup
    }
}));

vi.mock('node:http', () => ({
    request: mockHttpRequest
}));

vi.mock('node:https', () => ({
    request: mockHttpsRequest
}));

// Keep the tool-level URL checks independent of schema validation.
vi.mock('@adobe/structured-data-validator', () => ({
    default: class { async validate() { return []; } }
}));

function createMockRequest(
    handler: (
        url: URL,
        options: any,
        callback: (res: any) => void
    ) => { statusCode: number; statusMessage?: string; headers?: Record<string, string>; body?: string; error?: Error }
) {
    return (url: URL, options: any, callback: (res: any) => void) => {
        const req: any = new EventEmitter();
        req.destroy = vi.fn((err?: Error) => {
            if (err) req.emit('error', err);
        });
        req.end = vi.fn(() => {
            const spec = handler(url, options, callback);
            if (spec.error) {
                queueMicrotask(() => req.emit('error', spec.error));
                return;
            }
            const res: any = new EventEmitter();
            res.statusCode = spec.statusCode;
            res.statusMessage = spec.statusMessage ?? '';
            res.headers = spec.headers ?? {};
            res.resume = vi.fn();
            res.destroy = vi.fn((err?: Error) => {
                if (err) res.emit('error', err);
            });
            queueMicrotask(() => {
                callback(res);
                if (spec.body !== undefined) {
                    res.emit('data', Buffer.from(spec.body, 'utf8'));
                }
                res.emit('end');
            });
        });
        return req;
    };
}

describe('SSRF protections (GHSA-phc9-w4pf-vp53)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockLookup.mockResolvedValue([{ address: '93.184.216.34', family: 4 }]);
    });

    it('should validate URL input and pin resolved IP', async () => {
        const html = `
            <html>
                <body>
                    <script type="application/ld+json">
                        { "@type": "Person", "name": "John" }
                    </script>
                </body>
            </html>
        `;
        mockHttpsRequest.mockImplementation(
            createMockRequest((_url, options) => {
                // Verify custom pinned lookup yields the pre-validated IP
                let singleAddr: string | undefined;
                let singleFamily: number | undefined;
                options.lookup('example.com', {}, (_err: any, addr: string, fam: number) => {
                    singleAddr = addr;
                    singleFamily = fam;
                });
                expect(options.agent).toBe(false);
                expect(singleAddr).toBe('93.184.216.34');
                expect(singleFamily).toBe(4);

                let allRes: any;
                options.lookup('example.com', { all: true }, (_err: any, addrs: any) => {
                    allRes = addrs;
                });
                expect(allRes).toEqual([{ address: '93.184.216.34', family: 4 }]);

                return { statusCode: 200, body: html };
            })
        );

        const result = await validateSchema('https://example.com', 'url');
        expect(result.valid).toBe(true);
        expect(result.schemas).toHaveLength(1);
        expect(mockLookup).toHaveBeenCalledTimes(1);
        expect(mockHttpsRequest).toHaveBeenCalledTimes(1);
    });

    it('should handle URL fetch error', async () => {
        mockHttpsRequest.mockImplementation(
            createMockRequest(() => ({
                statusCode: 404,
                statusMessage: 'private detail'
            }))
        );

        const result = await validateSchema('https://example.com', 'url');
        expect(result.valid).toBe(false);
        expect(result.errors).toEqual(['Fetch error: Failed to fetch URL: 404']);
    });

    it('should handle URL fetch exception', async () => {
        mockHttpsRequest.mockImplementation(
            createMockRequest(() => ({
                statusCode: 0,
                error: new Error('connect failed at 10.0.0.2')
            }))
        );

        const result = await validateSchema('https://example.com', 'url');
        expect(result.valid).toBe(false);
        expect(result.errors[0]).toBe('Fetch error: Network request failed');
    });

    it('keeps private DNS answers and resolver errors out of tool results', async () => {
        mockLookup.mockResolvedValueOnce([{ address: '10.0.0.2', family: 4 }])
            .mockRejectedValueOnce(new Error('lookup via 10.0.0.2'))
            .mockResolvedValueOnce([]);
        for (let attempt = 0; attempt < 3; attempt++) {
            const result = await validateSchema('https://example.com', 'url');
            expect(result.valid).toBe(false);
            expect(JSON.stringify(result)).not.toContain('10.0.0.2');
        }
        expect(mockHttpsRequest).not.toHaveBeenCalled();
    });

    it('expires during DNS and ignores late answers', async () => {
        vi.useFakeTimers();
        try {
            let finish!: (answers: unknown[]) => void;
            mockLookup.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
            const result = validateSchema('https://example.com', 'url');
            await vi.advanceTimersByTimeAsync(10_000);
            finish([{ address: '93.184.216.34', family: 4 }]);
            await vi.advanceTimersByTimeAsync(0);
            expect(mockHttpsRequest).not.toHaveBeenCalled();
            expect((await result).errors[0]).toMatch(/timed out/i);
        } finally {
            vi.useRealTimers();
        }
    });

    it('handles a DNS rejection after the deadline', async () => {
        vi.useFakeTimers();
        try {
            mockLookup.mockImplementationOnce(() => new Promise((_, reject) =>
                setTimeout(() => reject(new Error('late DNS failure')), 10_001)));
            const result = validateSchema('https://example.com', 'url');
            await vi.advanceTimersByTimeAsync(10_001);
            expect((await result).errors[0]).toMatch(/timed out/i);
            expect(mockHttpsRequest).not.toHaveBeenCalled();
        } finally {
            vi.useRealTimers();
        }
    });

    it('shares one deadline across redirects and aborts the active request', async () => {
        vi.useFakeTimers();
        try {
            mockLookup.mockImplementationOnce(() => new Promise(resolve =>
                setTimeout(() => resolve([{ address: '93.184.216.34', family: 4 }]), 6000)));
            mockHttpsRequest.mockImplementationOnce(createMockRequest(() => ({
                statusCode: 302, headers: { location: '/next' }
            }))).mockImplementationOnce(() => Object.assign(new EventEmitter(), { end: vi.fn() }));
            const result = validateSchema('https://example.com', 'url');
            await vi.advanceTimersByTimeAsync(10_000);
            const [url, options] = mockHttpsRequest.mock.calls[1];
            expect(url.pathname).toBe('/next');
            expect(options.signal.aborted).toBe(true);
            mockHttpsRequest.mock.results[1].value.emit('error', new Error('late request failure'));
            expect((await result).errors[0]).toMatch(/timed out/i);
        } finally {
            vi.useRealTimers();
        }
    });

    it.each([302, 404, 200])('destroys unused or oversized response (%i)', async statusCode => {
        const res = Object.assign(new EventEmitter(), {
            statusCode, headers: { location: '/next' }, destroyed: false,
            destroy: vi.fn(() => { res.destroyed = true; })
        });
        mockHttpRequest.mockImplementationOnce((_url, _opts, callback) =>
            Object.assign(new EventEmitter(), { end() {
                callback(res);
                if (statusCode === 200) {
                    res.emit('data', Buffer.alloc(5 * 1024 * 1024 + 1));
                    res.emit('data', Buffer.from('buffered after destruction'));
                }
                res.emit('end');
            } }));
        await expect(fetchPublicHtml('http://example.com', 0)).rejects.toThrow(
            statusCode === 200 ? /maximum size/ : statusCode === 302 ? /redirects/ : /404/
        );
        expect(res.destroy).toHaveBeenCalledTimes(1);
        expect(mockHttpRequest.mock.calls[0][1].agent).toBe(false);
    });

    it('blocks non-http(s) URL schemes', async () => {
        await expect(fetchPublicHtml('file:///etc/passwd')).rejects.toThrow(/Unsupported URL protocol/i);
        await expect(fetchPublicHtml('ftp://example.com/file')).rejects.toThrow(/Unsupported URL protocol/i);
        await expect(fetchPublicHtml('javascript:alert(1)')).rejects.toThrow(/Unsupported URL protocol/i);
        expect(mockHttpRequest).not.toHaveBeenCalled();
        expect(mockHttpsRequest).not.toHaveBeenCalled();
    });

    it('blocks validateSchema calls to loopback/private/metadata URLs', async () => {
        const res1 = await validateSchema('http://127.0.0.1:8080/admin', 'url');
        expect(res1.valid).toBe(false);
        expect(res1.errors[0]).toMatch(/non-public/i);

        const res2 = await validateSchema('http://169.254.169.254/latest/meta-data/', 'url');
        expect(res2.valid).toBe(false);
        expect(res2.errors[0]).toMatch(/non-public/i);

        const res3 = await validateSchema('http://[::1]:3000/', 'url');
        expect(res3.valid).toBe(false);
        expect(res3.errors[0]).toMatch(/non-public/i);

        expect(mockHttpRequest).not.toHaveBeenCalled();
        expect(mockHttpsRequest).not.toHaveBeenCalled();
    });

    it('blocks redirects to private hosts or disallowed schemes', async () => {
        mockHttpsRequest.mockImplementation(
            createMockRequest(() => ({
                statusCode: 302,
                statusMessage: 'Found',
                headers: { location: 'http://127.0.0.1:8080/internal' }
            }))
        );

        const res = await validateSchema('https://example.com/start', 'url');
        expect(res.valid).toBe(false);
        expect(res.errors[0]).toMatch(/non-public/i);
        expect(mockHttpsRequest).toHaveBeenCalledTimes(1);
        expect(mockHttpRequest).not.toHaveBeenCalled();

        mockHttpsRequest.mockClear();
        mockHttpsRequest.mockImplementation(
            createMockRequest(() => ({
                statusCode: 301,
                statusMessage: 'Moved Permanently',
                headers: { location: 'file:///etc/passwd' }
            }))
        );

        await expect(fetchPublicHtml('https://example.com/start')).rejects.toThrow(/Unsupported URL protocol/i);
    });

    it('follows valid redirects between public hosts and enforces redirect cap', async () => {
        mockHttpsRequest
            .mockImplementationOnce(
                createMockRequest(() => ({
                    statusCode: 301,
                    statusMessage: 'Moved',
                    headers: { location: 'https://www.example.com/final' }
                }))
            )
            .mockImplementationOnce(
                createMockRequest(() => ({
                    statusCode: 200,
                    body: '<html>ok</html>'
                }))
            );

        const body = await fetchPublicHtml('https://example.com/old');
        expect(body).toBe('<html>ok</html>');
        expect(mockHttpsRequest).toHaveBeenCalledTimes(2);

        mockHttpsRequest.mockReset();
        mockHttpsRequest.mockImplementation(
            createMockRequest(() => ({
                statusCode: 302,
                statusMessage: 'Found',
                headers: { location: 'https://example.com/loop' }
            }))
        );

        await expect(fetchPublicHtml('https://example.com/loop', 2)).rejects.toThrow(/Too many redirects/i);
        expect(mockHttpsRequest).toHaveBeenCalledTimes(3);
    });
});
