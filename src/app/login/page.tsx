"use client";

import { useActionState } from "react";
import { authenticate } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(authenticate, {});
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <form action={action} className="w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-8">
        <div>
          <h1 className="text-xl font-semibold">AI Visibility</h1>
          <p className="text-sm text-muted">Sign in or create an account.</p>
        </div>
        <label className="block text-sm">
          Email
          <input name="email" type="email" required autoComplete="email" defaultValue={state.email} key={state.email} className="input mt-1" />
        </label>
        <label className="block text-sm">
          Password
          <input name="password" type="password" required minLength={8} autoComplete="current-password" className="input mt-1" />
        </label>
        {state.error && <p role="alert" className="text-sm text-critical">{state.error}</p>}
        {state.message && <p role="status" className="text-sm text-good">{state.message}</p>}
        <div className="flex gap-2">
          <button name="mode" value="signin" disabled={pending} className="btn-primary flex-1">Sign in</button>
          <button name="mode" value="signup" disabled={pending} className="btn flex-1">Create account</button>
        </div>
      </form>
    </main>
  );
}
