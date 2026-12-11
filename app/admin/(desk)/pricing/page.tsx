import { prisma } from "@/lib/db";
import { getActivePricingRules } from "@/lib/commission-pricing";
import { PageHeader } from "@/components/admin/ui";
import { PricingRulesAdmin } from "@/components/admin/pricing-rules-admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Commission Pricing & Options" };

export default async function PricingAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ tab }, rules, options] = await Promise.all([
    searchParams,
    getActivePricingRules(),
    prisma.commissionOption.findMany({
      orderBy: [{ sortOrder: "asc" }, { groupKey: "asc" }],
      select: {
        id: true,
        groupKey: true,
        groupLabel: true,
        label: true,
        active: true,
        sortOrder: true,
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales · Commissions"
        title="Commission Pricing & Options"
        description="Manage live estimator pricing rules and the configuration choices shown in the client commission wizard."
      />

      <PricingRulesAdmin
        initial={rules}
        initialOptions={options}
        initialTab={tab === "options" ? "options" : "pricing"}
      />
    </div>
  );
}
