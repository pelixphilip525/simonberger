"use server";

import { randomBytes } from "crypto";
import { mkdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireUser } from "@/lib/auth";
import { cleanText } from "@/lib/utils";

export async function saveAddress(formData: FormData) {
  const session = await requireUser();
  await prisma.address.create({
    data: {
      userId: session.id,
      fullName: cleanText(String(formData.get("fullName") || ""), 80),
      phone: cleanText(String(formData.get("phone") || ""), 40) || null,
      line1: cleanText(String(formData.get("line1") || ""), 160),
      line2: cleanText(String(formData.get("line2") || ""), 160) || null,
      city: cleanText(String(formData.get("city") || ""), 80),
      region: cleanText(String(formData.get("region") || ""), 80) || null,
      postal: cleanText(String(formData.get("postal") || ""), 24) || null,
      country: cleanText(String(formData.get("country") || ""), 8).toUpperCase(),
    },
  });
  revalidatePath("/account/addresses");
}

export async function deleteAddress(formData: FormData) {
  const session = await requireUser();
  await prisma.address.deleteMany({ where: { id: String(formData.get("id")), userId: session.id } });
  revalidatePath("/account/addresses");
}

export async function updateProfile(formData: FormData): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  const hasName = formData.has("name");
  const hasPhone = formData.has("phone");
  const hasBirthday = formData.has("birthMonth") || formData.has("birthDay");
  const name = cleanText(String(formData.get("name") || ""), 80);
  const phone = cleanText(String(formData.get("phone") || ""), 40);
  const password = String(formData.get("password") || "");
  const data: {
    name?: string;
    phone?: string | null;
    passwordHash?: string;
    birthMonth?: number | null;
    birthDay?: number | null;
  } = {};

  if (hasName) {
    if (name.length < 2) return { ok: false, error: "Please enter a name of at least 2 characters." };
    data.name = name;
  }
  if (hasPhone) {
    data.phone = phone || null;
  }
  if (hasBirthday) {
    const monthRaw = String(formData.get("birthMonth") || "").trim();
    const dayRaw = String(formData.get("birthDay") || "").trim();
    if (!monthRaw && !dayRaw) {
      data.birthMonth = null;
      data.birthDay = null;
    } else {
      const month = Number(monthRaw);
      const day = Number(dayRaw);
      if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
        return { ok: false, error: "Enter a valid birthday month (1–12) and day (1–31), or clear both." };
      }
      // Prevent gaming: only allow setting birthday once unless clearing.
      const current = await prisma.user.findUnique({
        where: { id: session.id },
        select: { birthMonth: true, birthDay: true },
      });
      if (current?.birthMonth && current?.birthDay && (current.birthMonth !== month || current.birthDay !== day)) {
        return { ok: false, error: "Birthday can only be set once. Contact the studio to correct it." };
      }
      data.birthMonth = month;
      data.birthDay = day;
    }
  }
  if (password) {
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return { ok: false, error: "Use a password of at least 10 characters, with a letter and a number." };
    }
    data.passwordHash = await hashPassword(password);
    await prisma.session.updateMany({
      where: { userId: session.id, NOT: { id: session.sessionId } },
      data: { revokedAt: new Date() },
    });
  }

  if (Object.keys(data).length > 0) {
    await prisma.user.update({ where: { id: session.id }, data });
  }
  revalidatePath("/account");
  revalidatePath("/account/profile");
  return { ok: true };
}

const AVATAR_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

async function deleteAvatarFile(avatarUrl: string | null) {
  if (!avatarUrl || !avatarUrl.startsWith("/uploads/avatars/")) return;
  const filename = path.basename(avatarUrl);
  const fullPath = path.join(process.cwd(), "public", "uploads", "avatars", filename);
  await unlink(fullPath).catch(() => {});
}

export async function uploadAvatar(formData: FormData): Promise<{ ok: boolean; avatarUrl?: string; error?: string }> {
  const session = await requireUser();
  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Please choose an image file." };
  }
  const ext = AVATAR_MIME_EXT[file.type];
  if (!ext) {
    return { ok: false, error: "Please upload a JPEG, PNG, or WebP image." };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return { ok: false, error: "Image must be 4 MB or smaller." };
  }

  const dir = path.join(process.cwd(), "public", "uploads", "avatars");
  await mkdir(dir, { recursive: true });
  const filename = `${session.id}-${randomBytes(6).toString("hex")}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, filename), buffer);

  const nextUrl = `/uploads/avatars/${filename}`;
  await deleteAvatarFile(session.avatarUrl);
  await prisma.user.update({ where: { id: session.id }, data: { avatarUrl: nextUrl } });

  revalidatePath("/account", "layout");
  revalidatePath("/account/profile");
  return { ok: true, avatarUrl: nextUrl };
}

export async function removeAvatar(): Promise<{ ok: boolean; error?: string }> {
  const session = await requireUser();
  await deleteAvatarFile(session.avatarUrl);
  await prisma.user.update({ where: { id: session.id }, data: { avatarUrl: null } });

  revalidatePath("/account", "layout");
  revalidatePath("/account/profile");
  return { ok: true };
}
