import { ORDER_STEPS, statusLabel } from "@/lib/utils";

export function StatusTracker({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return <p className="border border-line bg-white px-4 py-3 text-sm">This order is cancelled.</p>;
  }
  const current = status === "SUBMITTED" || status === "IN_REVIEW" || status === "QUOTED" ? "RECEIVED" : status;
  const index = ORDER_STEPS.findIndex(([key]) => key === current);
  return (
    <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {ORDER_STEPS.map(([key, label], step) => {
        const done = index >= step && index !== -1;
        return (
          <li key={key} className={`border px-3 py-3 ${done ? "border-teal bg-white" : "border-line bg-sand/50"}`}>
            <p className="text-[10px] uppercase tracking-[0.16em] text-stone">0{step + 1}</p>
            <p className={`mt-1 text-sm ${done ? "text-ink" : "text-stone"}`}>{label}</p>
          </li>
        );
      })}
    </ol>
  );
}

export function StatusPill({ status }: { status: string }) {
  return <span className="border border-line bg-white px-2 py-1 text-[11px] uppercase tracking-[0.14em] text-stone">{statusLabel(status)}</span>;
}
