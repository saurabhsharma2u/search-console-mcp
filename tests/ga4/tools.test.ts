import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getPagePerformance, getAITrafficReport } from '../../src/ga4/tools/analytics.js';
import { getRealtimeData } from '../../src/ga4/tools/realtime.js';
import * as clientModule from '../../src/ga4/client.js';

// Mock dependencies
const mockRunReport = vi.fn();
const mockBatchRunReports = vi.fn();
const mockRunRealtimeReport = vi.fn();

vi.mock('../../src/ga4/client.js', () => ({
    getGA4Client: vi.fn(),
    GA4Client: class {}
}));

describe('GA4 Tools', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (clientModule.getGA4Client as any).mockResolvedValue({
            runReport: mockRunReport,
            batchRunReports: mockBatchRunReports,
            runRealtimeReport: mockRunRealtimeReport
        });
    });

    it('getPagePerformance should call runReport and format results', async () => {
        mockRunReport.mockResolvedValue(
            {
                rows: [
                    {
                        dimensionValues: [{ value: '/home' }],
                        metricValues: [{ value: '100' }]
                    }
                ],
                dimensionHeaders: [{ name: 'pagePath' }],
                metricHeaders: [{ name: 'sessions' }]
            }
        );

        const result = await getPagePerformance('123', '2023-01-01', '2023-01-31', undefined, 10, undefined, 20);

        expect(mockRunReport).toHaveBeenCalled();
        expect(mockRunReport.mock.calls[0][0].limit).toBe(10);
        expect(mockRunReport.mock.calls[0][0].offset).toBe(20);
        expect(result).toEqual([{ pagePath: '/home', sessions: 100 }]);
    });

    it('getRealtimeData should call runRealtimeReport', async () => {
        mockRunRealtimeReport.mockResolvedValue([
            {
                rows: [],
                dimensionHeaders: [],
                metricHeaders: []
            }
        ]);

        await getRealtimeData('123');
        expect(mockRunRealtimeReport).toHaveBeenCalled();
    });

    it('getAITrafficReport should query AI referral sources and landing pages via batchRunReports', async () => {
        mockBatchRunReports.mockResolvedValue({
            reports: [
                {
                    rows: [
                        {
                            dimensionValues: [{ value: 'chatgpt.com' }, { value: 'referral' }],
                            metricValues: [{ value: '50' }, { value: '40' }, { value: '0.65' }, { value: '120' }, { value: '3' }]
                        }
                    ],
                    dimensionHeaders: [{ name: 'sessionSource' }, { name: 'sessionMedium' }],
                    metricHeaders: [
                        { name: 'sessions' },
                        { name: 'activeUsers' },
                        { name: 'engagementRate' },
                        { name: 'averageSessionDuration' },
                        { name: 'conversions' }
                    ]
                },
                {
                    rows: [
                        {
                            dimensionValues: [{ value: '/docs/guide' }, { value: 'chatgpt.com' }],
                            metricValues: [{ value: '35' }, { value: '28' }, { value: '0.7' }, { value: '2' }]
                        }
                    ],
                    dimensionHeaders: [{ name: 'landingPagePlusQueryString' }, { name: 'sessionSource' }],
                    metricHeaders: [
                        { name: 'sessions' },
                        { name: 'activeUsers' },
                        { name: 'engagementRate' },
                        { name: 'conversions' }
                    ]
                }
            ]
        });

        const result = await getAITrafficReport('123', '', '');

        expect(mockBatchRunReports).toHaveBeenCalledTimes(1);
        const batchArgs = mockBatchRunReports.mock.calls[0][0];
        expect(batchArgs.requests).toHaveLength(2);
        expect(batchArgs.requests[0].dateRanges).toEqual([{ startDate: '28daysAgo', endDate: 'today' }]);
        expect(batchArgs.requests[0].dimensionFilter.filter.fieldName).toBe('sessionSource');
        expect(result.sources).toEqual([
            {
                sessionSource: 'chatgpt.com',
                sessionMedium: 'referral',
                sessions: 50,
                activeUsers: 40,
                engagementRate: 0.65,
                averageSessionDuration: 120,
                conversions: 3
            }
        ]);
        expect(result.landingPages).toEqual([
            {
                landingPagePlusQueryString: '/docs/guide',
                sessionSource: 'chatgpt.com',
                sessions: 35,
                activeUsers: 28,
                engagementRate: 0.7,
                conversions: 2
            }
        ]);
        expect(result.note).toContain('generativeAi');
    });
});
