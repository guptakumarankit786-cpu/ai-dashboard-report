import { enabledEngines } from "@/lib/engines";
import type { Engine } from "@/lib/engines/types";
import { findMentions, scoreSentiment, type TrackedBrand } from "@/lib/extract";
import { mapPool } from "@/lib/pool";
import type { adminDb } from "@/lib/supabase";

type Db = ReturnType<typeof adminDb>;
type Project = {
  id: string;
  brand: string;
  aliases: string[];
  competitors: { name: string; aliases: string[] }[];
  prompts: { id: string; text: string }[];
};

/**
 * Runs every active prompt of the given projects (all projects when omitted) on every enabled engine.
 * `only` limits it to "promptId:engine" pairs, for retrying failures.
 */
export async function runProjects(db: Db, projectIds?: string[], only?: Set<string>) {
  let query = db.from("projects").select("id, brand, aliases, competitors(name, aliases), prompts(id, text)").eq("prompts.active", true);
  if (projectIds) query = query.in("id", projectIds);
  const { data: projects, error } = await query;
  if (error) throw error;

  const engines = enabledEngines();
  const jobs = (projects as Project[])
    .flatMap((p) => p.prompts.flatMap((q) => engines.map((e) => ({ p, q, e }))))
    .filter(({ q, e }) => !only || only.has(`${q.id}:${e.id}`));
  // Cap parallel requests so free-tier rate limits (a few requests per minute) aren't hit in one burst.
  const results = await mapPool(jobs, Number(process.env.RUN_CONCURRENCY) || 3, ({ p, q, e }) => runOne(db, p, q, e));
  return {
    engines: engines.map((e) => e.id),
    runs: results.length,
    failed: results.filter((r) => r.status === "rejected").length,
  };
}

async function runOne(db: Db, p: Project, q: Project["prompts"][number], engine: Engine) {
  let result;
  try {
    result = await engine.run(q.text);
  } catch (e) {
    // Keep failed runs so gaps show up in the dashboard instead of silently vanishing.
    await db.from("runs").insert({ project_id: p.id, prompt_id: q.id, engine: engine.id, error: String(e) });
    throw e;
  }

  const { data: run, error } = await db
    .from("runs")
    .insert({ project_id: p.id, prompt_id: q.id, engine: engine.id, model: result.model, answer: result.answer })
    .select("id")
    .single();
  if (error) throw error;

  const brands: TrackedBrand[] = [
    { name: p.brand, aliases: p.aliases, isOwn: true },
    ...p.competitors.map((c) => ({ name: c.name, aliases: c.aliases, isOwn: false })),
  ];
  const mentions = findMentions(result.answer, brands);
  const sentiment = await scoreSentiment(result.answer, mentions.map((m) => m.brand)).catch(() => new Map<string, number>());

  const uniqueCitations = [...new Map(result.citations.map((c) => [c.url, c])).values()];
  await Promise.all([
    mentions.length &&
      db.from("mentions").insert(
        mentions.map((m) => ({ run_id: run.id, brand: m.brand, is_own: m.isOwn, position: m.position, sentiment: sentiment.get(m.brand) ?? null })),
      ),
    uniqueCitations.length && db.from("citations").insert(uniqueCitations.map((c) => ({ run_id: run.id, ...c }))),
  ]);
}
