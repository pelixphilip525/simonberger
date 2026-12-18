import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { evaluateAcquisitionBenefits, effectivePromotionStatus } from "@/lib/acquisition-benefits";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** Public: active/scheduled campaigns safe for display + optional cart evaluation. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "campaigns";
  const now = new Date();

  if (mode === "announcement") {
    const promos = await prisma.promotion.findMany({
      where: { showAnnouncement: true, status: { in: ["ACTIVE", "SCHEDULED"] } },
      orderBy: { priority: "desc" },
    });
    const live = promos.find((p) => effectivePromotionStatus(p.status, now, p.startAt, p.endAt) === "ACTIVE");
    if (!live?.announcementMessage) return NextResponse.json({ announcement: null });
    return NextResponse.json({
      announcement: {
        message: live.announcementMessage,
        href: live.announcementHref,
        promotionId: live.id,
      },
    });
  }

  if (mode === "homepage") {
    const promos = await prisma.promotion.findMany({
      where: { showHomepage: true, status: { in: ["ACTIVE", "SCHEDULED"] } },
      orderBy: [{ priority: "desc" }, { name: "asc" }],
    });
    const cards = promos
      .filter((p) => effectivePromotionStatus(p.status, now, p.startAt, p.endAt) === "ACTIVE")
      .slice(0, 4)
      .map((p) => ({
        id: p.id,
        type: p.promotionType,
        title: p.customerTitle || p.name,
        description: p.customerDescription || p.description,
        discountLabel:
          p.discountType === "PERCENT" && p.discountValue > 0 ? `Up to ${p.discountValue}%` : null,
        href: "/acquisition-benefits",
      }));
    return NextResponse.json({ cards });
  }

  const promos = await prisma.promotion.findMany({
    where: { status: { in: ["ACTIVE", "SCHEDULED", "DRAFT"] } },
    orderBy: [{ priority: "desc" }, { name: "asc" }],
    select: {
      id: true,
      promotionType: true,
      name: true,
      slug: true,
      customerTitle: true,
      customerDescription: true,
      description: true,
      discountType: true,
      discountValue: true,
      status: true,
      startAt: true,
      endAt: true,
      showHomepage: true,
      showAccount: true,
    },
  });

  // Public catalogue: only ACTIVE-in-window; include DRAFT metadata as "coming soon" without claiming eligibility
  const publicList = promos
    .map((p) => {
      const effective = effectivePromotionStatus(p.status, now, p.startAt, p.endAt);
      return { ...p, effectiveStatus: effective };
    })
    .filter((p) => p.effectiveStatus === "ACTIVE" || p.status === "DRAFT");

  return NextResponse.json({ promotions: publicList });
}

/** Authenticated: evaluate a bag of product lines. */
export async function POST(request: Request) {
  const session = await getSession();
  let body: {
    lines?: Array<{ productId: string; quantity: number; unitPriceCents: number }>;
    shippingCents?: number | null;
    country?: string | null;
  };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }
  if (!body.lines?.length) return jsonError("lines required.", 400);

  const evaluation = await evaluateAcquisitionBenefits({
    userId: session?.id || null,
    forCatalogue: !session?.id,
    lines: body.lines,
    shippingCents: body.shippingCents,
    country: body.country,
  });
  return NextResponse.json({ evaluation });
}
