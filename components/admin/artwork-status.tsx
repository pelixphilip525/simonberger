import { Icon } from "@/components/icons";

const SANS = "font-[family-name:var(--font-gallery-sans),Arial,sans-serif]";

type StatusStyle = {
  label: string;
  bg: string;
  text: string;
  icon: "circleCheck" | "clock" | "minusCircle";
};

function availabilityStyle(availability: string): StatusStyle {
  switch (availability) {
    case "AVAILABLE":
      return {
        label: "Available",
        bg: "bg-[#DFEDE3]",
        text: "text-[#103F38]",
        icon: "circleCheck",
      };
    case "ON_REQUEST":
      return {
        label: "On request",
        bg: "bg-[#EFE7D9]",
        text: "text-[#685333]",
        icon: "clock",
      };
    case "RESERVED":
      return {
        label: "Reserved",
        bg: "bg-[#EFE7D9]",
        text: "text-[#685333]",
        icon: "clock",
      };
    case "SOLD":
      return {
        label: "Sold",
        bg: "bg-[#F1E5E1]",
        text: "text-[#965247]",
        icon: "minusCircle",
      };
    default:
      return {
        label: "Unavailable",
        bg: "bg-[#F1E5E1]",
        text: "text-[#965247]",
        icon: "minusCircle",
      };
  }
}

export function ArtworkStatus({
  availability,
  published,
}: {
  availability: string;
  published: boolean;
}) {
  const style = availabilityStyle(availability);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex min-h-[28px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 ${SANS} text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.03em] ${style.bg} ${style.text}`}
      >
        <Icon name={style.icon} className="h-[15px] w-[15px] shrink-0" />
        <span>{style.label}</span>
      </span>

      {!published && (
        <span
          className={`inline-flex min-h-[28px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#ECEAE6] px-3 py-1 ${SANS} text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.03em] text-[#62645F]`}
        >
          <Icon name="eyeOff" className="h-[14px] w-[14px] shrink-0" />
          <span>Unpublished</span>
        </span>
      )}
    </div>
  );
}
