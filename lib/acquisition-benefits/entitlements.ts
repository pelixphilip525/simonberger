import { prisma } from "@/lib/db";
import { addCalendarDays, localDateString, DEFAULT_TZ } from "./time";

/** Finalize redemptions after verified payment. Idempotent via idempotencyKey. */
export async function finalizeOrderPromotions(input: {
  orderId: string;
  userId: string | null;
  snapshotId?: string | null;
  appliedDiscounts: Array<{
    promotionId: string;
    promotionType: string;
    savingsCents: number;
  }>;
  appliedBenefits: Array<{ kind: string; promotionId?: string }>;
  originalSubtotalCents: number;
}) {
  if (!input.appliedDiscounts.length && !input.appliedBenefits.length) return;

  for (const d of input.appliedDiscounts) {
    const key = `order:${input.orderId}:promo:${d.promotionId}`;
    const existing = await prisma.promotionRedemption.findUnique({ where: { idempotencyKey: key } });
    if (existing) continue;
    const promoExists = await prisma.promotion.findUnique({
      where: { id: d.promotionId },
      select: { id: true },
    });
    await prisma.promotionRedemption.create({
      data: {
        promotionId: promoExists?.id ?? null,
        userId: input.userId,
        orderId: input.orderId,
        originalAmount: input.originalSubtotalCents,
        discountAmount: d.savingsCents,
        status: "APPLIED",
        idempotencyKey: key,
      },
    });
  }

  // Mark matching entitlements redeemed
  if (input.userId) {
    for (const d of input.appliedDiscounts) {
      await prisma.customerEntitlement.updateMany({
        where: {
          userId: input.userId,
          status: { in: ["AVAILABLE", "RESERVED"] },
          OR: [{ promotionId: d.promotionId }, { id: d.promotionId }],
        },
        data: {
          status: "REDEEMED",
          redeemedAt: new Date(),
          redeemedOrderId: input.orderId,
        },
      });
    }
  }

  // Post-purchase: second acquisition + commission privilege after first PAID
  if (input.userId) {
    await grantPostPurchaseEntitlements(input.userId, input.orderId, input.appliedBenefits);
  }

  // Delivery priority
  const priority = input.appliedBenefits.some((b) => b.kind === "PRIORITY_DELIVERY");
  if (priority) {
    await prisma.deliveryPriority.upsert({
      where: { orderId: input.orderId },
      create: {
        orderId: input.orderId,
        priorityLevel: 1,
        priorityScore: 100,
        eligibilityFactors: { reason: "MULTI_ARTWORK_ACQUISITION" },
      },
      update: { priorityLevel: 1, priorityScore: 100 },
    });
    await prisma.order.update({
      where: { id: input.orderId },
      data: { deliveryPriorityLevel: 1 },
    });
  }
}

async function grantPostPurchaseEntitlements(
  userId: string,
  orderId: string,
  benefits: Array<{ kind: string; promotionId?: string }>,
) {
  const settings = await prisma.promotionSettings.findUnique({ where: { id: "default" } });
  const secondDays = settings?.secondAcquisitionDays ?? 60;
  const commissionDays = settings?.commissionPrivilegeDays ?? 90;
  const paidCount = await prisma.order.count({ where: { userId, paymentStatus: "PAID" } });

  if (paidCount === 1) {
    const secondPromo = await prisma.promotion.findFirst({
      where: { promotionType: "SECOND_ACQUISITION" },
    });
    const existing = await prisma.customerEntitlement.findFirst({
      where: { userId, benefitType: "SECOND_ACQUISITION", status: { in: ["AVAILABLE", "RESERVED", "REDEEMED"] } },
    });
    if (!existing) {
      await prisma.customerEntitlement.create({
        data: {
          userId,
          promotionId: secondPromo?.id,
          benefitType: "SECOND_ACQUISITION",
          sourceType: "ORDER",
          sourceId: orderId,
          benefitValue: secondPromo?.discountValue ?? 15,
          expiresAt: new Date(Date.now() + secondDays * 24 * 60 * 60 * 1000),
          status: "AVAILABLE",
        },
      });
    }

    const commissionPromo = await prisma.promotion.findFirst({
      where: { promotionType: "ARTWORK_COMMISSION_PRIVILEGE" },
    });
    const existingCommission = await prisma.customerEntitlement.findFirst({
      where: {
        userId,
        benefitType: "ARTWORK_COMMISSION_PRIVILEGE",
        status: { in: ["AVAILABLE", "RESERVED"] },
      },
    });
    if (!existingCommission) {
      await prisma.customerEntitlement.create({
        data: {
          userId,
          promotionId: commissionPromo?.id,
          benefitType: "ARTWORK_COMMISSION_PRIVILEGE",
          sourceType: "ORDER",
          sourceId: orderId,
          benefitValue: commissionPromo?.discountValue ?? 10,
          expiresAt: new Date(Date.now() + commissionDays * 24 * 60 * 60 * 1000),
          status: "AVAILABLE",
        },
      });
    }
  }

  if (benefits.some((b) => b.kind === "COMPLIMENTARY_CALL")) {
    const existingCall = await prisma.customerEntitlement.findFirst({
      where: {
        userId,
        benefitType: "COMPLIMENTARY_CALL",
        sourceId: orderId,
      },
    });
    if (!existingCall) {
      await prisma.customerEntitlement.create({
        data: {
          userId,
          benefitType: "COMPLIMENTARY_CALL",
          sourceType: "ORDER",
          sourceId: orderId,
          benefitValue: 1,
          status: "AVAILABLE",
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        },
      });
    }
  }
}

