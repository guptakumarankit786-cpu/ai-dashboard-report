import Link from "next/link";
import { requireUser } from "@/lib/supabase";
import { NewProjectForm } from "./new-project-form";

export default async function ProjectsPage() {
  const { db } = await requireUser();
  const { data: projects } = await db
    .from("projects")
    .select("id, name, brand, domain, prompts(count), competitors(count)")
    .order("created_at", { ascending: false });

  return (
    <>
      <h1 className="text-2xl font-semibold">Projects</h1>
      {projects?.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/dashboard/${p.id}`} className="card block hover:border-[var(--series-1)]">
                <p className="font-semibold">{p.name}</p>
                <p className="text-sm text-muted">{p.domain}</p>
                <p className="mt-3 text-sm text-muted">
                  {p.prompts[0]?.count ?? 0} prompts · {p.competitors[0]?.count ?? 0} competitors
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">No projects yet. Create one to start tracking a brand.</p>
      )}
      <NewProjectForm />
    </>
  );
}
