import { NextResponse } from "next/server";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";
import { accessibleCommission, newUploadName, toDraft } from "@/lib/commissions";
import { MAX_UPLOAD_BYTES, sniffFile } from "@/lib/files";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, jsonError, sameOrigin } from "@/lib/utils";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return jsonError("The request was rejected.", 403);
  if (!rateLimit(`upload:${clientIp(request.headers)}`, 30, 10 * 60 * 1000).ok) return jsonError("Too many uploads.", 429);
  const { id } = await context.params;
  const access = await accessibleCommission(id);
  if (!access) return jsonError("Not found.", 404);
  if (access.row.status !== "DRAFT" && access.row.status !== "SUBMITTED") return jsonError("Files can no longer be added.");
  if (access.row.uploads.length >= 12) return jsonError("You can attach up to 12 files.");
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("Choose a file.");
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return jsonError("Each file must be under 20 MB.");
  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffFile(buffer, file.name);
  if (!sniffed) return jsonError("Use a JPG, PNG, WEBP, GIF, PDF, TXT, DOC, or DOCX file.");
  const stored = `${newUploadName()}${sniffed.ext}`;
  const dir = path.join(process.cwd(), "storage", "private", id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, stored), buffer);
  await prisma.commissionUpload.create({
    data: {
      commissionId: id,
      storageKey: stored,
      originalName: file.name.replace(/[^\w.\- ()]+/g, "").slice(0, 120) || "reference",
      mime: sniffed.mime,
      size: buffer.length,
    },
  });
  const fresh = await prisma.commission.findUnique({ where: { id }, include: { uploads: { orderBy: { createdAt: "asc" } } } });
  return NextResponse.json({ commission: toDraft(fresh!) });
}
