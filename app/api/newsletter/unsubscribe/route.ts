import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  const row = await prisma.newsletterSubscriber.findUnique({ where: { unsubToken: token } });
  if (row) await prisma.newsletterSubscriber.update({ where: { id: row.id }, data: { active: false } });
  return NextResponse.redirect(new URL("/?unsubscribed=1", request.url));
}
