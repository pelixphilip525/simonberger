import { streamFile } from "@/lib/files";
import { jsonError } from "@/lib/utils";

export async function GET(request: Request, context: { params: Promise<{ bucket: string; path: string[] }> }) {
  const { bucket, path: parts } = await context.params;
  if (bucket !== "archive" && bucket !== "upload") return jsonError("Not found.", 404);
  if (bucket === "upload" && parts.some((part) => part === "private")) return jsonError("Not found.", 404);
  const width = Number(new URL(request.url).searchParams.get("w") || 0);
  const response = await streamFile(
    bucket as "archive" | "upload",
    parts,
    bucket === "archive" ? "public, max-age=31536000, immutable" : "public, max-age=3600",
    request.headers.get("range"),
    Number.isFinite(width) ? width : undefined,
  );
  return response || jsonError("Not found.", 404);
}
