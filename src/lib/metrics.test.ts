import { expect, test } from "vitest";
import { findMentions } from "./extract";
import { computeMetrics, dailyVisibility, latestFailures } from "./metrics";

test("findMentions ranks by first appearance, matches aliases, respects word boundaries", () => {
  const answer = "Top picks: HubSpot, then Salesforce CRM. Some prefer hub spot... Pipedrivers aside.";
  const m = findMentions(answer, [
    { name: "Salesforce", aliases: [], isOwn: true },
    { name: "HubSpot", aliases: ["hub spot"], isOwn: false },
    { name: "Pipedrive", aliases: [], isOwn: false },
  ]);
  expect(m).toEqual([
    { brand: "HubSpot", isOwn: false, position: 1 },
    { brand: "Salesforce", isOwn: true, position: 2 },
  ]);
});

test("computeMetrics", () => {
  const m = computeMetrics(
    [
      {
        engine: "chatgpt",
        mentions: [
          { brand: "Acme", is_own: true, position: 2, sentiment: 80 },
          { brand: "Rival", is_own: false, position: 1, sentiment: 60 },
        ],
        citations: [{ domain: "blog.acme.com" }, { domain: "g2.com" }],
      },
      { engine: "gemini", mentions: [{ brand: "Rival", is_own: false, position: 1, sentiment: null }], citations: [{ domain: "g2.com" }] },
    ],
    "acme.com",
  );
  expect(m.visibility).toBe(0.5);
  expect(m.avgPosition).toBe(2);
  expect(m.shareOfVoice).toBeCloseTo(1 / 3);
  expect(m.avgSentiment).toBe(80);
  expect(m.citationRate).toBe(0.5);
  expect(m.leaderboard[0]).toEqual({ brand: "Rival", mentions: 2, shareOfVoice: 2 / 3 });
  expect(m.topSources[0].domain).toBe("g2.com");
});

test("dailyVisibility fills every day and leaves empty days null", () => {
  const run = (day: string, brands: string[]) => ({
    engine: "x",
    created_at: `${day}T10:00:00Z`,
    citations: [],
    mentions: brands.map((brand, i) => ({ brand, is_own: brand === "Acme", position: i + 1, sentiment: null })),
  });
  const v = dailyVisibility(
    [run("2026-12-01", ["Acme"]), run("2026-12-01", ["Rival"]), run("2026-12-03", ["Acme", "Rival"])],
    ["Acme", "Rival"],
    new Date("2026-12-01T15:00:00Z"),
    new Date("2026-12-03T23:00:00Z"),
  );
  expect(v.days).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"]);
  expect(v.series[0]).toEqual({ brand: "Acme", points: [0.5, null, 1] });
  expect(v.series[1].points).toEqual([0.5, null, 1]);
});

test("computeMetrics with no runs", () => {
  const m = computeMetrics([], "acme.com");
  expect(m).toMatchObject({ totalRuns: 0, visibility: 0, avgPosition: null, shareOfVoice: 0 });
});

test("latestFailures keeps only prompt × engine pairs whose newest run failed", () => {
  const run = (prompt_id: string, engine: string, created_at: string, error: string | null = null) => ({ prompt_id, engine, created_at, error });
  const failed = latestFailures([
    run("a", "gemini", "2026-12-01", "429"),
    run("a", "gemini", "2026-12-02"), // retried successfully
    run("b", "gemini", "2026-12-02", "429"),
    run("b", "openai", "2026-12-02"),
    run("c", "gemini", "2026-12-01"),
    run("c", "gemini", "2026-12-03", "500"), // newest failed after an earlier success
  ]);
  expect(failed.map((r) => `${r.prompt_id}:${r.engine}`).sort()).toEqual(["b:gemini", "c:gemini"]);
});