/** Seven Days of Art check-in. */
export async function recordDailyCheckIn(userId: string, now = new Date()) {
  const settings = await prisma.promotionSettings.findUnique({ where: { id: "default" } });
  const tz = settings?.businessTimezone || DEFAULT_TZ;
  const required = settings?.checkInRequiredDays ?? 7;
  const rewardPct = settings?.checkInRewardPct ?? 5;
  const today = localDateString(now, tz);

  const existing = await prisma.dailyCheckIn.findUnique({
    where: { userId_qualifyingLocalDate: { userId, qualifyingLocalDate: today } },
  });
  if (existing) {
    const cycle = existing.streakCycleId
      ? await prisma.checkInStreakCycle.findUnique({ where: { id: existing.streakCycleId } })
      : null;
    return { alreadyCheckedIn: true, consecutiveDays: cycle?.consecutiveDays ?? 1, rewardUnlocked: false, today };
  }

  let cycle = await prisma.checkInStreakCycle.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  const yesterday = addCalendarDays(today, -1);
  if (!cycle) {
    cycle = await prisma.checkInStreakCycle.create({
      data: {
        userId,
        cycleStartDate: today,
        lastCheckinDate: today,
        consecutiveDays: 1,
        status: "ACTIVE",
      },
    });
  } else if (cycle.lastCheckinDate === yesterday) {
    cycle = await prisma.checkInStreakCycle.update({
      where: { id: cycle.id },
      data: {
        lastCheckinDate: today,
        consecutiveDays: cycle.consecutiveDays + 1,
      },
    });
  } else if (cycle.lastCheckinDate === today) {
    // no-op
  } else {
    // Missed a day — reset
    await prisma.checkInStreakCycle.update({
      where: { id: cycle.id },
      data: { status: "ABANDONED" },
    });
    cycle = await prisma.checkInStreakCycle.create({
      data: {
        userId,
        cycleStartDate: today,
        lastCheckinDate: today,
        consecutiveDays: 1,
        status: "ACTIVE",
      },
    });
  }

  await prisma.dailyCheckIn.create({
    data: {
      userId,
      qualifyingLocalDate: today,
      timezone: tz,
      streakCycleId: cycle.id,
    },
  });

  let rewardUnlocked = false;
  if (cycle.consecutiveDays >= required) {
    const sevenPromo = await prisma.promotion.findFirst({ where: { promotionType: "SEVEN_DAY_CHECKIN" } });
    // Expire end of today in business TZ ≈ now + remaining hours; use end of calendar day UTC approx
    const expiresAt = new Date(`${today}T23:59:59.999Z`);
    const ent = await prisma.customerEntitlement.create({
      data: {
        userId,
        promotionId: sevenPromo?.id,
        benefitType: "SEVEN_DAY_REWARD",
        sourceType: "CHECKIN",
        sourceId: cycle.id,
        benefitValue: rewardPct,
        status: "AVAILABLE",
        expiresAt,
      },
    });
    await prisma.checkInStreakCycle.update({
      where: { id: cycle.id },
      data: { status: "COMPLETED", completedAt: now, rewardEntitlementId: ent.id },
    });
    rewardUnlocked = true;
  }

  return {
    alreadyCheckedIn: false,
    consecutiveDays: cycle.consecutiveDays,
    rewardUnlocked,
    today,
  };
}
