import { NextResponse } from "next/server";
import { clearSession, getSession } from "@/lib/auth";
import { jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  await getSession();
  await clearSession();
  return NextResponse.json({ ok: true });
}
