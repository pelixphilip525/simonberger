"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

  // Links are not prefetched: every prefetch renders the desk layout, which runs
  // the badge counts, and prefetching all of them at once exhausts the small DB pool.
  return (
    <nav aria-label="Studio desk" className="flex gap-6 overflow-x-auto pb-1 lg:flex-col lg:gap-6 lg:overflow-visible lg:pb-0">
      {groups.map((group) => (
        <div key={group.label} className="flex shrink-0 gap-1 lg:flex-col lg:gap-0.5">
          <p className="hidden px-3 pb-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-mist/70 lg:block">
            {group.label}
          </p>
          {group.items.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-sm transition",
                  active ? "bg-white/10 font-medium text-white" : "text-ivory/75 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {!!item.badge && (
                  <span className="rounded-sm bg-amber-300 px-1.5 text-[11px] font-semibold tabular-nums text-ink">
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
