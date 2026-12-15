import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/utils";
import { PromotionsAdmin } from "@/components/admin/promotions-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Promotions & Benefits" };

export default async function AdminPromotionsPage() {
  const [promotions, redemptionCount, discountSum, ambassadors, entitlements, settings] = await Promise.all([
    prisma.promotion.findMany({
      include: { _count: { select: { redemptions: true, products: true } } },
      orderBy: [{ priority: "desc" }, { updatedAt: "desc" }],
    }),
    prisma.promotionRedemption.count({ where: { status: "APPLIED" } }),
    prisma.promotionRedemption.aggregate({
      where: { status: "APPLIED" },
      _sum: { discountAmount: true },
    }),
    prisma.ambassadorProfile.count({ where: { status: "APPROVED" } }),
    prisma.customerEntitlement.count({ where: { status: { in: ["AVAILABLE", "RESERVED"] } } }),
    prisma.promotionSettings.upsert({ where: { id: "default" }, create: { id: "default" }, update: {} }),
  ]);

  const overview = {
    activeCampaigns: promotions.filter((p) => p.status === "ACTIVE").length,
    scheduledCampaigns: promotions.filter((p) => p.status === "SCHEDULED").length,
    totalRedemptions: redemptionCount,
    totalDiscountsCents: discountSum._sum.discountAmount || 0,
    approvedAmbassadors: ambassadors,
    activeEntitlements: entitlements,
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#62645F]">Promotions & Benefits</p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-[#171917]">Acquisition campaigns</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#62645F]">
            Draft programs stay inactive until you publish. Live discounts are always recalculated on the server at
            checkout.
          </p>
        </div>
        <Link href="/admin/promotions/ambassadors" className="text-sm font-semibold text-[#103F38]">
          Art Ambassadors →
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Active campaigns", String(overview.activeCampaigns)],
          ["Scheduled", String(overview.scheduledCampaigns)],
          ["Redemptions", String(overview.totalRedemptions)],
          ["Discounts granted", formatUsd(overview.totalDiscountsCents)],
          ["Approved ambassadors", String(overview.approvedAmbassadors)],
          ["Active entitlements", String(overview.activeEntitlements)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#DEDAD4] bg-[#FAF7F3] px-5 py-4">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#62645F]">{label}</p>
            <p className="mt-2 font-serif text-2xl font-medium text-[#171917]">{value}</p>
          </div>
        ))}
      </div>

      <PromotionsAdmin
        initialPromotions={promotions.map((p) => ({
          id: p.id,
          promotionType: p.promotionType,
          name: p.name,
          slug: p.slug,
          status: p.status,
          discountType: p.discountType,
          discountValue: p.discountValue,
          startAt: p.startAt?.toISOString() ?? null,
          endAt: p.endAt?.toISOString() ?? null,
          showAnnouncement: p.showAnnouncement,
          showHomepage: p.showHomepage,
          customerTitle: p.customerTitle,
          customerDescription: p.customerDescription,
          announcementMessage: p.announcementMessage,
          redemptions: p._count.redemptions,
          productCount: p._count.products,
        }))}
        settings={settings}
      />
    </div>
  );
}
