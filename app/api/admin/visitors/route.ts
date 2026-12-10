import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { clearVisitorLocationHistory, deleteVisitorLocation } from "@/lib/user-locations";
import { jsonError } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return jsonError("Unauthorized.", 401);

  const url = new URL(request.url);
  const all = url.searchParams.get("all") === "1";
  const id = url.searchParams.get("id")?.trim();

  if (all) {
    await clearVisitorLocationHistory();
    return NextResponse.json({ ok: true, cleared: true });
  }

  if (!id) return jsonError("Missing record id.", 400);

  await deleteVisitorLocation(id);
  return NextResponse.json({ ok: true, id });
}
