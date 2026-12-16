"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { AccountPageSkeleton } from "@/components/account-page-skeleton";
import { formatUsd } from "@/lib/utils";

type BenefitsPayload = {
  firstAcquisitionEligible: boolean;
  paidOrderCount: number;
  entitlements: Array<{
    id: string;
    benefitType: string;
    benefitValue: number | null;
    status: string;
    expiresAt: string | null;
  }>;
  ambassador: { status: string; referralCode: string; discountPercentage: number } | null;
  ambassadorApplication: { status: string } | null;
  streak: { consecutiveDays: number; lastCheckinDate: string; status: string } | null;
  reservations: Array<{
    id: string;
    expiresAt: string;
    product: { title: string; slug: string };
  }>;
};

export default function AccountBenefitsPage() {
  const [data, setData] = useState<BenefitsPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/promotions/me", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  async function checkIn() {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/promotions/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "checkin" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Check-in failed.");
      if (json.rewardUnlocked) setNotice("Your Seven Days of Art reward is unlocked.");
      else if (json.alreadyCheckedIn) setNotice("Already checked in for today.");
      else setNotice(`Day ${json.consecutiveDays} recorded.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Check-in failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return <AccountPageSkeleton pathname="/account/benefits" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#171917]">My Benefits</h1>
        <p className="mt-2 max-w-xl text-sm text-[#62645F]">
          Personalized acquisition privileges based on your account activity. Monetary offers only apply when a campaign
          is published and you qualify.
        </p>
      </div>

      {notice ? <p className="rounded-[10px] border border-[#DEDAD4] bg-[#FAF7F3] px-4 py-3 text-sm">{notice}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        <article className="acq-benefit-card">
          <Icon name="shoppingBag" className="h-5 w-5 text-[#103F38]" />
          <h2>First Acquisition</h2>
          <p className="status">{data.firstAcquisitionEligible ? "Eligible when published" : "Redeemed / not eligible"}</p>
          <p>30% off and complimentary shipping on your first qualifying purchase when the program is active.</p>
        </article>

        <article className="acq-benefit-card">
          <Icon name="calendarCheck" className="h-5 w-5 text-[#103F38]" />
          <h2>Seven Days of Art</h2>
          <p className="status">
            Streak: {data.streak?.consecutiveDays ?? 0} / 7
            {data.streak?.lastCheckinDate ? ` · last ${data.streak.lastCheckinDate}` : ""}
          </p>
          <p>Check in once per day to unlock a time-limited 5% reward on day seven.</p>
          <button type="button" className="cm-btn cm-btn--primary mt-3" disabled={busy} onClick={checkIn}>
            {busy ? "Recording…" : "Check in today"}
          </button>
        </article>

        <article className="acq-benefit-card">
          <Icon name="handshake" className="h-5 w-5 text-[#103F38]" />
          <h2>Art Ambassador</h2>
          <p className="status">
            {data.ambassador
              ? `${data.ambassador.status} · ${data.ambassador.discountPercentage}% · code ${data.ambassador.referralCode}`
              : data.ambassadorApplication
                ? `Application ${data.ambassadorApplication.status}`
                : "Not applied"}
          </p>
          <p>Apply via Contact using the Art Ambassador Application topic.</p>
          <Link href="/contact" className="mt-3 inline-flex text-sm font-semibold text-[#103F38]">
            Contact the studio →
          </Link>
        </article>

        <article className="acq-benefit-card">
          <Icon name="gift" className="h-5 w-5 text-[#103F38]" />
          <h2>Active Rewards</h2>
          <p className="status">{data.entitlements.length} available</p>
          <ul className="mt-2 space-y-2 text-sm text-[#454945]">
            {data.entitlements.length === 0 ? <li>No active personalized rewards.</li> : null}
            {data.entitlements.map((e) => (
              <li key={e.id}>
                {e.benefitType.replace(/_/g, " ")}
                {e.benefitValue != null ? ` · ${e.benefitValue}%` : ""}
                {e.expiresAt ? ` · until ${new Date(e.expiresAt).toLocaleDateString()}` : ""}
              </li>
            ))}
          </ul>
        </article>
      </div>

      {data.reservations.length > 0 ? (
        <section>
          <h2 className="font-serif text-2xl font-medium">My Reservations</h2>
          <ul className="mt-4 space-y-3">
            {data.reservations.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DEDAD4] py-3">
                <div>
                  <p className="font-medium">{r.product.title}</p>
                  <p className="text-sm text-[#62645F]">Reserved until {new Date(r.expiresAt).toLocaleString()}</p>
                </div>
                <Link href={`/works/${r.product.slug}`} className="text-sm font-semibold text-[#103F38]">
                  Complete acquisition →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="text-xs text-[#62645F]">
        Orders completed: {data.paidOrderCount}. Prices shown at checkout are always recalculated by the studio server.
        {formatUsd(0) ? "" : ""}
      </p>
    </div>
  );
}
