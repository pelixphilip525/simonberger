import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { ensureGuestKey, getSession, readGuestKey } from "@/lib/auth";
import { cleanText, referenceCode } from "@/lib/utils";
import type { Commission, CommissionUpload } from "@prisma/client";

export type CommissionDraft = {
  id: string;
  reference: string;
  description: string;
  instructions: string;
  configuration: Record<string, string>;
  contact: Record<string, string>;
  uploads: Pick<CommissionUpload, "id" | "originalName" | "mime" | "size">[];
  payableCents: number | null;
  timelineNote: string | null;
  status: string;
  paymentStatus: string;
  updatedAt: string;
};

export function toDraft(row: Commission & { uploads: CommissionUpload[] }): CommissionDraft {
  return {
    id: row.id,
    reference: row.reference,
    description: row.description,
    instructions: row.instructions,
    configuration: (row.configuration as Record<string, string>) || {},
    contact: (row.contact as Record<string, string>) || {},
    uploads: row.uploads.map((file) => ({
      id: file.id,
      originalName: file.originalName,
      mime: file.mime,
      size: file.size,
    })),
    payableCents: row.payableCents,
    timelineNote: row.timelineNote,
    status: row.status,
    paymentStatus: row.paymentStatus,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function accessibleCommission(id: string) {
  const session = await getSession();
  const guest = await readGuestKey();
  const row = await prisma.commission.findUnique({ where: { id }, include: { uploads: { orderBy: { createdAt: "asc" } } } });
  if (!row) return null;
  const allowed = session?.role === "ADMIN" || (session && row.userId === session.id) || (guest && row.guestKey === guest);
  if (!allowed) return null;
  return { row, session };
}

export async function createDraft() {
  const session = await getSession();
  const guestKey = session ? null : await ensureGuestKey();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = referenceCode("CM");
    const exists = await prisma.commission.findUnique({ where: { reference } });
    if (exists) continue;
    return prisma.commission.create({
      data: {
        reference,
        userId: session?.id,
        guestKey,
        status: "DRAFT",
        paymentStatus: "NOT_DUE",
      },
      include: { uploads: true },
    });
  }
  throw new Error("Could not open a commission draft.");
}

export function sanitizeContact(value: unknown) {
  const source = (value || {}) as Record<string, unknown>;
  const contact: Record<string, string> = {};
  for (const key of ["name", "email", "phone", "country", "line1", "line2", "city", "region", "postal", "notes"]) {
    if (source[key]) contact[key] = cleanText(String(source[key]), key === "notes" ? 2000 : 180);
  }
  return contact;
}

export function newUploadName() {
  return randomBytes(16).toString("hex");
}
