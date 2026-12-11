import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserBalanceCents, listUserDeposits, listUserTransactions } from "@/lib/account-balance";
import { AccountBalanceView } from "@/components/account-balance-view";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account Balance & Deposits" };

export default async function AccountBalancePage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/account/balance");

  const [balanceCents, deposits, transactions, wallets] = await Promise.all([
    getUserBalanceCents(session.id),
    listUserDeposits(session.id),
    listUserTransactions(session.id),
    prisma.walletConfig.findMany({
      where: { active: true },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        label: true,
        networkName: true,
        tokenSymbol: true,
        address: true,
      },
    }),
  ]);

  return (
    <AccountBalanceView
      initialBalanceCents={balanceCents}
      initialDeposits={deposits}
      initialTransactions={transactions}
      wallets={wallets}
    />
  );
}
