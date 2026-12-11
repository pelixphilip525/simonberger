import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import {
  getActivePricingRules,
  savePricingRules,
  type CommissionPricingRules,
} from "@/lib/commission-pricing";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);
  const rules = await getActivePricingRules();
  return NextResponse.json(rules);
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  let body: CommissionPricingRules;
  try {
    body = (await request.json()) as CommissionPricingRules;
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  // Basic validation: no negative values and min <= max
  for (const [, scales] of Object.entries(body.baseMatrix || {})) {
    for (const [, range] of Object.entries(scales || {})) {
      if (range.minCents < 0 || range.maxCents < 0 || range.minCents > range.maxCents) {
        return jsonError("Base prices must be non-negative and minimum cannot exceed maximum.", 400);
      }
    }
  }
  if (
    body.glass?.turquoise &&
    (body.glass.turquoise.minPct < 0 ||
      body.glass.turquoise.maxPct < 0 ||
      body.glass.turquoise.minPct > body.glass.turquoise.maxPct)
  ) {
    return jsonError("Glass percentage adjustments must be non-negative and min <= max.", 400);
  }

  const saved = await savePricingRules(body, session.email);
  return NextResponse.json(saved);
}
