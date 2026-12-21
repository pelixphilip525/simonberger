"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

function isInternalNav(anchor: HTMLAnchorElement) {
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  try {
    const url = new URL(anchor.href, window.location.href);
    return url.origin === window.location.origin && url.pathname + url.search !== window.location.pathname + window.location.search;
  } catch {
    return false;
  }
}

/** Immediate top-of-page feedback while a client navigation is in flight. */
export function RouteProgress() {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setPending(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement) || !isInternalNav(anchor)) return;
      setPending(true);
    };
    const onPopState = () => setPending(true);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  return (
    <div className={pending ? "route-progress is-active" : "route-progress"} aria-hidden={!pending}>
      <span className="route-progress__bar" />
    </div>
  );
}
