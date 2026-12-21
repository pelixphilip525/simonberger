import { createReadStream } from "fs";
import { access, open, readFile, stat } from "fs/promises";
import path from "path";
import { Readable } from "stream";
import { MEDIA_ASSET_VERSION, mediaSizes, mediaSrcSet, mediaUrl } from "@/lib/media-url";

export { MEDIA_ASSET_VERSION, mediaSizes, mediaSrcSet, mediaUrl };

const ROOTS = {
  archive: path.join(process.cwd(), "images"),
  upload: path.join(process.cwd(), "storage", "uploads"),
  private: path.join(process.cwd(), "storage", "private"),
} as const;

export type Bucket = keyof typeof ROOTS;

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const RASTER_EXTS = new Set([".jpg", ".jpeg", ".png"]);

/** Prefer a prepared .webp sibling; if a .webp path is missing, fall back to JPEG/PNG. */
export async function resolveOptimizedImagePath(file: string) {
  const ext = path.extname(file).toLowerCase();
  if (RASTER_EXTS.has(ext)) {
    const webp = `${file.slice(0, -ext.length)}.webp`;
    try {
      await access(webp);
      return webp;
    } catch {
      return file;
    }
  }
  if (ext === ".webp") {
    try {
      await access(file);
      return file;
    } catch {
      for (const fallbackExt of [".jpg", ".jpeg", ".png"] as const) {
        const fallback = `${file.slice(0, -ext.length)}${fallbackExt}`;
        try {
          await access(fallback);
          return fallback;
        } catch {
          /* try next */
        }
      }
      return file;
    }
  }
  return file;
}

/**
 * When both raster and WebP variants exist for the same stem, keep WebP only.
 * Useful for directory listings that would otherwise double every image.
 */
export function preferWebpFilenames(files: string[]) {
  const chosen = new Map<string, string>();
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!RASTER_EXTS.has(ext) && ext !== ".webp") continue;
    const stem = file.slice(0, -ext.length).toLowerCase();
    const prev = chosen.get(stem);
    if (!prev) {
      chosen.set(stem, file);
      continue;
    }
    if (ext === ".webp" && path.extname(prev).toLowerCase() !== ".webp") {
      chosen.set(stem, file);
    }
  }
  return [...chosen.values()];
}

/** Keep buffered media responses under this so Content-Length is reliable for <video>. */
const MEDIA_BUFFER_MAX = 12 * 1024 * 1024;

export function safeFile(bucket: Bucket, parts: string[]) {
  const root = ROOTS[bucket];
  const target = path.resolve(root, ...parts);
  const relative = path.relative(root, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return target;
}

async function readSlice(file: string, start: number, end: number) {
  const length = end - start + 1;
  const handle = await open(file, "r");
  try {
    const buffer = Buffer.alloc(length);
    const { bytesRead } = await handle.read(buffer, 0, length, start);
    return bytesRead === length ? buffer : buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

function mediaHeaders(type: string, cache: string, extra: Record<string, string> = {}) {
  return {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": cache,
    "X-Content-Type-Options": "nosniff",
    ...extra,
  };
}

function variantPath(file: string, width?: number) {
  if (!width || ![480, 960, 1440].includes(width)) return file;
  const ext = path.extname(file);
  if (!ext) return file;
  return `${file.slice(0, -ext.length)}-w${width}${ext}`;
}

export async function streamFile(
  bucket: Bucket,
  parts: string[],
  cache: string,
  rangeHeader?: string | null,
  width?: number,
) {
  const requested = safeFile(bucket, parts);
  if (!requested) return null;
  try {
    const optimized = await resolveOptimizedImagePath(requested);
    let file = optimized;
    const variant = variantPath(optimized, width);
    if (variant !== optimized) {
      try {
        await access(variant);
        file = variant;
      } catch {
        file = optimized;
      }
    }
    const info = await stat(file);
    if (!info.isFile()) return null;
    const type = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    const size = info.size;
    const isMedia = type.startsWith("video/") || type.startsWith("audio/");

    // Browsers (especially mobile) need Content-Length on video responses.
    // Next drops Content-Length for Node ReadableStream bodies, so buffer media when practical.
    if (isMedia && rangeHeader?.startsWith("bytes=")) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Number(match[2]) : Math.min(start + 1024 * 1024 - 1, size - 1);
        if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < size) {
          const chunkEnd = Math.min(end, size - 1);
          const length = chunkEnd - start + 1;
          if (length <= MEDIA_BUFFER_MAX) {
            const body = await readSlice(file, start, chunkEnd);
            return new Response(body, {
              status: 206,
              headers: mediaHeaders(type, cache, {
                "Content-Length": String(body.byteLength),
                "Content-Range": `bytes ${start}-${start + body.byteLength - 1}/${size}`,
              }),
            });
          }
          const stream = createReadStream(file, { start, end: chunkEnd });
          return new Response(Readable.toWeb(stream) as ReadableStream, {
            status: 206,
            headers: mediaHeaders(type, cache, {
              "Content-Length": String(length),
              "Content-Range": `bytes ${start}-${chunkEnd}/${size}`,
            }),
          });
        }
      }
    }

    if (isMedia && size <= MEDIA_BUFFER_MAX) {
      const body = await readFile(file);
      return new Response(body, {
        headers: mediaHeaders(type, cache, {
          "Content-Length": String(body.byteLength),
        }),
      });
    }

    const stream = createReadStream(file);
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      headers: {
        "Content-Type": type,
        "Content-Length": String(size),
        "Accept-Ranges": isMedia ? "bytes" : "none",
        "Cache-Control": cache,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return null;
  }
}

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf", "text/plain", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);

export function sniffFile(buffer: Buffer, filename: string): { mime: string; ext: string } | null {
  const lower = filename.toLowerCase();
  let mime: string | null = null;
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) mime = "image/jpeg";
  else if (buffer.length >= 8 && buffer.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") mime = "image/png";
  else if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP") mime = "image/webp";
  else if (buffer.length >= 6 && buffer.subarray(0, 6).toString() === "GIF87a") mime = "image/gif";
  else if (buffer.length >= 6 && buffer.subarray(0, 6).toString() === "GIF89a") mime = "image/gif";
  else if (buffer.length >= 5 && buffer.subarray(0, 5).toString() === "%PDF-") mime = "application/pdf";
  else if (buffer.length >= 4 && buffer.subarray(0, 4).toString("hex") === "d0cf11e0" && lower.endsWith(".doc")) mime = "application/msword";
  else if (buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && lower.endsWith(".docx")) {
    mime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  } else if (lower.endsWith(".txt") && !buffer.includes(0)) {
    mime = "text/plain";
  }
  if (!mime || !ALLOWED.has(mime)) return null;
  const ext = mime === "image/jpeg" ? ".jpg" : mime === "image/png" ? ".png" : mime === "image/webp" ? ".webp" : mime === "image/gif" ? ".gif" : mime === "application/pdf" ? ".pdf" : mime === "text/plain" ? ".txt" : mime === "application/msword" ? ".doc" : ".docx";
  return { mime, ext };
}

export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
