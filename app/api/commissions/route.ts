import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { createDraft, sanitizeContact, toDraft } from "@/lib/commissions";
import { cleanText, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const body = await request.json().catch(() => ({}));
  const session = await getSession();
  const row = await createDraft();
  const updated = await prisma.commission.update({
    where: { id: row.id },
    data: {
      description: cleanText(String(body?.description || ""), 8000),
      instructions: cleanText(String(body?.instructions || ""), 4000),
      configuration: body?.configuration || {},
      contact: sanitizeContact(body?.contact),
      userId: session?.id || row.userId,
    },
    include: { uploads: true },
  });
  return NextResponse.json(toDraft(updated));
}
