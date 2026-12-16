"use client";

import { usePathname } from "next/navigation";
import { AccountPageSkeleton } from "@/components/account-page-skeleton";

export default function AccountLoading() {
  const pathname = usePathname() || "/account";
  return <AccountPageSkeleton pathname={pathname} />;
}
