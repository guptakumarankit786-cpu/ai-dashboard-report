// Formulas: docs/REVERSE-ENGINEERING.md section 3.

export type RunRow = {
  engine: string;
  mentions: { brand: string; is_own: boolean; position: number; sentiment: number | null }[];
  citations: { domain: string }[];
};

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function computeMetrics(runs: RunRow[], ownDomain: string) {
  const own = runs.map((r) => r.mentions.find((m) => m.is_own));
  const allMentions = runs.flatMap((r) => r.mentions);
  const ownCount = allMentions.filter((m) => m.is_own).length;

  const brandCounts = new Map<string, number>();
  for (const m of allMentions) brandCounts.set(m.brand, (brandCounts.get(m.brand) ?? 0) + 1);

  const domainCounts = new Map<string, number>();
  const allCitations = runs.flatMap((r) => r.citations);
  for (const c of allCitations) domainCounts.set(c.domain, (domainCounts.get(c.domain) ?? 0) + 1);

  const isOwnDomain = (d: string) => d === ownDomain || d.endsWith(`.${ownDomain}`);

  return {
    totalRuns: runs.length,
    visibility: runs.length ? own.filter(Boolean).length / runs.length : 0,
    avgPosition: avg(own.filter((m) => m !== undefined).map((m) => m.position)),
    shareOfVoice: allMentions.length ? ownCount / allMentions.length : 0,
    avgSentiment: avg(own.flatMap((m) => (m?.sentiment != null ? [m.sentiment] : []))),
    citationRate: runs.length ? runs.filter((r) => r.citations.some((c) => isOwnDomain(c.domain))).length / runs.length : 0,
    leaderboard: [...brandCounts]
      .map(([brand, mentions]) => ({ brand, mentions, shareOfVoice: mentions / allMentions.length }))
      .sort((a, b) => b.mentions - a.mentions),
    topSources: [...domainCounts]
      .map(([domain, count]) => ({ domain, count, share: count / allCitations.length }))
      .sort((a, b) => b.count - a.count),
  };
}
