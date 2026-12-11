import Link from "next/link";
import { notFound } from "next/navigation";
import { computeMetrics, dailyVisibility, type RunRow } from "@/lib/metrics";
import { requireUser } from "@/lib/supabase";
import { runNow } from "../actions";
import { TrendChart } from "./trend-chart";
import { Bars, Card, pct, StatTile } from "./ui";

const RANGES = [7, 30, 90];
const DAY = 86_400_000;

type Run = RunRow & { id: string; prompt_id: string; created_at: string; error: string | null };

export default async function ProjectPage({ params, searchParams }: PageProps<"/dashboard/[projectId]">) {
  const { projectId } = await params;
  const daysParam = Number((await searchParams).days);
  const days = RANGES.includes(daysParam) ? daysParam : 30;
  const { db } = await requireUser();

  const { data: project } = await db
    .from("projects")
    .select("id, name, brand, domain, competitors(name), prompts(id, text, active)")
    .eq("id", projectId)
    .single();
  if (!project) notFound();

  const now = new Date();
  const start = new Date(now.getTime() - days * DAY);
  const prevStart = new Date(now.getTime() - 2 * days * DAY);

  // Supabase returns at most 1000 rows per request, so page through the period.
  const all: Run[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("runs")
      .select("id, engine, prompt_id, created_at, error, mentions(brand, is_own, position, sentiment), citations(domain)")
      .eq("project_id", projectId)
      .gte("created_at", prevStart.toISOString())
      .order("created_at")
      .range(from, from + 999);
    if (error) throw error;
    all.push(...(data as Run[]));
    if (data.length < 1000) break;
  }
  const answered = all.filter((r) => !r.error);
  const current = answered.filter((r) => new Date(r.created_at) >= start);
  const previous = answered.filter((r) => new Date(r.created_at) < start);
  const failed = all.filter((r) => r.error && new Date(r.created_at) >= start).length;

  const m = computeMetrics(current, project.domain);
  const p = previous.length ? computeMetrics(previous, project.domain) : null;
  const diff = (a: number | null, b: number | null | undefined) => (a == null || b == null ? null : a - b);

  const engines = [...new Set(current.map((r) => r.engine))].sort();
  const topCompetitors = m.leaderboard.filter((b) => b.brand !== project.brand).slice(0, 3).map((b) => b.brand);
  const trend = dailyVisibility(current, [project.brand, ...topCompetitors], start, now);

  const { data: latest } = await db
    .from("runs")
    .select("id, engine, created_at, answer, prompts(text), mentions(brand, is_own, position)")
    .eq("project_id", projectId)
    .is("error", null)
    .order("created_at", { ascending: false })
    .limit(10);

  const activePrompts = project.prompts.filter((q) => q.active);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/dashboard" className="text-sm text-muted hover:text-ink">← Projects</Link>
          <h1 className="text-2xl font-semibold">{project.name}</h1>
          <p className="text-sm text-muted">{project.domain} · {activePrompts.length} active prompts · {project.competitors.length} competitors</p>
        </div>
        <div className="flex items-center gap-2">
          <nav aria-label="Date range" className="flex rounded-md border border-line bg-surface p-0.5 text-sm">
            {RANGES.map((d) => (
              <Link key={d} href={`?days=${d}`} aria-current={d === days ? "page" : undefined}
                className={`rounded px-3 py-1.5 ${d === days ? "bg-page font-semibold" : "text-muted hover:text-ink"}`}>
                {d}d
              </Link>
            ))}
          </nav>
          <Link href={`/dashboard/${projectId}/setup`} className="btn">Prompts & competitors</Link>
          <form action={runNow}>
            <input type="hidden" name="projectId" value={projectId} />
            <button className="btn-primary" disabled={!activePrompts.length}>Run now</button>
          </form>
        </div>
      </div>

      {!current.length ? (
        <div className="card text-sm text-muted">
          No answers in the last {days} days.{" "}
          {activePrompts.length ? "Click Run now to ask the AI engines your prompts." : (
            <>Add prompts on the <Link className="underline" href={`/dashboard/${projectId}/setup`}>setup page</Link> first.</>
          )}
          {failed > 0 && <p className="mt-2 text-critical">{failed} runs failed. Check the engine API keys.</p>}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatTile label="Visibility" value={pct(m.visibility)} delta={diff(m.visibility, p?.visibility)}
              deltaText={`${Math.abs(Math.round((diff(m.visibility, p?.visibility) ?? 0) * 100))} pts`}
              hint="Share of AI answers that mention your brand" />
            <StatTile label="Share of voice" value={pct(m.shareOfVoice)} delta={diff(m.shareOfVoice, p?.shareOfVoice)}
              deltaText={`${Math.abs(Math.round((diff(m.shareOfVoice, p?.shareOfVoice) ?? 0) * 100))} pts`}
              hint="Your mentions as a share of all tracked brand mentions" />
            <StatTile label="Avg. position" value={m.avgPosition == null ? "—" : `#${m.avgPosition.toFixed(1)}`}
              delta={diff(m.avgPosition, p?.avgPosition)} higherIsBetter={false}
              deltaText={Math.abs(diff(m.avgPosition, p?.avgPosition) ?? 0).toFixed(1)}
              hint="Average rank among brands named, when your brand is mentioned (1 = first)" />
            <StatTile label="Sentiment" value={m.avgSentiment == null ? "—" : `${Math.round(m.avgSentiment)}/100`}
              delta={diff(m.avgSentiment, p?.avgSentiment)} deltaText={`${Math.abs(Math.round(diff(m.avgSentiment, p?.avgSentiment) ?? 0))}`}
              hint="How positively answers describe your brand (50 = neutral)" />
            <StatTile label="Citation rate" value={pct(m.citationRate)} delta={diff(m.citationRate, p?.citationRate)}
              deltaText={`${Math.abs(Math.round((diff(m.citationRate, p?.citationRate) ?? 0) * 100))} pts`}
              hint={`Share of answers citing a page on ${project.domain}`} />
          </div>

          {failed > 0 && <p className="text-sm text-critical">⚠ {failed} runs failed in this period and are not counted.</p>}

          <div className="grid gap-4 lg:grid-cols-3">
            <Card title="Visibility over time" subtitle="Share of each day's answers that mention the brand" className="lg:col-span-2">
              <TrendChart days={trend.days} series={trend.series} />
            </Card>
            <Card title="Visibility by engine" subtitle="Share of answers mentioning your brand">
              <Bars rows={engines.map((e) => {
                const rs = current.filter((r) => r.engine === e);
                const v = computeMetrics(rs, project.domain).visibility;
                return { label: e, value: v, detail: `${Math.round(v * rs.length)} of ${rs.length} answers` };
              })} />
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Brand leaderboard" subtitle="Mentions across all answers in this period">
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr><th className="py-1 font-normal">Brand</th><th className="py-1 text-right font-normal">Mentions</th><th className="py-1 text-right font-normal">Share of voice</th></tr>
                </thead>
                <tbody className="num">
                  {m.leaderboard.map((b) => (
                    <tr key={b.brand} className="border-t border-line">
                      <td className={`py-2 ${b.brand === project.brand ? "font-semibold" : ""}`}>{b.brand}{b.brand === project.brand && " (you)"}</td>
                      <td className="py-2 text-right">{b.mentions}</td>
                      <td className="py-2 text-right">{pct(b.shareOfVoice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="Top cited sources" subtitle="Domains the engines cite when answering your prompts">
              {m.topSources.length ? (
                <table className="w-full text-sm">
                  <thead className="text-left text-muted">
                    <tr><th className="py-1 font-normal">Domain</th><th className="py-1 text-right font-normal">Citations</th><th className="py-1 text-right font-normal">Share</th></tr>
                  </thead>
                  <tbody className="num">
                    {m.topSources.slice(0, 10).map((s) => (
                      <tr key={s.domain} className="border-t border-line">
                        <td className={`py-2 ${s.domain.endsWith(project.domain) ? "font-semibold" : ""}`}>{s.domain}{s.domain.endsWith(project.domain) && " (you)"}</td>
                        <td className="py-2 text-right">{s.count}</td>
                        <td className="py-2 text-right">{pct(s.share)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="text-sm text-muted">No citations in this period.</p>}
            </Card>
          </div>

          <Card title="Prompts" subtitle="Your position in each engine's most recent answer (— = not mentioned)">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr>
                    <th className="py-1 font-normal">Prompt</th>
                    {engines.map((e) => <th key={e} className="py-1 text-center font-normal">{e}</th>)}
                    <th className="py-1 text-right font-normal">Visibility</th>
                  </tr>
                </thead>
                <tbody className="num">
                  {activePrompts.map((q) => {
                    const rs = current.filter((r) => r.prompt_id === q.id);
                    return (
                      <tr key={q.id} className="border-t border-line">
                        <td className="max-w-md py-2 pr-4">{q.text}</td>
                        {engines.map((e) => {
                          const last = rs.filter((r) => r.engine === e).at(-1);
                          const own = last?.mentions.find((x) => x.is_own);
                          return <td key={e} className="py-2 text-center">{!last ? <span className="text-muted">n/a</span> : own ? `#${own.position}` : "—"}</td>;
                        })}
                        <td className="py-2 text-right">{rs.length ? pct(computeMetrics(rs, project.domain).visibility) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Latest answers" subtitle="What the engines actually said">
            <ul className="divide-y divide-[var(--line)]">
              {latest?.map((r) => {
                const prompt = r.prompts as unknown as { text: string } | null;
                const own = r.mentions.find((x) => x.is_own);
                return (
                  <li key={r.id}>
                    <details className="py-3">
                      <summary className="cursor-pointer text-sm">
                        <span className="font-medium">{r.engine}</span> · {prompt?.text}{" "}
                        <span className="text-muted">· {own ? `mentioned #${own.position}` : "not mentioned"} · {new Date(r.created_at).toLocaleDateString()}</span>
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{r.answer}</p>
                    </details>
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      )}
    </>
  );
}
