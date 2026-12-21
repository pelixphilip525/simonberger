import { streamFile } from "@/lib/files";
import { jsonError } from "@/lib/utils";

export async function GET(request: Request, context: { params: Promise<{ bucket: string; path: string[] }> }) {
  const { bucket, path: parts } = await context.params;
  if (bucket !== "archive" && bucket !== "upload") return jsonError("Not found.", 404);
  if (bucket === "upload" && parts.some((part) => part === "private")) return jsonError("Not found.", 404);
  const response = await streamFile(
    bucket as "archive" | "upload",
    parts,
    bucket === "archive" ? "public, max-age=31536000, immutable" : "public, max-age=3600",
    request.headers.get("range"),
  );
  return response || jsonError("Not found.", 404);
}
