"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { Button } from "@/components/ui";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const data = await api<{ message: string }>("/api/newsletter", { method: "POST", body: JSON.stringify({ email, company: "" }) });
      setStatus("done");
      setMessage(data.message);
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not subscribe.");
    }
  }

  if (status === "done") return <p className="text-sm text-teal">{message}</p>;

  return (
    <form onSubmit={onSubmit} className={compact ? "space-y-3" : "flex w-full max-w-md flex-col gap-2 sm:flex-row"}>
      <label className="sr-only" htmlFor="newsletter-email">
        Email address
      </label>
      <input
        id="newsletter-email"
        className="field sm:min-w-0 sm:flex-1"
        type="email"
        required
        placeholder="Your email address"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
      />
      <input name="company" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />
      <Button type="submit" loading={status === "loading"}>
        Subscribe →
      </Button>
      {status === "error" && <p className="text-sm text-red-800 sm:basis-full">{message}</p>}
    </form>
  );
}
