"use client";

import { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Field } from "@/components/ui";

export default function ResetPage() {
  const token = useSearchParams().get("token") || "";
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="mb-6 font-serif text-5xl">New password</h1>
      <form
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setLoading(true);
          const password = String(new FormData(event.currentTarget).get("password") || "");
          try {
            await api("/api/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) });
            router.push("/account");
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not reset the password.");
            setLoading(false);
          }
        }}
      >
        <Field label="Password"><input className="field" type="password" name="password" required minLength={10} /></Field>
        {error && <p className="text-sm text-red-800">{error}</p>}
        <Button type="submit" loading={loading}>Save password</Button>
      </form>
    </div>
  );
}
