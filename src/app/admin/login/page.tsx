import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main id="main" className="relative flex min-h-screen items-center justify-center px-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="texture-dots absolute inset-0" />
        <div className="texture-marks absolute inset-0" />
      </div>
      <div className="frame w-full max-w-sm bg-surface p-8">
        <p className="eyebrow flex items-center gap-3 text-muted">
          <span aria-hidden className="h-2 w-2 rotate-45 bg-lime" />
          Admin
        </p>
        <h1 className="display mt-3 text-4xl">Sign in</h1>
        <p className="mt-2 text-sm text-muted">Manage the content of your portfolio.</p>
        <LoginForm />
      </div>
    </main>
  );
}
