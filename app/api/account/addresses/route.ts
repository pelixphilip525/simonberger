import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Sign in to view saved addresses.", 401);

  const addresses = await prisma.address.findMany({
    where: { userId: session.id },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({ addresses });
}
