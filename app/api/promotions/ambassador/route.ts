import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, cleanText } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);

  let body: { content?: string };
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400);
  }
  const content = cleanText(body.content || "", 4000);
  if (content.length < 40) {
    return jsonError("Please share how you intend to introduce genuine collectors (at least a short paragraph).", 400);
  }

  const existing = await prisma.ambassadorApplication.findUnique({ where: { userId: session.id } });
  if (existing && ["SUBMITTED", "UNDER_REVIEW", "APPROVED"].includes(existing.status)) {
    return jsonError("An application is already on file.", 400);
  }

  const message = await prisma.contactMessage.create({
    data: {
      name: session.name,
      email: session.email,
      topic: "Art Ambassador Application",
      message: content,
    },
  });

  const application = await prisma.ambassadorApplication.upsert({
    where: { userId: session.id },
    create: {
      userId: session.id,
      applicationContent: content,
      contactMessageId: message.id,
      status: "SUBMITTED",
    },
    update: {
      applicationContent: content,
      contactMessageId: message.id,
      status: "SUBMITTED",
      reviewedAt: null,
      reviewedBy: null,
    },
  });

  return NextResponse.json({ application });
}
