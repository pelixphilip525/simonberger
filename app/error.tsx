"use client";

import { useEffect } from "react";
import { OFFLINE_MESSAGE, isDbConnectionError } from "@/lib/db-errors";

export default function AppError({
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
    console.error("[app]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-teal">Simon Berger</p>
      <h1 className="mt-3 font-serif text-4xl tracking-[-0.02em] text-ink">
        {offline ? "Connection lost" : "Something went wrong"}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-stone">
        {offline
          ? OFFLINE_MESSAGE
          : "This page could not be loaded. Please try again in a moment."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-8 rounded-sm bg-teal px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-2"
      >
        Try again
      </button>
    </div>
  );
}
