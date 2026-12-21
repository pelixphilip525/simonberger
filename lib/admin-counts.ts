import { prisma } from "@/lib/db";
import { getPendingDepositCount } from "@/lib/account-balance";

export type DeskCounts = {
  unreadMessages: number;
  callRequests: number;
  newCommissions: number;
  ordersAwaitingPayment: number;
  latePayments: number;
  pendingDeposits: number;
  unpricedWorks: number;
  activeWallets: number;
  subscribers: number;
};

const COUNTS_TTL_MS = 8_000;
let countsCache: { value: DeskCounts; expiresAt: number } | null = null;

/** Live counts used by the desk navigation badges and the overview dashboard. */
export async function getDeskCounts(): Promise<DeskCounts> {
  if (countsCache && countsCache.expiresAt > Date.now()) return countsCache.value;
  const [
    unreadMessages,
    callRows,
    newCommissions,
    ordersAwaitingPayment,
    latePayments,
    pendingDeposits,
    unpricedWorks,
    activeWallets,
    subscribers,
  ] = await Promise.all([
    prisma.contactMessage.count({ where: { readAt: null } }),
    prisma.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS "n" FROM "CallSchedule" WHERE "status" = 'REQUESTED'`,
    prisma.commission.count({ where: { status: "SUBMITTED" } }),
    prisma.order.count({ where: { paymentStatus: { in: ["UNPAID", "AWAITING_QUOTE", "PENDING"] } } }),
    prisma.payment.count({ where: { status: "LATE_REVIEW" } }),
    getPendingDepositCount().catch(() => 0),
    prisma.product.count({ where: { published: true, priceCents: null } }),
    prisma.walletConfig.count({ where: { active: true } }),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
  ]);

  const value = {
    unreadMessages,
    callRequests: callRows[0]?.n ?? 0,
    newCommissions,
    ordersAwaitingPayment,
    latePayments,
    pendingDeposits,
    unpricedWorks,
    activeWallets,
    subscribers,
  };
  countsCache = { value, expiresAt: Date.now() + COUNTS_TTL_MS };
  return value;
}

export function invalidateDeskCounts() {
  countsCache = null;
}
