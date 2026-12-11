import { runProjects } from "@/lib/run";
import { adminDb } from "@/lib/supabase";

// shortcut: runs every prompt x engine inside one request, which fits only small workloads
// within the function time limit; move to a queue (one job per prompt x engine) before launch.
export const maxDuration = 800;

// Vercel Cron calls GET with "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("unauthorized", { status: 401 });
  }
  try {
    return Response.json(await runProjects(adminDb()));
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 });
  }
}
