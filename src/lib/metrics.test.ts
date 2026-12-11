import { expect, test } from "vitest";
import { findMentions } from "./extract";
import { computeMetrics } from "./metrics";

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

test("computeMetrics with no runs", () => {
  const m = computeMetrics([], "acme.com");
  expect(m).toMatchObject({ totalRuns: 0, visibility: 0, avgPosition: null, shareOfVoice: 0 });
});
