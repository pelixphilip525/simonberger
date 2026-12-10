"use client";

import { useEffect } from "react";
import { OFFLINE_MESSAGE, isDbConnectionError } from "@/lib/db-errors";

export default function AdminDeskError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const offline =
    isDbConnectionError(error) ||
    error.name === "OfflineError" ||
    /offline|internet|database|connect/i.test(error.message || "");

  useEffect(() => {
    console.error("[admin desk]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-teal">Studio desk</p>
      <h1 className="mt-3 font-serif text-4xl tracking-[-0.02em] text-ink">
        {offline ? "Connection lost" : "Something went wrong"}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-stone">
        {offline
          ? OFFLINE_MESSAGE
          : "The page could not be loaded. Check your connection and try again."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-sm bg-teal px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-2"
        >
          Try again
        </button>
        <a
          href="/admin"
          className="rounded-sm border border-line bg-card px-4 py-2.5 text-sm text-ink transition hover:border-teal hover:text-teal"
        >
          Back to dashboard
        </a>
      </div>
    </div>
  );
}
