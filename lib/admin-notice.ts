import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { invalidateCatalogCaches, invalidateSettingsCaches } from "@/lib/cache";
import { OfflineError, isDbConnectionError, toOfflineError } from "@/lib/db-errors";

export const ADMIN_NOTICE_COOKIE = "sb_admin_notice";

function isNextRedirect(error: unknown) {
  return (
    !!error &&
    typeof error === "object" &&
    "digest" in error &&
    String((error as { digest?: string }).digest || "").startsWith("NEXT_REDIRECT")
  );
}

async function adminFallbackPath() {
  const referer = (await headers()).get("referer");
  if (!referer) return "/admin";
  try {
    const url = new URL(referer);
    if (url.pathname.startsWith("/admin")) return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    /* ignore */
  }
  return "/admin";
}

/**
 * Soft-complete an admin mutation: refresh data and show a toast via cookie,
 * without a hard redirect that remounts the whole desk.
 *
 * Pass `redirectTo` only when the browser must navigate to a different URL
 * (e.g. create work → edit page, archive → list).
 */
export async function finishAdminMutation(options: {
  notice: string;
  paths?: string[];
  /** Layout-scoped refresh only when nav badges must update. Prefer page paths. */
  layout?: boolean;
  redirectTo?: string;
}) {
  const paths = options.paths || [];
  for (const path of paths) {
    revalidatePath(path);
  }
  if (paths.some((path) => path === "/" || path.startsWith("/works") || path.startsWith("/collections"))) {
    invalidateCatalogCaches();
  }
  if (paths.includes("/") || paths.some((path) => path.startsWith("/admin/content"))) {
    invalidateSettingsCaches();
  }
  if (options.layout) {
    revalidatePath("/admin", "layout");
  }

  if (options.redirectTo) {
    const url = options.redirectTo;
    const hashIndex = url.indexOf("#");
    const base = hashIndex >= 0 ? url.slice(0, hashIndex) : url;
    const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
    const joiner = base.includes("?") ? "&" : "?";
    redirect(`${base}${joiner}notice=${encodeURIComponent(options.notice)}${hash}`);
  }

  const jar = await cookies();
  jar.set(ADMIN_NOTICE_COOKIE, options.notice, {
    path: "/",
    maxAge: 20,
    sameSite: "lax",
    httpOnly: false,
  });
}

/** Run an admin mutation and map DB/network failures to a soft offline notice. */
export async function runAdminMutation<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (isNextRedirect(error)) throw error;
    if (isDbConnectionError(error)) {
      await offlineRedirect(await adminFallbackPath());
    }
    throw error;
  }
}

export async function offlineRedirect(path?: string): Promise<never> {
  const target = path || (await adminFallbackPath());
  const jar = await cookies();
  jar.set(ADMIN_NOTICE_COOKIE, "offline", {
    path: "/",
    maxAge: 20,
    sameSite: "lax",
    httpOnly: false,
  });
  // Prefer cookie toast on soft refresh; fall back to query for navigations.
  if (target.includes("error=")) redirect(target);
  const joiner = target.includes("?") ? "&" : "?";
  redirect(`${target}${joiner}error=offline`);
}

export function assertNotOffline(error: unknown): never {
  if (isDbConnectionError(error)) {
    throw toOfflineError(error) ?? new OfflineError();
  }
  throw error;
}
