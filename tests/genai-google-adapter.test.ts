import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../src/google/tools/analytics.js", () => ({
  queryAnalytics: vi.fn(),
}));

import { detectGenAIQueriesGoogle } from "../src/google/tools/genai.js";
import { queryAnalytics } from "../src/google/tools/analytics.js";

describe("detectGenAIQueriesGoogle", () => {
  beforeEach(() => {
    vi.mocked(queryAnalytics).mockReset();
    vi.mocked(queryAnalytics).mockResolvedValue([]);
  });

  it("queries query+page when includePages is set and rolls pages up", async () => {
    vi.mocked(queryAnalytics).mockResolvedValue([
      { keys: ["write a plan", "/blog/a"], clicks: 2, impressions: 10, ctr: 0.2, position: 5 },
      { keys: ["write a plan", "/blog/b"], clicks: 1, impressions: 5, ctr: 0.2, position: 7 },
      { keys: ["cheap hosting", "/hosting"], clicks: 9, impressions: 100, ctr: 0.09, position: 3 },
    ]);

    const res = await detectGenAIQueriesGoogle("https://example.com/", { includePages: true });

    // Query + page dimensions requested.
    expect(queryAnalytics).toHaveBeenCalledWith(expect.objectContaining({ dimensions: ["query", "page"] }));

    const match = res.queries.find(q => q.query === "write a plan");
    expect(match).toBeDefined();
    // Aggregated across both pages.
    expect(match!.impressions).toBe(15);
    expect(match!.pages).toEqual(["/blog/a", "/blog/b"]);
    // Non-conversational query excluded.
    expect(res.queries.find(q => q.query === "cheap hosting")).toBeUndefined();
  });

  it("does not request page dimension when includePages is false", async () => {
    await detectGenAIQueriesGoogle("https://example.com/", { includePages: false });
    expect(queryAnalytics).toHaveBeenCalledWith(expect.objectContaining({ dimensions: ["query"] }));
  });

  it("applies the requested minImpressions", async () => {
    vi.mocked(queryAnalytics).mockResolvedValue([
      { keys: ["generate a list"], clicks: 0, impressions: 2, ctr: 0, position: 1 },
      { keys: ["write an outline"], clicks: 1, impressions: 40, ctr: 0.025, position: 2 },
    ]);
    const res = await detectGenAIQueriesGoogle("https://example.com/", { minImpressions: 10 });
    expect(res.queries.map(q => q.query)).toEqual(["write an outline"]);
  });

  it("fetches official scope: 'generativeAi' stats (totals and topPages) alongside heuristic queries", async () => {
    vi.mocked(queryAnalytics).mockImplementation(async (opts: any) => {
      if (opts.scope === "generativeAi" && opts.dimensions?.length === 0) {
        return [{ clicks: 42, impressions: 1200, ctr: 0.035 }];
      }
      if (opts.scope === "generativeAi" && opts.dimensions?.[0] === "page") {
        return [
          { keys: ["https://example.com/ai-guide"], clicks: 30, impressions: 800, ctr: 0.0375 },
          { keys: ["https://example.com/faq"], clicks: 12, impressions: 400, ctr: 0.03 },
        ];
      }
      return [{ keys: ["explain how it works"], clicks: 3, impressions: 25, ctr: 0.12, position: 4 }];
    });

    const res = await detectGenAIQueriesGoogle("https://example.com/", { type: "discover" });

    expect(queryAnalytics).toHaveBeenCalledWith(expect.objectContaining({
      scope: "generativeAi",
      type: "discover",
      dimensions: [],
    }));
    expect(queryAnalytics).toHaveBeenCalledWith(expect.objectContaining({
      scope: "generativeAi",
      type: "discover",
      dimensions: ["page"],
    }));
    expect(res.officialStats).toEqual({
      scope: "generativeAi",
      searchType: "discover",
      startDate: expect.any(String),
      endDate: expect.any(String),
      totals: { clicks: 42, impressions: 1200, ctr: 0.035 },
      topPages: [
        { page: "https://example.com/ai-guide", clicks: 30, impressions: 800, ctr: 0.0375 },
        { page: "https://example.com/faq", clicks: 12, impressions: 400, ctr: 0.03 },
      ],
    });
    expect(res.queries).toHaveLength(1);
  });

  it("gracefully records an error in officialStats if generativeAi scope fails", async () => {
    vi.mocked(queryAnalytics).mockImplementation(async (opts: any) => {
      if (opts.scope === "generativeAi") {
        throw new Error("generativeAi scope unavailable before 2026-05-18");
      }
      return [{ keys: ["write a plan"], clicks: 1, impressions: 10, ctr: 0.1, position: 2 }];
    });

    const res = await detectGenAIQueriesGoogle("https://example.com/");

    expect(res.queries).toHaveLength(1);
    expect(res.officialStats?.error).toContain("generativeAi scope unavailable");
    expect(res.officialStats?.totals).toEqual({ clicks: 0, impressions: 0, ctr: 0 });
  });
});
