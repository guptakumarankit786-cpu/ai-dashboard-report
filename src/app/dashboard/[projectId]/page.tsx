import Link from "next/link";
import { notFound } from "next/navigation";
import { computeMetrics, dailyVisibility, latestFailures, type RunRow } from "@/lib/metrics";
import { requireUser } from "@/lib/supabase";
import { retryFailed, runNow } from "../actions";
import { TrendChart } from "./trend-chart";
import { SubmitButton } from "../submit-button";
import { Bars, Card, DataTable, pct, StatTile } from "./ui";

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
  // Only failures not since fixed by a later successful run of the same prompt and engine.
  const activeIds = new Set(project.prompts.filter((q) => q.active).map((q) => q.id));
  const failedRuns = latestFailures(all.filter((r) => new Date(r.created_at) >= start && activeIds.has(r.prompt_id)));
  const failed = failedRuns.length;
  const failedNote = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-critical">
      <p>
        ⚠ {failed} {failed === 1 ? "answer" : "answers"} couldn&apos;t be fetched and {failed === 1 ? "isn't" : "aren't"} counted.{" "}
        {failedRuns.every((r) => /\b429\b/.test(r.error!))
          ? "The AI engine's rate limit was reached: wait a minute, then retry."
          : "Check the engine API keys, then retry."}
      </p>
      <form action={retryFailed}>
        <input type="hidden" name="projectId" value={projectId} />
        <SubmitButton pendingText="Retrying…">Retry failed</SubmitButton>
      </form>
    </div>
  );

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
                className={`rounded-control px-3 py-1.5 ${d === days ? "bg-page font-semibold" : "text-muted hover:text-ink"}`}>
                {d}d
              </Link>
            ))}
          </nav>
          <Link href={`/dashboard/${projectId}/setup`} className="btn">Prompts & competitors</Link>
          <form action={runNow}>
            <input type="hidden" name="projectId" value={projectId} />
            <SubmitButton disabled={!activePrompts.length} pendingText="Running… this can take a few minutes">Run now</SubmitButton>
          </form>
        </div>
      </div>

      {!current.length ? (
        <div className="card text-sm text-muted">
          No answers in the last {days} days.{" "}
          {activePrompts.length ? "Click Run now to ask the AI engines your prompts." : (
            <>Add prompts on the <Link className="underline" href={`/dashboard/${projectId}/setup`}>setup page</Link> first.</>
          )}
          {failed > 0 && <div className="mt-2">{failedNote}</div>}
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

          {failed > 0 && failedNote}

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
              <DataTable rows={m.leaderboard} rowKey={(b) => b.brand} empty="No brands mentioned in this period." columns={[
                { header: "Brand", cell: (b) => (b.brand === project.brand ? <strong>{b.brand} (you)</strong> : b.brand) },
                { header: "Mentions", cell: (b) => b.mentions },
                { header: "Share of voice", cell: (b) => pct(b.shareOfVoice) },
              ]} />
            </Card>
            <Card title="Top cited sources" subtitle="Domains the engines cite when answering your prompts">
              <DataTable rows={m.topSources.slice(0, 10)} rowKey={(x) => x.domain} empty="No citations in this period." columns={[
                { header: "Domain", cell: (x) => (x.domain.endsWith(project.domain) ? <strong>{x.domain} (you)</strong> : x.domain) },
                { header: "Citations", cell: (x) => x.count },
                { header: "Share", cell: (x) => pct(x.share) },
              ]} />
            </Card>
          </div>

          <Card title="Prompts" subtitle="Your position in each engine's most recent answer (— = not mentioned)">
            <DataTable rows={activePrompts} rowKey={(q) => q.id} empty="No active prompts." columns={[
              { header: "Prompt", cell: (q) => <span className="block max-w-md">{q.text}</span> },
              ...engines.map((e) => ({
                header: e,
                align: "center" as const,
                cell: (q: (typeof activePrompts)[number]) => {
                  const last = current.filter((r) => r.prompt_id === q.id && r.engine === e).at(-1);
                  const own = last?.mentions.find((x) => x.is_own);
                  return !last ? <span className="text-muted">n/a</span> : own ? `#${own.position}` : "—";
                },
              })),
              {
                header: "Visibility",
                cell: (q) => {
                  const rs = current.filter((r) => r.prompt_id === q.id);
                  return rs.length ? pct(computeMetrics(rs, project.domain).visibility) : "—";
                },
              },
            ]} />
          </Card>

          <Card title="Latest answers" subtitle="What the engines actually said">
            <ul className="divide-y divide-line">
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
