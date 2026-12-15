import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { recordDailyCheckIn } from "@/lib/acquisition-benefits";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);

  const [entitlements, ambassador, streak, paidCount, reservations, checkIns] = await Promise.all([
    prisma.customerEntitlement.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.ambassadorProfile.findUnique({ where: { userId: session.id } }),
    prisma.checkInStreakCycle.findFirst({
      where: { userId: session.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.count({ where: { userId: session.id, paymentStatus: "PAID" } }),
    prisma.artworkReservation.findMany({
      where: { userId: session.id, status: "ACTIVE" },
      include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } } } } },
      orderBy: { expiresAt: "asc" },
    }),
    prisma.dailyCheckIn.findMany({
      where: { userId: session.id },
      orderBy: { checkedInAt: "desc" },
      take: 14,
    }),
  ]);

  const application = await prisma.ambassadorApplication.findUnique({ where: { userId: session.id } });

  return NextResponse.json({
    firstAcquisitionEligible: paidCount === 0,
    paidOrderCount: paidCount,
    entitlements,
    ambassador: ambassador
      ? {
          status: ambassador.status,
          referralCode: ambassador.referralCode,
          discountPercentage: ambassador.discountPercentage,
          expiresAt: ambassador.expiresAt,
        }
      : null,
    ambassadorApplication: application
      ? { status: application.status, createdAt: application.createdAt }
      : null,
    streak: streak
      ? {
          consecutiveDays: streak.consecutiveDays,
          lastCheckinDate: streak.lastCheckinDate,
          status: streak.status,
        }
      : null,
    recentCheckIns: checkIns,
    reservations: reservations.map((r) => ({
      id: r.id,
      expiresAt: r.expiresAt,
      product: {
        id: r.product.id,
        title: r.product.title,
        slug: r.product.slug,
        imageKey: r.product.images[0]?.storageKey || null,
      },
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);
  let body: { action?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }
  if (body.action === "checkin") {
    const result = await recordDailyCheckIn(session.id);
    return NextResponse.json(result);
  }
  return jsonError("Unknown action.", 400);
}
