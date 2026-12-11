import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { calculateCommissionEstimate, getActivePricingRules } from "@/lib/commission-pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let configuration: Record<string, string> = {};
  try {
    const body = (await request.json()) as { configuration?: Record<string, string> };
    if (body?.configuration && typeof body.configuration === "object") {
      configuration = body.configuration;
    }
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const [rules, options] = await Promise.all([
    getActivePricingRules(),
    prisma.commissionOption.findMany({ where: { active: true } }).catch(() => []),
  ]);

  const byId = new Map(options.map((o) => [o.id, o.label]));
  const selectedLabels: Record<string, string | undefined> = {};
  for (const [groupKey, value] of Object.entries(configuration)) {
    if (!value) continue;
    selectedLabels[groupKey] = byId.get(value) || value;
  }

  const estimate = calculateCommissionEstimate(selectedLabels, rules);
  return NextResponse.json(estimate);
}
