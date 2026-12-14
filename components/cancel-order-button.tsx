"use client";

import { useUi } from "@/components/providers";

export function CancelOrderButton({
  reference,
  className,
  children = "Cancel order",
}: {
  reference: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const ui = useUi();
  return (
    <button
      type="button"
      className={className}
      onClick={() => ui.open({ name: "cancel-order", reference })}
    >
      {children}
    </button>
  );
}
