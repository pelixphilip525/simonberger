import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  let body: { action?: string; applicationId?: string; userId?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }

  const action = body.action;
  const userId = body.userId;
  if (!action || !userId) return jsonError("action and userId required.", 400);

  if (action === "approve") {
    if (body.applicationId) {
      await prisma.ambassadorApplication.update({
        where: { id: body.applicationId },
        data: { status: "APPROVED", reviewedAt: new Date(), reviewedBy: session.email },
      });
    }
    const code = `SB-${randomBytes(3).toString("hex").toUpperCase()}`;
    const profile = await prisma.ambassadorProfile.upsert({
      where: { userId },
      create: {
        userId,
        referralCode: code,
        discountPercentage: 10,
        status: "APPROVED",
        approvedBy: session.email,
      },
      update: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedBy: session.email,
        suspendedAt: null,
      },
    });
    // Ensure ambassador promotion can apply when ACTIVE — entitlement not required; engine checks profile.
    return NextResponse.json({ profile });
  }

  if (action === "reject" && body.applicationId) {
    await prisma.ambassadorApplication.update({
      where: { id: body.applicationId },
      data: { status: "REJECTED", reviewedAt: new Date(), reviewedBy: session.email },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "suspend") {
    await prisma.ambassadorProfile.update({
      where: { userId },
      data: { status: "SUSPENDED", suspendedAt: new Date() },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "reactivate") {
    await prisma.ambassadorProfile.update({
      where: { userId },
      data: { status: "APPROVED", suspendedAt: null },
    });
    return NextResponse.json({ ok: true });
  }

  return jsonError("Unknown action.", 400);
}
