import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/supabase";
import { addCompetitor, addPrompts, deleteCompetitor, deletePrompt, togglePrompt } from "../../actions";
import { SubmitButton } from "../../submit-button";

export default async function SetupPage({ params }: PageProps<"/dashboard/[projectId]/setup">) {
  const { projectId } = await params;
  const { db } = await requireUser();
  const { data: project } = await db
    .from("projects")
    .select("id, name, brand, domain, competitors(id, name, domain, aliases), prompts(id, text, topic, active, created_at)")
    .eq("id", projectId)
    .order("created_at", { referencedTable: "prompts" })
    .single();
  if (!project) notFound();

  return (
    <>
      <div>
        <Link href={`/dashboard/${projectId}`} className="text-sm text-muted hover:text-ink">← {project.name} dashboard</Link>
        <h1 className="text-2xl font-semibold">Prompts & competitors</h1>
      </div>

      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">Prompts ({project.prompts.length})</h2>
          <p className="text-sm text-muted">
            Questions your customers ask AI assistants. Write them the way a buyer would, without naming {project.brand}: for example, &quot;best CRM for small agencies&quot;.
          </p>
        </div>
        <form action={addPrompts} className="space-y-2">
          <input type="hidden" name="projectId" value={projectId} />
          <textarea name="prompts" rows={4} required className="input" placeholder={"One prompt per line\nWhat is the best project management tool for agencies?"} />
          <div className="flex gap-2">
            <input name="topic" className="input max-w-xs" placeholder="Topic (optional)" />
            <SubmitButton pendingText="Adding…">Add prompts</SubmitButton>
          </div>
        </form>
        {!project.prompts.length && <p className="text-sm text-muted">No prompts yet. Add a few above to start tracking.</p>}
        <ul className="divide-y divide-line">
          {project.prompts.map((q) => (
            <li key={q.id} className="flex items-center gap-3 py-2 text-sm">
              <span className={`flex-1 ${q.active ? "" : "text-muted line-through"}`}>{q.text}</span>
              {q.topic && <span className="rounded bg-page px-2 py-0.5 text-xs text-muted">{q.topic}</span>}
              <form action={togglePrompt}>
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="active" value={String(!q.active)} />
                <SubmitButton className="btn-ghost" pendingText="Saving…">{q.active ? "Pause" : "Resume"}</SubmitButton>
              </form>
              <form action={deletePrompt}>
                <input type="hidden" name="id" value={q.id} />
                <SubmitButton className="btn-danger" pendingText="Deleting…" aria-label={`Delete prompt: ${q.text}`}
                  confirm={`Delete this prompt and all of its past results?

"${q.text}"

This cannot be undone. To stop tracking it but keep its history, use Pause instead.`}>
                  Delete
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-4">
        <div>
          <h2 className="font-semibold">Competitors ({project.competitors.length})</h2>
          <p className="text-sm text-muted">Brands to benchmark against {project.brand} in every answer.</p>
        </div>
        <form action={addCompetitor} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <input type="hidden" name="projectId" value={projectId} />
          <input name="name" required className="input" placeholder="Name" aria-label="Competitor name" />
          <input name="domain" className="input" placeholder="Domain (optional)" aria-label="Competitor domain" />
          <input name="aliases" className="input" placeholder="Other names, comma separated" aria-label="Competitor aliases" />
          <SubmitButton pendingText="Adding…">Add</SubmitButton>
        </form>
        {!project.competitors.length && <p className="text-sm text-muted">No competitors yet. Without them, share of voice only counts {project.brand}.</p>}
        <ul className="divide-y divide-line">
          {project.competitors.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="flex-1">
                {c.name} {c.domain && <span className="text-muted">· {c.domain}</span>}
                {c.aliases.length > 0 && <span className="text-muted"> · also: {c.aliases.join(", ")}</span>}
              </span>
              <form action={deleteCompetitor}>
                <input type="hidden" name="id" value={c.id} />
                <SubmitButton className="btn-danger" pendingText="Deleting…" aria-label={`Delete competitor ${c.name}`}
                  confirm={`Stop tracking ${c.name} as a competitor? Past answers keep their mentions.`}>
                  Delete
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
