import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatUsd } from "@/lib/utils";
import { PromotionsAdmin } from "@/components/admin/promotions-admin";
import { PageHeader, btnSecondary } from "@/components/admin/ui";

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

  const overview = [
    { label: "Active campaigns", value: String(promotions.filter((p) => p.status === "ACTIVE").length) },
    { label: "Scheduled", value: String(promotions.filter((p) => p.status === "SCHEDULED").length) },
    { label: "Redemptions", value: String(redemptionCount) },
    { label: "Discounts granted", value: formatUsd(discountSum._sum.discountAmount || 0) },
    { label: "Approved ambassadors", value: String(ambassadors) },
    { label: "Active entitlements", value: String(entitlements) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Acquisition campaigns"
        description="Draft programs stay inactive until you publish. Live discounts are always recalculated on the server at checkout."
        actions={
          <Link href="/admin/promotions/ambassadors" className={btnSecondary}>
            Art Ambassadors
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {overview.map((item) => (
          <div key={item.label} className="border border-line bg-card p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-stone">{item.label}</p>
            <p className="mt-3 font-serif text-4xl tabular-nums tracking-[-0.02em] text-ink">{item.value}</p>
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
