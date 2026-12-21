"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: string;
  /** Shown as a highlighted count when greater than zero. */
  badge?: number;
};

export type AdminNavGroup = {
  label: string;
  items: AdminNavItem[];
};

export function AdminNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();

  // Links are not prefetched: every prefetch renders the desk layout, which runs
  // the badge counts, and prefetching all of them at once exhausts the small DB pool.
  return (
    <nav
      aria-label="Studio desk"
      className="flex gap-6 overflow-x-auto pb-1 lg:flex-col lg:gap-7 lg:overflow-visible lg:pb-0"
    >
      {groups.map((group, index) => (
        <div
          key={group.label}
          className={cn(
            "flex shrink-0 gap-1 lg:flex-col lg:gap-0.5",
            index > 0 && "lg:border-t lg:border-white/10 lg:pt-5",
          )}
        >
          <p className="hidden px-3 pb-2 text-[10px] font-medium uppercase tracking-[0.18em] text-mist/55 lg:block">
            {group.label}
          </p>
          {group.items.map((item) => {
            const active =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onMouseEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap rounded-sm px-3 py-2 text-sm transition",
                  active
                    ? "bg-white/12 font-medium text-white"
                    : "text-ivory/70 hover:bg-white/[0.06] hover:text-white",
                )}
              >
                <Icon name={item.icon} className="h-4 w-4 shrink-0 opacity-90" />
                <span className="flex-1">{item.label}</span>
                {!!item.badge && (
                  <span className="min-w-[1.25rem] rounded-sm bg-[#E9EDE6] px-1.5 text-center text-[11px] font-semibold tabular-nums text-[#103F38]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
