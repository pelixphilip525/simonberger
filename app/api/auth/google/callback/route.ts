import { randomBytes } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, hashPassword, isSuspended, readGuestKey } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/checkout";
import { claimGuestCallsForUser } from "@/lib/calls";
import { audit } from "@/lib/audit";
import { cleanText, clientIp } from "@/lib/utils";

const STATE_COOKIE = "sb_oauth_state";

type GoogleUserInfo = {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");
  const base = url.origin;

  const jar = await cookies();
  const rawState = jar.get(STATE_COOKIE)?.value;
  jar.delete(STATE_COOKIE);

  if (errorParam || !code || !state || !rawState) {
    return NextResponse.redirect(new URL("/login?error=google_cancelled", base));
  }

  let saved: { state?: string; next?: string } = {};
  try {
    saved = JSON.parse(rawState);
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_failed", base));
  }

  if (!saved.state || saved.state !== state) {
    return NextResponse.redirect(new URL("/login?error=google_failed", base));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", base));
  }

  try {
    const redirectUri = `${base}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", base));
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL("/login?error=google_failed", base));
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_failed", base));
    }

    const profile = (await userRes.json()) as GoogleUserInfo;
    const email = cleanText(String(profile.email || ""), 160).toLowerCase();
    if (!email) {
      return NextResponse.redirect(new URL("/login?error=google_failed", base));
    }

    const displayName = cleanText(String(profile.name || email.split("@")[0] || "Collector"), 80);
    const picture = typeof profile.picture === "string" && profile.picture.startsWith("https://")
      ? profile.picture
      : null;

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const passwordHash = await hashPassword(randomBytes(32).toString("hex"));
      user = await prisma.user.create({
        data: {
          email,
          name: displayName,
          passwordHash,
          avatarUrl: picture,
          emailVerifiedAt: profile.email_verified ? new Date() : null,
          role: "CUSTOMER",
        },
      });
    } else {
      const updates: { emailVerifiedAt?: Date; avatarUrl?: string } = {};
      if (!user.emailVerifiedAt && profile.email_verified) {
        updates.emailVerifiedAt = new Date();
      }
      if (!user.avatarUrl && picture) {
        updates.avatarUrl = picture;
      }
      if (Object.keys(updates).length > 0) {
        user = await prisma.user.update({ where: { id: user.id }, data: updates });
      }
    }

    if (await isSuspended(user.id)) return NextResponse.redirect(new URL("/login?error=suspended", base));

    const guest = await readGuestKey();
    await createSession(user.id, user.role);
    if (guest) await mergeGuestCart(user.id, guest).catch(() => undefined);
    await claimGuestCallsForUser(user.id, email).catch(() => undefined);

    const ip = clientIp(request.headers);
    await audit({ actorId: user.id, action: "auth.google_login", entityType: "User", entityId: user.id, ip });

    const next = saved.next && saved.next.startsWith("/") && !saved.next.startsWith("//")
      ? saved.next
      : "/";
    return NextResponse.redirect(new URL(next, base));
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return NextResponse.redirect(new URL("/login?error=google_failed", base));
  }
}
