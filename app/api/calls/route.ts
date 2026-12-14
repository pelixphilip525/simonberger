import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendMail } from "@/lib/email";
import { getSettings } from "@/lib/settings";
import { deductBalanceForPurchase } from "@/lib/account-balance";
import { rateLimit } from "@/lib/rate-limit";
import { claimGuestCallsForUser, rescheduleOverdueCalls } from "@/lib/calls";
import { cleanText, clientIp, jsonError, sameOrigin } from "@/lib/utils";

const VALID_CHANNELS = new Set(["VIDEO", "PHONE", "WHATSAPP"]);
const CALL_DURATION_FEES: Record<string, { label: string; feeCents: number }> = {
  "15m": { label: "15 minutes", feeCents: 100 },
  "30m": { label: "30 minutes", feeCents: 100 },
  "30m+": { label: "More than 30 minutes", feeCents: 200 },
};

function isPastDate(dateStr: string) {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, "0");
  const d = String(today.getDate()).padStart(2, "0");
  return dateStr < `${y}-${m}-${d}`;
}

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);

  await rescheduleOverdueCalls();
  await claimGuestCallsForUser(session.id, session.email).catch(() => undefined);
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const calls = await prisma.$queryRaw<
    {
      id: string;
      productId: string | null;
      productSlug: string | null;
      productTitle: string | null;
      preferredDate: string;
      preferredTime: string;
      timezone: string;
      channel: string;
      notes: string;
      status: string;
      meetingLink: string | null;
      updatedAt: Date;
      createdAt: Date;
    }[]
  >`
    SELECT c."id", c."productId", p."slug" AS "productSlug", p."title" AS "productTitle",
           c."preferredDate", c."preferredTime", c."timezone", c."channel", c."notes",
           c."status", c."meetingLink", c."updatedAt", c."createdAt"
    FROM "CallSchedule" c
    LEFT JOIN "Product" p ON p."id" = c."productId"
    WHERE c."userId" = ${session.id}
      AND NOT (c."status" = 'CANCELLED' AND c."updatedAt" < ${cutoff})
    ORDER BY c."preferredDate" ASC, c."preferredTime" ASC
  `;

  return NextResponse.json({ calls });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  if (!rateLimit(`calls:${clientIp(request.headers)}`, 6, 60 * 60 * 1000).ok) {
    return jsonError("Too many call requests. Please try again later.", 429);
  }

  const body = await request.json().catch(() => ({}));
  if (body?.company) return NextResponse.json({ ok: true });

  const session = await getSession().catch(() => null);
  const paymentMethod = cleanText(String(body?.paymentMethod || "BALANCE"), 20).toUpperCase();
  // Guests may book calls when paying by wallet. Account balance still requires sign-in.
  if (!session && paymentMethod === "BALANCE") {
    return jsonError("Sign in to pay with account balance, or pay with a crypto wallet as a guest.", 401);
  }

  const name = cleanText(String(body?.name || session?.name || ""), 80);
  const email = cleanText(String(body?.email || session?.email || ""), 160).toLowerCase();
  const phone = cleanText(String(body?.phone || session?.phone || ""), 40);
  const preferredDate = cleanText(String(body?.preferredDate || ""), 20);
  const preferredTime = cleanText(String(body?.preferredTime || ""), 20);
  const timezone = cleanText(String(body?.timezone || "UTC"), 64);
  const rawChannel = cleanText(String(body?.channel || "VIDEO"), 20).toUpperCase();
  const channel = VALID_CHANNELS.has(rawChannel) ? rawChannel : "VIDEO";
  const notes = cleanText(String(body?.notes || ""), 2000);
  const productId = body?.productId ? cleanText(String(body.productId), 64) : null;
  const productTitle = body?.productTitle ? cleanText(String(body.productTitle), 140) : null;

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonError("Please enter your name and a valid email address.");
  }
  if (phone.length < 5) {
    return jsonError("Please enter a valid phone number.");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) || !preferredTime) {
    return jsonError("Please select a preferred date and time.");
  }
  if (isPastDate(preferredDate)) {
    return jsonError("Please choose today or a future date.");
  }

  const id = `call_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const durationId = cleanText(String(body?.durationId || "30m"), 10);
  const durationMeta = CALL_DURATION_FEES[durationId] ?? CALL_DURATION_FEES["30m"];

  let balanceAfterCents: number | null = null;
  if (paymentMethod === "BALANCE") {
    if (!session) {
      return jsonError("Sign in to pay with account balance.", 401);
    }
    try {
      const deducted = await deductBalanceForPurchase({
        userId: session.id,
        amountCents: durationMeta.feeCents,
        reference: id,
        description: `Private call (${durationMeta.label})${productTitle ? ` — ${productTitle}` : ""}`,
      });
      balanceAfterCents = deducted.balanceAfterCents;
    } catch (reason) {
      return jsonError(reason instanceof Error ? reason.message : "Insufficient account balance.", 400);
    }
  } else if (paymentMethod !== "WALLET") {
    return jsonError("Choose account balance or crypto wallet payment.");
  }

  const now = new Date();
  await prisma.$executeRaw`
    INSERT INTO "CallSchedule"
      ("id", "userId", "productId", "name", "email", "phone", "preferredDate", "preferredTime", "timezone", "channel", "notes", "status", "createdAt", "updatedAt")
    VALUES
      (${id}, ${session?.id ?? null}, ${productId}, ${name}, ${email}, ${phone}, ${preferredDate}, ${preferredTime}, ${timezone}, ${channel}, ${notes}, 'REQUESTED', ${now}, ${now})
  `;

  const settings = await getSettings();
  const mailTasks: Promise<unknown>[] = [];

  if (settings.contact.email) {
    mailTasks.push(
      sendMail({
        to: settings.contact.email,
        subject: `Private call request${productTitle ? ` — ${productTitle}` : ""}`,
        text: [
          `Collector: ${name} <${email}>`,
          `Phone: ${phone}`,
          productTitle ? `Artwork: ${productTitle}` : null,
          `Preferred slot: ${preferredDate} at ${preferredTime} (${timezone})`,
          `Channel: ${channel}`,
          notes ? `\nNotes:\n${notes}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      }).catch(() => undefined)
    );
  }

  mailTasks.push(
    sendMail({
      to: email,
      subject: `Call request received${productTitle ? ` — ${productTitle}` : ""}`,
      text: [
        `Hello ${name},`,
        "",
        `Thank you for requesting a private studio consultation${productTitle ? ` regarding "${productTitle}"` : ""}.`,
        `Requested slot: ${preferredDate} at ${preferredTime} (${timezone}) via ${channel}.`,
        "",
        "Our studio will review your request and send a confirmation email with your meeting details shortly.",
      ].join("\n"),
    }).catch(() => undefined)
  );

  await Promise.all(mailTasks);

  return NextResponse.json({
    ok: true,
    id,
    message: "Your private call request has been received. The studio will confirm your slot shortly.",
  });
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  const session = await getSession();
  if (!session) return jsonError("Sign in required.", 401);

  const body = await request.json().catch(() => ({}));
  const id = cleanText(String(body?.id || ""), 80);
  const action = cleanText(String(body?.action || ""), 20).toLowerCase();

  if (!id || action !== "cancel") {
    return jsonError("Invalid request.");
  }

  const existing = await prisma.$queryRaw<{ id: string; status: string }[]>`
    SELECT "id", "status" FROM "CallSchedule"
    WHERE "id" = ${id} AND "userId" = ${session.id}
    LIMIT 1
  `;

  if (existing.length === 0) {
    return jsonError("Call schedule not found.", 404);
  }
  if (existing[0].status === "COMPLETED" || existing[0].status === "CANCELLED") {
    return jsonError("This call can no longer be cancelled.");
  }

  await prisma.$executeRaw`
    UPDATE "CallSchedule"
    SET "status" = 'CANCELLED', "updatedAt" = ${new Date()}
    WHERE "id" = ${id} AND "userId" = ${session.id}
  `;

  return NextResponse.json({ ok: true });
}
