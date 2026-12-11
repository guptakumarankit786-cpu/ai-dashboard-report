import { enabledEngines } from "@/lib/engines";
import type { Engine } from "@/lib/engines/types";
import { findMentions, scoreSentiment, type TrackedBrand } from "@/lib/extract";
import { adminDb } from "@/lib/supabase";

// shortcut: runs every prompt x engine inside one request, which fits only small workloads
// within the function time limit; move to a queue (one job per prompt x engine) before launch.
export const maxDuration = 800;

type Project = {
  id: string;
  brand: string;
  aliases: string[];
  competitors: { name: string; aliases: string[] }[];
  prompts: { id: string; text: string }[];
};

// Vercel Cron calls GET with "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }

  const db = adminDb();
  const { data: projects, error } = await db
    .from("projects")
    .select("id, brand, aliases, competitors(name, aliases), prompts(id, text)")
    .eq("prompts.active", true);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const engines = enabledEngines();
  const jobs = (projects as Project[]).flatMap((p) => p.prompts.flatMap((q) => engines.map((e) => runOne(db, p, q, e))));
  const results = await Promise.allSettled(jobs);
  const failed = results.filter((r) => r.status === "rejected").length;

  return Response.json({ engines: engines.map((e) => e.id), runs: results.length, failed });
}

async function runOne(db: ReturnType<typeof adminDb>, p: Project, q: Project["prompts"][number], engine: Engine) {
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
