import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { listAllDeposits, rejectDeposit, verifyAndCreditDeposit } from "@/lib/account-balance";
import { cleanText, jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const deposits = await listAllDeposits();
    return NextResponse.json({ deposits });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Unauthorized.", 401);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const depositId = cleanText(String(body?.depositId || ""), 80);
    const action = String(body?.action || "");
    const adminNote = cleanText(String(body?.adminNote || ""), 300) || null;

    if (!depositId) return jsonError("Deposit ID is required.", 400);

    if (action === "reject") {
      await rejectDeposit({ depositId, adminId: admin.id, adminNote });
      revalidatePath("/admin/payments");
      return NextResponse.json({ ok: true, status: "REJECTED" });
    }

    if (action === "verify") {
      const actualUsd = Number(body?.actualReceivedUsd);
      if (!Number.isFinite(actualUsd) || actualUsd <= 0) {
        return jsonError("Enter the actual USD amount received (greater than $0).", 400);
      }
      const actualReceivedCents = Math.round(actualUsd * 100);
      const result = await verifyAndCreditDeposit({
        depositId,
        actualReceivedCents,
        adminId: admin.id,
        adminNote,
      });
      revalidatePath("/admin/payments");
      return NextResponse.json({ ok: true, status: "CREDITED", ...result });
    }

    return jsonError("Unsupported action.", 400);
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not process deposit.", 400);
  }
}
