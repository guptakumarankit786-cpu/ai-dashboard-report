"use client";

import { useActionState } from "react";
import { createProject } from "./actions";

export function NewProjectForm() {
  const [state, action, pending] = useActionState(createProject, {});
  return (
    <form action={action} className="card grid gap-4 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">New project</h2>
      <label className="text-sm">
        Brand name
        <input name="brand" required className="input mt-1" placeholder="Acme" />
      </label>
      <label className="text-sm">
        Website domain
        <input name="domain" required className="input mt-1" placeholder="acme.com" />
      </label>
      <label className="text-sm">
        Other names for the brand <span className="text-muted">(comma separated)</span>
        <input name="aliases" className="input mt-1" placeholder="Acme Inc, AcmeCRM" />
      </label>
      <label className="text-sm">
        Competitors <span className="text-muted">(comma separated)</span>
        <input name="competitors" className="input mt-1" placeholder="Globex, Initech" />
      </label>
      <label className="text-sm">
        Country
        <input name="country" defaultValue="US" maxLength={2} className="input mt-1" />
      </label>
      <div className="flex items-end justify-end gap-3 sm:col-span-1">
        {state.error && <p role="alert" className="text-sm text-critical">{state.error}</p>}
        <button disabled={pending} className="btn-primary">{pending ? "Creating…" : "Create project"}</button>
      </div>
    </form>
  );
}
