"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { userDb } from "@/lib/supabase";

export type AuthState = { error?: string; message?: string; email?: string };

export async function authenticate(_: AuthState, form: FormData): Promise<AuthState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || password.length < 8) return { email, error: "Enter an email and a password of at least 8 characters." };

  const db = await userDb();
  if (form.get("mode") === "signup") {
    const origin = (await headers()).get("origin");
    const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback` } });
    if (error) return { email, error: error.message };
    if (!data.session) return { email, message: "Check your email to confirm your account." };
  } else {
    const { error } = await db.auth.signInWithPassword({ email, password });
    if (error) return { email, error: error.message };
  }
  redirect("/dashboard");
}

export async function signOut() {
  await (await userDb()).auth.signOut();
  redirect("/login");
}
