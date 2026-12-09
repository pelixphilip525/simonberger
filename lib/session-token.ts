import { SignJWT, jwtVerify } from "jose";

export function authSecret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be set to a string of at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export async function signToken(payload: { sub: string; sid: string; role: string }) {
  return new SignJWT({ sid: payload.sid, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("14d")
    .sign(authSecret());
}

export async function jwtRole(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    return { role: String(payload.role || ""), sub: String(payload.sub || ""), sid: String(payload.sid || "") };
  } catch {
    return null;
  }
}
