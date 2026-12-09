"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, type PublicUser } from "@/lib/client";
import { useUi } from "@/components/providers";
import { Button, Field } from "@/components/ui";

export function AuthForms({ mode, next = "/" }: { mode: "login" | "register" | "forgot"; next?: string }) {
  const ui = useUi();
  const router = useRouter();
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      if (mode === "login") {
        const data = await api<{ user: PublicUser }>("/api/auth/login", { method: "POST", body: JSON.stringify(body) });
        ui.setUser(data.user);
        ui.close();
        router.push(next);
        router.refresh();
      } else if (mode === "register") {
        const data = await api<{ user: PublicUser; message: string }>("/api/auth/register", { method: "POST", body: JSON.stringify(body) });
        ui.setUser(data.user);
        ui.close();
        ui.setNotice(data.message || "Account created.", "normal");
        router.push(next);
        router.refresh();
      } else {
        const data = await api<{ message: string }>("/api/auth/forgot", { method: "POST", body: JSON.stringify(body) });
        setInfo(data.message);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not continue.");
    } finally {
      setLoading(false);
    }
  }

  const googleHref = `/api/auth/google?next=${encodeURIComponent(next)}`;

  return (
    <div className="space-y-5">
      {mode !== "forgot" && (
        <>
          <a
            href={googleHref}
            className="flex min-h-[46px] w-full items-center justify-center gap-3 rounded-lg border border-[#D7D2CC] bg-[#FAF7F3] px-4 py-2.5 text-sm font-medium text-[#171917] transition-colors hover:border-[#103F38] hover:bg-[#E9EDE6]"
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" aria-hidden>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>Continue with Google</span>
          </a>

          <div className="relative flex items-center py-0.5" aria-hidden>
            <span className="flex-1 border-t border-[#DEDAD4]" />
            <span className="px-3 text-xs uppercase tracking-[0.14em] text-[#62645F]">or</span>
            <span className="flex-1 border-t border-[#DEDAD4]" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
      {mode === "register" && (
        <Field label="Full name">
          <input className="field" name="name" required minLength={2} autoComplete="name" />
        </Field>
      )}
      <Field label="Email">
        <input className="field" type="email" name="email" required autoComplete="email" />
      </Field>
      {mode !== "forgot" && (
        <Field label="Password" hint={mode === "register" ? "At least 10 characters, with a letter and a number." : undefined}>
          <input className="field" type="password" name="password" required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </Field>
      )}
      {error && <p className="text-sm text-red-800">{error}</p>}
      {info && <p className="text-sm text-teal">{info}</p>}
      <Button type="submit" loading={loading} className="w-full">
        {mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
      </Button>
      <div className="flex justify-between text-sm text-stone">
        {mode !== "login" && (
          <button type="button" className="hover:text-teal" onClick={() => ui.open({ name: "login" })}>
            Sign in
          </button>
        )}
        {mode !== "register" && (
          <button type="button" className="hover:text-teal" onClick={() => ui.open({ name: "register" })}>
            Create an account
          </button>
        )}
        {mode === "login" && (
          <button type="button" className="hover:text-teal" onClick={() => ui.open({ name: "forgot" })}>
            Forgot password
          </button>
        )}
      </div>
    </form>
    </div>
  );
}
