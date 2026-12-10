/**
 * Detect Prisma / network failures that mean the database (or the Internet path to it)
 * is unreachable. Used to show a clear “connect to the Internet” message instead of
 * a generic 500 or a false logout.
 */

export const OFFLINE_MESSAGE =
  "Please connect to the Internet and try again. The studio desk cannot reach the database while you are offline.";

export class OfflineError extends Error {
  readonly code = "OFFLINE" as const;

  constructor(message = OFFLINE_MESSAGE) {
    super(message);
    this.name = "OfflineError";
  }
}

export function isDbConnectionError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  if (error instanceof OfflineError) return true;

  const err = error as {
    name?: string;
    code?: string;
    message?: string;
    clientVersion?: string;
    errorCode?: string;
  };

  if (err.name === "OfflineError" || err.code === "OFFLINE") return true;

  // Prisma connection / pool failures
  const prismaCodes = new Set([
    "P1000",
    "P1001",
    "P1002",
    "P1008",
    "P1017",
    "P1034",
    "P2024",
  ]);
  if (err.code && prismaCodes.has(err.code)) return true;

  if (err.name === "PrismaClientInitializationError") return true;
  if (err.name === "PrismaClientRustPanicError") return true;

  const message = String(err.message || "").toLowerCase();
  if (!message) return false;

  return (
    message.includes("can't reach database") ||
    message.includes("cannot reach database") ||
    message.includes("database server") ||
    message.includes("connection refused") ||
    message.includes("connection timed out") ||
    message.includes("econnrefused") ||
    message.includes("econnreset") ||
    message.includes("etimedout") ||
    message.includes("enotfound") ||
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("server has closed the connection") ||
    message.includes("timed out fetching a new connection") ||
    message.includes("connection pool")
  );
}

export function toOfflineError(error: unknown): OfflineError | null {
  if (!isDbConnectionError(error)) return null;
  if (error instanceof OfflineError) return error;
  return new OfflineError();
}

/** Re-throw connection failures as OfflineError; leave other errors unchanged. */
export function rethrowUnlessOffline(error: unknown): never {
  const offline = toOfflineError(error);
  if (offline) throw offline;
  throw error;
}
