import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isDbConnectionError, OFFLINE_MESSAGE } from "@/lib/db-errors";

export const dynamic = "force-dynamic";

/** Private session probe for client chrome. Never cached. */
export async function GET() {
  try {
    const session = await getSession();
    const user = session
      ? {
          id: session.id,
          email: session.email,
          name: session.name,
          role: session.role,
          phone: session.phone,
          avatarUrl: session.avatarUrl,
          emailVerified: session.emailVerified,
        }
      : null;
    return NextResponse.json(
      { user },
      { headers: { "Cache-Control": "private, no-store, max-age=0" } },
    );
  } catch (error) {
    if (isDbConnectionError(error)) {
      return NextResponse.json({ error: OFFLINE_MESSAGE, code: "OFFLINE" }, { status: 503 });
    }
    throw error;
  }
}
