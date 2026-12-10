import { Icon } from "@/components/icons";
import { ORDER_STEPS, cn, statusLabel } from "@/lib/utils";

export function StatusTracker({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return (
      <div
        role="status"
        className="flex items-center gap-4 rounded-[12px] border border-[#DEDAD4] bg-[#FAF7F3] px-5 py-4 text-sm text-[#454945]"
      >
        <Icon name="alertCircle" className="h-5 w-5 shrink-0 text-[#A33D36]" />
        <p className="leading-relaxed">
          <span className="font-medium text-[#A33D36]">Order cancelled.</span>{" "}
          This acquisition request has been cancelled and is no longer active.
        </p>
      </div>
    );
  }

  const normalized =
    status === "SUBMITTED" || status === "IN_REVIEW" || status === "QUOTED" ? "RECEIVED" : status;
  const currentIndex = ORDER_STEPS.findIndex(([key]) => key === normalized);

  return (
    <ol
      aria-label="Order progress"
      className="grid w-full grid-cols-1 items-stretch gap-2.5 lg:grid-cols-7 lg:gap-2.5 xl:gap-3"
    >
      {ORDER_STEPS.map(([key, label], step) => {
        const isActive = currentIndex === step;
        const isCompleted = currentIndex > step;
        const stateText = isActive ? "Current stage" : isCompleted ? "Completed" : "Upcoming";

        return (
          <li
            key={key}
            aria-current={isActive ? "step" : undefined}
            className={cn(
              "flex flex-col items-start justify-center rounded-[10px] border transition-opacity duration-200 lg:min-h-[108px] lg:rounded-[12px]",
              "px-4 py-3.5 lg:px-3.5 lg:py-4 xl:px-4",
              isActive && "border-[#103F38] bg-[#103F38] text-white",
              isCompleted && "border-[#C8D2C5] bg-[#E9EDE6] text-[#103F38]",
              !isActive && !isCompleted && "border-[#DEDAD4] bg-[#F0EDE7] text-[#454945]",
            )}
          >
            <div className="mb-1.5 flex w-full items-center justify-between gap-2 lg:mb-2">
              <span
                className={cn(
                  "font-[family-name:var(--font-gallery-sans),Arial,sans-serif] text-[12px] font-medium leading-[1.4]",
                  isActive && "text-white",
                  isCompleted && "text-[#103F38]",
                  !isActive && !isCompleted && "text-[#62645F]",
                )}
              >
                0{step + 1}
              </span>
              {isCompleted && <Icon name="check" className="h-3.5 w-3.5 shrink-0 text-[#103F38]" />}
            </div>
            <p
              className={cn(
                "text-left font-[family-name:var(--font-gallery-serif),Georgia,serif] text-[16px] font-medium leading-[1.3] xl:text-[17px]",
                isActive && "text-white",
                isCompleted && "text-[#103F38]",
                !isActive && !isCompleted && "text-[#454945]",
              )}
            >
              {label}
            </p>
            <span className="sr-only"> ({stateText})</span>
          </li>
        );
      })}
    </ol>
  );
}

export function StatusPill({ status }: { status: string }) {
  return (
    <span className="border border-line bg-white px-2 py-1 text-[11px] uppercase tracking-[0.14em] text-stone">
      {statusLabel(status)}
    </span>
  );
}
