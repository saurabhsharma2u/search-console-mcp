import * as googleGenAI from "../../google/tools/genai.js";
import * as bingGenAI from "../../bing/tools/genai.js";
import { executeParallel } from "../../common/utils/parallel.js";

/**
 * genai_query_insights: Generative-AI / AI-Mode insights across Google and Bing.
 *
 * Google provides official generative-AI stats (clicks, impressions, CTR by page)
 * via Search Console's `scope: "generativeAi"` API, combined with heuristic
 * query-level detection (since Google's generativeAi scope omits queries).
 * Bing does not yet expose an AI Performance API, so Bing uses heuristic
 * matching on query-level performance data.
 */
export async function genaiQueryInsightsHandler(args: {
  siteUrl: string;
  days?: number;
  engine?: "google" | "bing" | "all";
  includePages?: boolean;
  minImpressions?: number;
  type?: "web" | "webMultimodal" | "discover";
}) {
  const engine = args.engine ?? "all";
  const days = args.days ?? 28;
  const includePages = args.includePages ?? false;
  const minImpressions = args.minImpressions ?? 1;

  const googleOptions = {
    days,
    minImpressions,
    includePages,
    ...(args.type !== undefined ? { type: args.type } : {}),
  };

  const results = await executeParallel({
    google: (engine === "google" || engine === "all")
      ? () => googleGenAI.detectGenAIQueriesGoogle(args.siteUrl, googleOptions)
      : null,
    bing: (engine === "bing" || engine === "all")
      ? () => bingGenAI.detectGenAIQueriesBing(args.siteUrl, { minImpressions, includePages })
      : null,
  });

  return {
    content: [{ type: "text", text: JSON.stringify(results, null, 2) }]
  };
}
