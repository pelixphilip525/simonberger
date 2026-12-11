import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanText, slugify } from "@/lib/utils";

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const groupKey = slugify(String(body.groupKey || "")) || "options";
    const groupLabel = cleanText(String(body.groupLabel || ""), 80);
    const label = cleanText(String(body.label || ""), 120);
    if (!groupLabel || !label) {
      return NextResponse.json({ error: "Group label and option label are required." }, { status: 400 });
    }
    const created = await prisma.commissionOption.create({
      data: {
        groupKey,
        groupLabel,
        label,
        description: cleanText(String(body.description || ""), 400),
        priceCents: null,
        active: body.active !== false,
        sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
      },
    });
    revalidatePath("/admin/pricing");
    revalidatePath("/commissions/new");
    return NextResponse.json({ option: created });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not add option.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const id = String(body.id || "");
    if (!id) {
      return NextResponse.json({ error: "Option ID is required." }, { status: 400 });
    }
    const updated = await prisma.commissionOption.update({
      where: { id },
      data: { active: Boolean(body.active) },
    });
    revalidatePath("/admin/pricing");
    revalidatePath("/commissions/new");
    return NextResponse.json({ option: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update option.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || "";
    if (!id) {
      return NextResponse.json({ error: "Option ID is required." }, { status: 400 });
    }
    await prisma.commissionOption.delete({ where: { id } });
    revalidatePath("/admin/pricing");
    revalidatePath("/commissions/new");
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete option.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
