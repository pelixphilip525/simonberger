"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Field } from "@/components/ui";
import { AdminThemeToggle } from "@/components/admin/admin-theme";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  return (
    <div className="admin-login relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
      <div className="absolute right-5 top-6">
        <AdminThemeToggle tone="plain" />
      </div>
      <h1 className="font-serif text-5xl">Studio desk</h1>
      <form
        className="mt-6 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setLoading(true);
          setError("");
          const form = new FormData(event.currentTarget);
          try {
            const data = await api<{ user: { role: string } }>("/api/auth/login", {
              method: "POST",
              body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
            });
            if (data.user.role !== "ADMIN") {
              setError("This account is not an administrator.");
              setLoading(false);
              return;
            }
            router.push("/admin");
            router.refresh();
          } catch (reason) {
            setError(reason instanceof Error ? reason.message : "Could not sign in.");
            setLoading(false);
          }
        }}
      >
        <Field label="Email"><input className="field" type="email" name="email" required /></Field>
        <Field label="Password"><input className="field" type="password" name="password" required /></Field>
        {error && <p className="text-sm text-red-800">{error}</p>}
        <Button type="submit" loading={loading}>Enter</Button>
      </form>
    </div>
  );
}
