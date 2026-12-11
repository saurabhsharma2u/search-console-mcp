import { queryAnalytics } from './analytics.js';
import { detectGenAIQueries, GenAIDetectionResult } from '../../common/tools/genai-queries.js';

export type GoogleGenAISearchType = 'web' | 'webMultimodal' | 'discover';

export interface GoogleOfficialGenAIStats {
  scope: 'generativeAi';
  searchType: GoogleGenAISearchType;
  startDate: string;
  endDate: string;
  totals: {
    clicks: number;
    impressions: number;
    ctr: number;
  };
  topPages: Array<{
    page: string;
    clicks: number;
    impressions: number;
    ctr: number;
  }>;
  error?: string;
}

export interface GoogleGenAIDetectionResult extends GenAIDetectionResult {
  officialStats?: GoogleOfficialGenAIStats;
}

export const GOOGLE_GENAI_CAVEAT =
  "officialStats uses Google Search Console's official `scope: \"generativeAi\"` API " +
  "(AI Overviews, AI Mode, Discover AI; data from May 18, 2026). Because Google's " +
  "generativeAi scope omits query-level breakdowns and position, the `queries` list " +
  "remains a heuristic estimate on regular query data and is an undercount.";

/**
 * Fetch official Google Search Console generative-AI performance stats
 * (`scope: "generativeAi"`) AND detect likely conversational "fanout" queries
 * via the query-level heuristic.
 *
 * @param siteUrl - GSC site property URL.
 * @param options - Lookback window, search type, and threshold options.
 * @returns A {@link GoogleGenAIDetectionResult} with official AI stats and heuristic queries.
 */
export async function detectGenAIQueriesGoogle(
  siteUrl: string,
  options: {
    days?: number;
    minImpressions?: number;
    includePages?: boolean;
    type?: GoogleGenAISearchType;
  } = {}
): Promise<GoogleGenAIDetectionResult> {
  const { days = 28, minImpressions = 1, includePages = false, type = 'web' } = options;

  const endDate = new Date();
  endDate.setDate(endDate.getDate() - 3); // GSC data delay
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - days);

  const startStr = startDate.toISOString().split('T')[0];
  const endStr = endDate.toISOString().split('T')[0];
  const dimensions = includePages ? ['query', 'page'] : ['query'];

  const [queryRows, officialTotalsRes, officialPagesRes] = await Promise.all([
    queryAnalytics({
      siteUrl,
      startDate: startStr,
      endDate: endStr,
      dimensions,
      limit: 10000,
    }),
    queryAnalytics({
      siteUrl,
      startDate: startStr,
      endDate: endStr,
      type,
      scope: 'generativeAi',
      dimensions: [],
      rowLimit: 1,
    }).then(
      data => ({ ok: true as const, data }),
      err => ({ ok: false as const, error: (err as Error).message })
    ),
    queryAnalytics({
      siteUrl,
      startDate: startStr,
      endDate: endStr,
      type,
      scope: 'generativeAi',
      dimensions: ['page'],
      rowLimit: 100,
    }).then(
      data => ({ ok: true as const, data }),
      err => ({ ok: false as const, error: (err as Error).message })
    ),
  ]);

  const rows = queryRows;

  const input = rows.map(row => {
    const withPages = {
      query: row.keys?.[0] ?? '',
      impressions: row.impressions ?? 0,
      clicks: row.clicks ?? 0,
      ctr: row.ctr ?? 0,
      position: row.position ?? 0,
      page: row.keys?.[1] ?? '',
    };
    return withPages;
  });

  // If we fetched query+page, roll pages up per query before detection but keep
  // the page list for enrichment.
  const byQuery = new Map<string, { impressions: number; clicks: number; posImpSum: number; pages: string[] }>();
  for (const row of input) {
    const existing = byQuery.get(row.query);
    if (existing) {
      existing.impressions += row.impressions;
      existing.clicks += row.clicks;
      existing.posImpSum += row.position * row.impressions;
      if (row.page) existing.pages.push(row.page);
    } else {
      byQuery.set(row.query, {
        impressions: row.impressions,
        clicks: row.clicks,
        posImpSum: row.position * row.impressions,
        pages: row.page ? [row.page] : [],
      });
    }
  }

  const aggregated = Array.from(byQuery.entries()).map(([query, v]) => ({
    query,
    impressions: v.impressions,
    clicks: v.clicks,
    ctr: v.impressions > 0 ? v.clicks / v.impressions : 0,
    position: v.impressions > 0 ? v.posImpSum / v.impressions : 0,
    pages: includePages ? v.pages : undefined,
  }));

  const heuristicResult = detectGenAIQueries(aggregated, { minImpressions });

  let officialStats: GoogleOfficialGenAIStats;
  if (officialTotalsRes.ok && officialPagesRes.ok) {
    const totalRow = officialTotalsRes.data[0];
    const topPages = officialPagesRes.data
      .filter(r => r.keys && r.keys[0])
      .map(r => ({
        page: r.keys![0],
        clicks: r.clicks ?? 0,
        impressions: r.impressions ?? 0,
        ctr: r.ctr ?? 0,
      }));

    officialStats = {
      scope: 'generativeAi',
      searchType: type,
      startDate: startStr,
      endDate: endStr,
      totals: {
        clicks: totalRow?.clicks ?? topPages.reduce((s, p) => s + p.clicks, 0),
        impressions: totalRow?.impressions ?? topPages.reduce((s, p) => s + p.impressions, 0),
        ctr: totalRow?.ctr ?? 0,
      },
      topPages,
    };
  } else {
    const errorMsg = !officialTotalsRes.ok
      ? officialTotalsRes.error
      : (!officialPagesRes.ok ? officialPagesRes.error : 'Unknown error');
    officialStats = {
      scope: 'generativeAi',
      searchType: type,
      startDate: startStr,
      endDate: endStr,
      totals: { clicks: 0, impressions: 0, ctr: 0 },
      topPages: [],
      error: errorMsg,
    };
  }

  return {
    ...heuristicResult,
    caveat: GOOGLE_GENAI_CAVEAT,
    officialStats,
  };
}
