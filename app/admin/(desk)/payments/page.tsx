import { listAllDeposits } from "@/lib/account-balance";
import { PageHeader } from "@/components/admin/ui";
import { DepositsAdminPanel } from "@/components/admin/deposits-panel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Payments & Deposits" };

export default async function PaymentsAdmin() {
  const deposits = await listAllDeposits();
  const pendingCount = deposits.filter((d) => d.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Payments & Deposits"
        description={
          pendingCount > 0
            ? `${pendingCount} crypto ${pendingCount === 1 ? "deposit awaits" : "deposits await"} verification. Enter the exact USD amount received after fees to credit the collector's account.`
            : "Verify incoming crypto wallet deposits and credit the actual received amount to collector accounts."
        }
      />

      <DepositsAdminPanel initial={deposits} />
    </div>
  );
}
