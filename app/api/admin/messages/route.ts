import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { getSettings } from "@/lib/settings";
import { sendMail } from "@/lib/email";
import { cleanText, formatWhen, jsonError } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { loadSerializedMessages, type SerializedReply } from "@/lib/admin-messages";

export const dynamic = "force-dynamic";

async function requireAdminApi() {
  try {
    return await requireAdmin();
  } catch {
    return null;
  }
}

export async function GET() {
  const admin = await requireAdminApi();
  if (!admin) return jsonError("Unauthorized.", 401);

  try {
    const messages = await loadSerializedMessages();
    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Failed to load admin messages:", error);
    return jsonError("Unable to load messages.", 500);
  }
}

export async function PATCH(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return jsonError("Unauthorized.", 401);

  const body = await request.json().catch(() => null);
  const action = String(body?.action || "");

  try {
    if (action === "markAllRead") {
      const now = new Date();
      await prisma.contactMessage.updateMany({
        where: { readAt: null },
        data: { readAt: now },
      });
      revalidatePath("/admin/messages");
      revalidatePath("/admin", "layout");
      return NextResponse.json({ ok: true, readAt: now.toISOString() });
    }

    if (action === "setRead") {
      const id = cleanText(String(body?.id || ""), 80);
      const read = Boolean(body?.read);
      if (!id) return jsonError("Message id is required.", 400);

      const readAt = read ? new Date() : null;
      const updated = await prisma.contactMessage.updateMany({
        where: { id },
        data: { readAt },
      });
      if (updated.count === 0) return jsonError("Message not found.", 404);

      revalidatePath("/admin/messages");
      revalidatePath("/admin", "layout");
      return NextResponse.json({ ok: true, id, readAt: readAt ? readAt.toISOString() : null });
    }

    return jsonError("Invalid action.", 400);
  } catch (error) {
    console.error("Failed to update message status:", error);
    return jsonError("Unable to update message status.", 500);
  }
}

export async function POST(request: Request) {
  const admin = await requireAdminApi();
  if (!admin) return jsonError("Unauthorized.", 401);

  const payload = await request.json().catch(() => null);
  const id = cleanText(String(payload?.id || ""), 80);
  const replyBody = cleanText(String(payload?.body || ""), 5000);

  if (!id) return jsonError("Message id is required.", 400);
  if (!replyBody) return jsonError("Write a reply before sending.", 400);

  const message = await prisma.contactMessage.findUnique({ where: { id } });
  if (!message) return jsonError("Message not found.", 404);

  const settings = await getSettings();
  const quoted = message.message
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const text = [
    `Hello ${message.name},`,
    "",
    replyBody,
    "",
    "Warm regards,",
    "Simon Berger Studio",
    "",
    "---",
    `You wrote on ${formatWhen(message.createdAt, true)}:`,
    quoted,
  ].join("\n");

  let delivered: boolean;
  try {
    const result = await sendMail({
      to: message.email,
      subject: `Re: ${message.topic}`,
      text,
      replyTo: settings.contact.email || undefined,
    });
    delivered = result.delivered;
  } catch (error) {
    console.error("Reply email failed:", error);
    return jsonError("Unable to send your reply. Please try again.", 502);
  }

  const replyId = randomBytes(12).toString("hex");
  const now = new Date();

  try {
    await prisma.$executeRaw`
      INSERT INTO "MessageReply" ("id", "messageId", "body", "sentTo", "delivered", "createdAt")
      VALUES (${replyId}, ${id}, ${replyBody}, ${message.email}, ${delivered}, ${now})
    `;

    let readAt = message.readAt;
    if (!readAt) {
      readAt = now;
      await prisma.contactMessage.update({ where: { id }, data: { readAt } });
    }

    await audit({ actorId: admin.id, action: "message.reply", entityType: "ContactMessage", entityId: id });
    revalidatePath("/admin/messages");
    revalidatePath("/admin", "layout");

    const reply: SerializedReply = {
      id: replyId,
      messageId: id,
      body: replyBody,
      sentTo: message.email,
      delivered,
      createdAt: now.toISOString(),
    };

    return NextResponse.json({
      ok: true,
      reply,
      delivered,
      readAt: readAt.toISOString(),
    });
  } catch (error) {
    console.error("Failed to persist reply:", error);
    return jsonError("Unable to save your reply. Please try again.", 500);
  }
}
