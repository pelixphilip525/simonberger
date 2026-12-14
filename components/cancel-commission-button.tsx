"use client";

import { useUi } from "@/components/providers";

export function CancelCommissionButton({
  id,
  reference,
  className,
  children = "Cancel",
}: {
  id: string;
  reference: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const ui = useUi();
  return (
    <button
      type="button"
      className={className}
      onClick={() => ui.open({ name: "cancel-commission", id, reference })}
    >
      {children}
    </button>
  );
}
