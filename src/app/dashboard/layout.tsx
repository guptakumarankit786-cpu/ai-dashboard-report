import Link from "next/link";
import { signOut } from "../login/actions";
import { SubmitButton } from "./submit-button";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="font-semibold">AI Visibility</Link>
          <form action={signOut}>
            <SubmitButton className="btn-ghost" pendingText="Signing out…">Sign out</SubmitButton>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-6 py-8">{children}</main>
    </>
  );
}
