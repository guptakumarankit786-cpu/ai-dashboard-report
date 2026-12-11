"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runProjects } from "@/lib/run";
import { adminDb, requireUser } from "@/lib/supabase";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const list = (f: FormData, k: string) => str(f, k).split(",").map((s) => s.trim()).filter(Boolean);
const bareDomain = (d: string) => d.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "").toLowerCase();

export type FormState = { error?: string };

// All writes go through the user's RLS-scoped client, so a user can only touch their own workspace's rows.

export async function createProject(_: FormState, f: FormData): Promise<FormState> {
  const { db, user } = await requireUser();
  const brand = str(f, "brand");
  const domain = bareDomain(str(f, "domain"));
  if (!brand || !domain) return { error: "Brand and domain are required." };

  const { data: member } = await db.from("org_members").select("org_id").eq("user_id", user.id).limit(1).single();
  if (!member) return { error: "No workspace found for your account." };

  const { data: project, error } = await db
    .from("projects")
    .insert({ org_id: member.org_id, name: str(f, "name") || brand, brand, domain, aliases: list(f, "aliases"), country: str(f, "country") || "US" })
    .select("id")
    .single();
  if (error) return { error: error.message };

  const competitors = list(f, "competitors").map((name) => ({ project_id: project.id, name }));
  if (competitors.length) await db.from("competitors").insert(competitors);
  redirect(`/dashboard/${project.id}/setup`);
}

export async function addPrompts(f: FormData) {
  const { db } = await requireUser();
  const rows = str(f, "prompts").split("\n").map((t) => t.trim()).filter(Boolean)
    .map((text) => ({ project_id: str(f, "projectId"), text, topic: str(f, "topic") || null }));
  if (rows.length) await db.from("prompts").insert(rows);
  refresh();
}

export async function togglePrompt(f: FormData) {
  const { db } = await requireUser();
  await db.from("prompts").update({ active: f.get("active") === "true" }).eq("id", str(f, "id"));
  refresh();
}

export async function deletePrompt(f: FormData) {
  const { db } = await requireUser();
  await db.from("prompts").delete().eq("id", str(f, "id"));
  refresh();
}

export async function addCompetitor(f: FormData) {
  const { db } = await requireUser();
  const name = str(f, "name");
  if (name) {
    await db.from("competitors").insert({
      project_id: str(f, "projectId"),
      name,
      domain: bareDomain(str(f, "domain")) || null,
      aliases: list(f, "aliases"),
    });
  }
  refresh();
}

export async function deleteCompetitor(f: FormData) {
  const { db } = await requireUser();
  await db.from("competitors").delete().eq("id", str(f, "id"));
  refresh();
}

export async function runNow(f: FormData) {
  const { db } = await requireUser();
  const projectId = str(f, "projectId");
  // RLS returns the project only if the user belongs to its workspace; the run itself needs the service role.
  const { data } = await db.from("projects").select("id").eq("id", projectId).single();
  if (!data) throw new Error("Project not found");
  await runProjects(adminDb(), [projectId]);
  refresh();
}
