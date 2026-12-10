import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

export const dynamic = "force-dynamic";

/**
 * Lightweight real-time activity fingerprint for signed-in collectors.
 * Polled by <UserLiveSync /> so studio replies, order stage updates, quotes,
 * commission updates, and call confirmations appear automatically without reloading.
 */
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const [latestOrder, latestCommission, latestReplyRows, latestCallRows] = await Promise.all([
      prisma.order.findFirst({
        where: {
          OR: [
            { userId: session.id },
            { email: { equals: session.email, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          reference: true,
          status: true,
          paymentStatus: true,
          totalCents: true,
          updatedAt: true,
        },
      }),
      prisma.commission.findFirst({
        where: { userId: session.id },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          reference: true,
          status: true,
          paymentStatus: true,
          payableCents: true,
          updatedAt: true,
        },
      }),
      prisma.$queryRaw<
        {
          id: string;
          topic: string;
          createdAt: Date;
        }[]
      >`
        SELECT r."id", m."topic", r."createdAt"
        FROM "MessageReply" r
        INNER JOIN "ContactMessage" m ON m."id" = r."messageId"
        WHERE LOWER(m."email") = LOWER(${session.email})
        ORDER BY r."createdAt" DESC
        LIMIT 1
      `,
      prisma.$queryRaw<
        {
          id: string;
          status: string;
          preferredDate: string;
          preferredTime: string;
          updatedAt: Date;
        }[]
      >`
        SELECT c."id", c."status", c."preferredDate", c."preferredTime", c."updatedAt"
        FROM "CallSchedule" c
        WHERE c."userId" = ${session.id} OR LOWER(c."email") = LOWER(${session.email})
        ORDER BY c."updatedAt" DESC
        LIMIT 1
      `,
    ]);

    const latestReply = latestReplyRows[0] ?? null;
    const latestCall = latestCallRows[0] ?? null;

    return NextResponse.json({
      latestOrder: latestOrder
        ? {
            id: latestOrder.id,
            reference: latestOrder.reference,
            status: latestOrder.status,
            paymentStatus: latestOrder.paymentStatus,
            totalCents: latestOrder.totalCents,
            updatedAt: latestOrder.updatedAt.toISOString(),
          }
        : null,
      latestCommission: latestCommission
        ? {
            id: latestCommission.id,
            reference: latestCommission.reference,
            status: latestCommission.status,
            paymentStatus: latestCommission.paymentStatus,
            payableCents: latestCommission.payableCents,
            updatedAt: latestCommission.updatedAt.toISOString(),
          }
        : null,
      latestReply: latestReply
        ? {
            id: latestReply.id,
            topic: latestReply.topic,
            createdAt: new Date(latestReply.createdAt).toISOString(),
          }
        : null,
      latestCall: latestCall
        ? {
            id: latestCall.id,
            status: latestCall.status,
            preferredDate: latestCall.preferredDate,
            preferredTime: latestCall.preferredTime,
            updatedAt: new Date(latestCall.updatedAt).toISOString(),
          }
        : null,
    });
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503 });
    }
    throw error;
  }
}
