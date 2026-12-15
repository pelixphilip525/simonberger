"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AmbassadorsAdmin({
  applications,
  profiles,
}: {
  applications: Array<{
    id: string;
    userId: string;
    name: string;
    email: string;
    status: string;
    content: string;
    createdAt: string;
  }>;
  profiles: Array<{
    id: string;
    userId: string;
    name: string;
    email: string;
    status: string;
    referralCode: string;
    discountPercentage: number;
    attributions: number;
  }>;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function act(action: string, applicationId: string, userId: string) {
    setMessage("");
    const res = await fetch("/api/admin/promotions/ambassadors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, applicationId, userId }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage(json.error || "Failed.");
      return;
    }
    setMessage("Updated.");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {message ? <p className="text-sm text-[#103F38]">{message}</p> : null}
      <section className="rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] p-5">
        <h2 className="font-serif text-xl">Applications</h2>
        <ul className="mt-4 space-y-4">
          {applications.length === 0 ? <li className="text-sm text-[#62645F]">No applications.</li> : null}
          {applications.map((app) => (
            <li key={app.id} className="border-b border-[#DEDAD4] pb-4">
              <p className="font-medium">
                {app.name} · {app.email}
              </p>
              <p className="text-xs uppercase tracking-wide text-[#62645F]">{app.status}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-[#454945]">{app.content}</p>
              {app.status === "SUBMITTED" || app.status === "UNDER_REVIEW" ? (
                <div className="mt-3 flex gap-2">
                  <button type="button" className="cm-btn cm-btn--primary" onClick={() => act("approve", app.id, app.userId)}>
                    Approve
                  </button>
                  <button type="button" className="cm-btn cm-btn--ghost" onClick={() => act("reject", app.id, app.userId)}>
                    Reject
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] p-5">
        <h2 className="font-serif text-xl">Approved ambassadors</h2>
        <ul className="mt-4 space-y-3">
          {profiles.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DEDAD4] py-3 text-sm">
              <div>
                <p className="font-medium">
                  {p.name} · {p.email}
                </p>
                <p className="text-[#62645F]">
                  {p.status} · {p.discountPercentage}% · code {p.referralCode} · referrals {p.attributions}
                </p>
              </div>
              {p.status === "APPROVED" ? (
                <button type="button" className="cm-btn cm-btn--ghost" onClick={() => act("suspend", p.id, p.userId)}>
                  Suspend
                </button>
              ) : (
                <button type="button" className="cm-btn cm-btn--ghost" onClick={() => act("reactivate", p.id, p.userId)}>
                  Reactivate
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
