import { prisma } from "@/lib/db";

export type DeskCounts = {
  unreadMessages: number;
  callRequests: number;
  newCommissions: number;
  ordersAwaitingPayment: number;
  latePayments: number;
  unpricedWorks: number;
  activeWallets: number;
  subscribers: number;
};

/** Live counts used by the desk navigation badges and the overview dashboard. */
export async function getDeskCounts(): Promise<DeskCounts> {
  const [
    unreadMessages,
    callRows,
    newCommissions,
    ordersAwaitingPayment,
    latePayments,
    unpricedWorks,
    activeWallets,
    subscribers,
  ] = await Promise.all([
    prisma.contactMessage.count({ where: { readAt: null } }),
    prisma.$queryRaw<{ n: number }[]>`SELECT COUNT(*)::int AS "n" FROM "CallSchedule" WHERE "status" = 'REQUESTED'`,
    prisma.commission.count({ where: { status: "SUBMITTED" } }),
    prisma.order.count({ where: { paymentStatus: { in: ["UNPAID", "AWAITING_QUOTE", "PENDING"] } } }),
    prisma.payment.count({ where: { status: "LATE_REVIEW" } }),
    prisma.product.count({ where: { published: true, priceCents: null } }),
    prisma.walletConfig.count({ where: { active: true } }),
    prisma.newsletterSubscriber.count({ where: { active: true } }),
  ]);

  return {
    unreadMessages,
    callRequests: callRows[0]?.n ?? 0,
    newCommissions,
    ordersAwaitingPayment,
    latePayments,
    unpricedWorks,
    activeWallets,
    subscribers,
  };
}
