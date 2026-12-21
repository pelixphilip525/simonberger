import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserBalanceCents, listUserDeposits, listUserTransactions } from "@/lib/account-balance";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in to view your account balance.", 401);

  const lite = new URL(request.url).searchParams.get("lite") === "1";
  if (lite) {
    const balanceCents = await getUserBalanceCents(session.id);
    return NextResponse.json({ balanceCents });
  }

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

  return NextResponse.json({ balanceCents, deposits, transactions, wallets });
}
