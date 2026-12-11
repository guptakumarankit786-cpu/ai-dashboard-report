import { NextResponse } from "next/server";
import { userDb } from "@/lib/supabase";

// Email-confirmation links land here with a one-time code to exchange for a session.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) await (await userDb()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
