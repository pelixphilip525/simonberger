import { cn } from "@/lib/utils";
import { mediaSizes, mediaSrcSet, mediaUrl } from "@/lib/media-url";

export function Logo({
  name,
  studio,
  compact = false,
  variant = "ink",
  className,
}: {
  name: string;
  studio: string;
  monogram?: string;
  variant?: "ink" | "light";
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center overflow-hidden",
        className ?? (compact ? "h-11 max-w-[160px]" : "h-[52px] max-w-[200px]"),
      )}
    >
      <img
        src={mediaUrl("archive/logo/logo.png")}
        srcSet={mediaSrcSet(mediaUrl("archive/logo/logo.png"))}
        sizes={mediaSizes("logo")}
        alt={compact ? "" : `${name} ${studio}`}
        className={cn("h-full w-auto max-w-full object-contain object-left", variant === "light" && "brightness-0 invert")}
        width={400}
        height={200}
        decoding="async"
      />
    </span>
  );
}
