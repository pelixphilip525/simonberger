import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getDeskCounts } from "@/lib/admin-counts";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Lightweight activity fingerprint for the studio desk.
 * The admin UI polls this and refreshes when new messages or calls arrive.
 */
export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  const [counts, latestMessage, latestCall] = await Promise.all([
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
  ]);

  const call = latestCall[0] ?? null;

  return NextResponse.json({
    counts: {
      unreadMessages: counts.unreadMessages,
      callRequests: counts.callRequests,
      newCommissions: counts.newCommissions,
      ordersAwaitingPayment: counts.ordersAwaitingPayment,
      latePayments: counts.latePayments,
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
    serverTime: new Date().toISOString(),
  });
}
