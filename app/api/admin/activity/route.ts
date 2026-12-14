import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getDeskCounts } from "@/lib/admin-counts";
import { getLatestVisitorLocation, getLatestWalletConnect } from "@/lib/user-locations";
import { getLatestDeposit } from "@/lib/account-balance";
import { jsonError } from "@/lib/utils";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";
import { sweepAbandonedCartsNow } from "@/lib/abandoned-carts";

export const dynamic = "force-dynamic";

/**
 * Lightweight activity fingerprint for the studio desk.
 * The admin UI polls this and refreshes when new messages, calls, orders,
 * commissions, or payments arrive.
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

    await sweepAbandonedCartsNow().catch(() => undefined);

    const [
      counts,
      latestMessage,
      latestCall,
      latestOrder,
      latestPayment,
      latestUser,
      latestVisit,
      latestWalletConnect,
      latestDeposit,
    ] = await Promise.all([
      getDeskCounts(),
      prisma.contactMessage.findFirst({
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, topic: true, createdAt: true, readAt: true },
      }),
      prisma.$queryRaw<
        {
          id: string;
          name: string;
          status: string;
          createdAt: Date;
          updatedAt: Date;
          productTitle: string | null;
        }[]
      >`
        SELECT c."id", c."name", c."status", c."createdAt", c."updatedAt", p."title" AS "productTitle"
        FROM "CallSchedule" c
        LEFT JOIN "Product" p ON p."id" = c."productId"
        ORDER BY c."createdAt" DESC
        LIMIT 1
      `,
      prisma.order.findFirst({
        orderBy: { createdAt: "desc" },
        select: { id: true, reference: true, customerName: true, kind: true, createdAt: true },
      }),
      prisma.payment.findFirst({
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          status: true,
          updatedAt: true,
          order: { select: { reference: true } },
          commission: { select: { reference: true } },
        },
      }),
      prisma.user.findFirst({
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, email: true, createdAt: true },
      }),
      getLatestVisitorLocation().catch(() => null),
      getLatestWalletConnect().catch(() => null),
      getLatestDeposit().catch(() => null),
    ]);

    const call = latestCall[0] ?? null;

    return NextResponse.json({
      counts: {
        unreadMessages: counts.unreadMessages,
        callRequests: counts.callRequests,
        newCommissions: counts.newCommissions,
        ordersAwaitingPayment: counts.ordersAwaitingPayment,
        latePayments: counts.latePayments,
        pendingDeposits: counts.pendingDeposits,
      },
      latestMessage: latestMessage
        ? {
            id: latestMessage.id,
            name: latestMessage.name,
            topic: latestMessage.topic,
            createdAt: latestMessage.createdAt.toISOString(),
            unread: !latestMessage.readAt,
          }
        : null,
      latestCall: call
        ? {
            id: call.id,
            name: call.name,
            status: call.status,
            productTitle: call.productTitle,
            createdAt: new Date(call.createdAt).toISOString(),
            updatedAt: new Date(call.updatedAt).toISOString(),
          }
        : null,
      latestOrder: latestOrder
        ? {
            id: latestOrder.id,
            reference: latestOrder.reference,
            customerName: latestOrder.customerName,
            kind: latestOrder.kind,
            createdAt: latestOrder.createdAt.toISOString(),
          }
        : null,
      latestUser: latestUser
        ? {
            id: latestUser.id,
            name: latestUser.name,
            email: latestUser.email,
            createdAt: latestUser.createdAt.toISOString(),
          }
        : null,
      latestVisit: latestVisit
        ? {
            id: latestVisit.id,
            ip: latestVisit.ip,
            area: latestVisit.area,
            who: latestVisit.name || latestVisit.email || "Guest",
            userId: latestVisit.userId,
            path: latestVisit.path,
            createdAt: new Date(latestVisit.createdAt).toISOString(),
          }
        : null,
      latestWalletConnect: latestWalletConnect
        ? {
            id: latestWalletConnect.id,
            ip: latestWalletConnect.ip,
            area: latestWalletConnect.area,
            region: latestWalletConnect.region,
            country: latestWalletConnect.country,
            who: latestWalletConnect.name || latestWalletConnect.email || "Guest",
            email: latestWalletConnect.email,
            userId: latestWalletConnect.userId,
            path: latestWalletConnect.path,
            createdAt: new Date(latestWalletConnect.createdAt).toISOString(),
          }
        : null,
      latestPayment: latestPayment
        ? {
            id: latestPayment.id,
            status: latestPayment.status,
            reference: latestPayment.order?.reference || latestPayment.commission?.reference || "",
            updatedAt: latestPayment.updatedAt.toISOString(),
          }
        : null,
      latestDeposit: latestDeposit
        ? {
            id: latestDeposit.id,
            status: latestDeposit.status,
            requestedCents: latestDeposit.requestedCents,
            who: latestDeposit.userName || latestDeposit.userEmail || "Collector",
            createdAt: latestDeposit.createdAt,
          }
        : null,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503 });
    }
    throw error;
  }
}
