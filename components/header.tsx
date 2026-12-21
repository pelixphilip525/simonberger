"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/logo";
import { Icon } from "@/components/icons";
import { HeaderSearch } from "@/components/header-search";
import { useUi } from "@/components/providers";
import { useResponsive } from "@/components/responsive-provider";
import { cn } from "@/lib/utils";
import type { BrandSettings } from "@/lib/settings";

const links = [
  ["/", "Home"],
  ["/works", "Works"],
  ["/collections", "Collections"],
  ["/commissions", "Commissions"],
  ["/process", "Process"],
  ["/about", "About"],
  ["/contact", "Contact"],
] as const;

/** Desktop nav from this width; hamburger only below. */
const DESKTOP_MIN = 769;

/** Below this width, the right-hand header icons are removed. Their links stay in the menu drawer. */
const ICON_MIN_WIDTH = 375;

/**
 * Below this width the signed-in header row is too wide for the logo, so the bag icon is hidden
 * (it stays in the menu drawer) and the button label shortens to "Commission".
 */
const COMPACT_HEADER_MAX = 500;

export function Header({ brand }: { brand: BrandSettings }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, sessionReady, cartCount, wishes, open } = useUi();
  const wishCount = wishes.length;
  const { width: w } = useResponsive();
  const [menu, setMenu] = useState(false);
  const [solid, setSolid] = useState(false);
  const [mounted, setMounted] = useState(false);
  const home = pathname === "/";
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById("studio-hero");
      const headerHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 72;
      if (home && hero) {
        setSolid(hero.getBoundingClientRect().bottom <= headerHeight + 1);
        return;
      }
      setSolid(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [home]);

  useEffect(() => {
    if (!menu) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      openRef.current?.focus();
    };
  }, [menu]);

  useEffect(() => {
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    if (w >= DESKTOP_MIN) setMenu(false);
  }, [w]);

  const desktop = w >= DESKTOP_MIN;
  /*
    Right-hand icon visibility (after shared 300ms responsive delay).
    Search and Account are shown to everyone; Wishlist and Bag need a signed-in user.
    - ≥960: Search (from 880), Account, Wishlist, Bag
    - 880–959: Search, Account, Bag
    - 769–879: Account, Bag
    - 500–768: Search, Account, Wishlist, Bag + hamburger
    - 375–499: Search, Account + hamburger (bag is in the menu drawer)
    - <375: no icons, hamburger only (links are in the menu drawer)
  */
  const iconsVisible = w >= ICON_MIN_WIDTH;
  const compact = w < COMPACT_HEADER_MAX;
  const showSearch = (w >= ICON_MIN_WIDTH && w < DESKTOP_MIN) || w >= 880;
  const showAccount = iconsVisible;
  const showWishlist = Boolean(sessionReady && user) && ((w >= 500 && w < DESKTOP_MIN) || w >= 960);
  const showBag = Boolean(sessionReady && user) && !compact;
  const showMenu = w < DESKTOP_MIN;

  const overlay = home && !solid && !menu;
  const accountHref = sessionReady && user ? (user.role === "ADMIN" ? "/admin" : "/account") : null;
  const hoverIcon = overlay ? "hover:text-white/80" : "hover:text-teal";

  const drawer =
    mounted &&
    menu &&
    createPortal(
      <div className="fixed inset-0 z-[100] flex flex-col bg-ivory" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="flex items-center justify-between gap-4 border-b border-line px-5" style={{ height: "var(--header-h)" }}>
          <Link href="/" aria-label={`${brand.name} ${brand.studio}`} onClick={() => setMenu(false)} className="min-w-0">
            <Logo name={brand.name} studio={brand.studio} className="header-logo" />
          </Link>
          <button ref={closeRef} type="button" className="header-icon grid" aria-label="Close menu" onClick={() => setMenu(false)}>
            <Glyph name="close" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-5 py-8" aria-label="Primary">
          <p id={titleId} className="sr-only">
            Menu
          </p>
          {links.map(([href, label]) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                prefetch={false}
                onPointerDown={() => router.prefetch(href)}
                onClick={() => setMenu(false)}
                className={cn(
                  "border-b border-line/70 py-4 font-serif text-[clamp(1.75rem,6vw,2.25rem)] leading-none",
                  active ? "text-ink" : "text-ink/80",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-line px-5 py-5">
          {accountHref ? (
            <Link href={accountHref} onClick={() => setMenu(false)} className="flex min-h-11 w-full items-center gap-3 border border-line px-4 py-3 text-sm">
              <Icon name="user" className="h-5 w-5" /> Account
            </Link>
          ) : (
            <button
              type="button"
              className="flex min-h-11 w-full items-center gap-3 border border-line px-4 py-3 text-left text-sm"
              onClick={() => {
                setMenu(false);
                open({ name: "login" });
              }}
            >
              <Icon name="user" className="h-5 w-5" /> Account
            </button>
          )}
          <Link href="/wishlist" onClick={() => setMenu(false)} className="flex min-h-11 w-full items-center gap-3 border border-line px-4 py-3 text-sm">
            <Icon name="heart" className="h-5 w-5" /> Wishlist
            {wishCount > 0 && <span className="ml-auto text-stone">{wishCount}</span>}
          </Link>
          {user && (
            <Link href="/cart" onClick={() => setMenu(false)} className="flex min-h-11 w-full items-center gap-3 border border-line px-4 py-3 text-sm">
              <Icon name="shoppingBag" className="h-5 w-5" /> Shopping bag
              {cartCount > 0 && <span className="ml-auto text-stone">{cartCount}</span>}
            </Link>
          )}
          <Link
            href="/commissions/new"
            onClick={() => setMenu(false)}
            className="flex min-h-12 w-full items-center justify-center bg-teal px-4 py-3 text-sm text-white hover:bg-teal-2"
          >
            Commission a Work
          </Link>
        </div>
      </div>,
      document.body,
    );

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 transition-[colors,background-color,border-color] duration-300",
          overlay ? "border-b-0 bg-transparent" : "border-b border-line bg-ivory/95 backdrop-blur-md",
        )}
      >
        <a href="#content" className="skip-link">
          Skip to content
        </a>

        <div className="header-shell">
          <Link href="/" aria-label={`${brand.name} ${brand.studio}`} className="relative z-10 min-w-0 shrink-0 justify-self-start">
            <Logo name={brand.name} studio={brand.studio} variant={overlay ? "light" : "ink"} className="header-logo" />
          </Link>

          <nav
            className={cn(
              "min-w-0 items-center justify-center gap-x-2.5 transition-opacity duration-300 lg:gap-x-5 min-[1200px]:gap-x-6 min-[1440px]:gap-x-8",
              desktop ? "flex opacity-100" : "pointer-events-none hidden opacity-0",
            )}
            aria-label="Primary"
            aria-hidden={!desktop}
          >
            {links.map(([href, label]) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  prefetch={false}
                  onMouseEnter={() => router.prefetch(href)}
                  onFocus={() => router.prefetch(href)}
                  onPointerDown={() => router.prefetch(href)}
                  tabIndex={desktop ? undefined : -1}
                  className={cn(
                    "relative shrink-0 py-1 transition-colors duration-300",
                    overlay ? "text-white/85 hover:text-white" : "text-ink/80 hover:text-ink",
                    active &&
                      (overlay
                        ? "text-white after:absolute after:inset-x-0 after:-bottom-1.5 after:h-[1.5px] after:bg-white"
                        : "text-ink after:absolute after:inset-x-0 after:-bottom-1.5 after:h-[1.5px] after:bg-ink"),
                  )}
                  style={{ fontSize: "var(--nav-font)" }}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className={cn("relative z-10 flex min-w-0 shrink-0 items-center justify-self-end transition-colors duration-300", overlay ? "text-white" : "text-ink")}>
            <HeaderSearch overlay={overlay} show={showSearch} hoverClass={hoverIcon} />

            {accountHref ? (
              <Link href={accountHref} prefetch={false} className={cn("header-icon grid place-items-center", hoverIcon, !showAccount && "is-collapsed")} aria-label="Account" tabIndex={showAccount ? undefined : -1} aria-hidden={!showAccount}>
                <Glyph name="user" />
              </Link>
            ) : (
              <IconButton label="Account" className={cn("grid", hoverIcon, !showAccount && "is-collapsed")} onClick={() => open({ name: "login" })}>
                <Glyph name="user" />
              </IconButton>
            )}

            <Link
              href="/wishlist"
              prefetch={false}
              className={cn(
                "header-icon relative grid place-items-center",
                hoverIcon,
                pathname === "/wishlist" && "text-teal after:absolute after:bottom-1 after:left-1/2 after:h-[2px] after:w-5 after:-translate-x-1/2 after:bg-teal",
                !showWishlist && "is-collapsed",
              )}
              aria-label={wishCount > 0 ? `Wishlist, ${wishCount} items` : "Wishlist"}
              aria-current={pathname === "/wishlist" ? "page" : undefined}
              tabIndex={showWishlist ? undefined : -1}
              aria-hidden={!showWishlist}
            >
              <Glyph name="heart" />
              {wishCount > 0 && (
                <span className="pointer-events-none absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-medium leading-none text-white">
                  {wishCount}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              prefetch={false}
              className={cn(
                "header-icon relative grid place-items-center",
                pathname === "/cart"
                  ? "rounded-[10px] bg-[#E9EDE6] text-[#103F38]"
                  : hoverIcon,
                !showBag && "is-collapsed",
              )}
              aria-label={cartCount > 0 ? `Shopping bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Shopping bag"}
              aria-current={pathname === "/cart" ? "page" : undefined}
              tabIndex={showBag ? undefined : -1}
              aria-hidden={!showBag}
            >
              <Glyph name="shoppingBag" />
              {cartCount > 0 && (
                <span className="pointer-events-none absolute right-0 top-0 grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-[#F5F0EB] bg-[#103F38] px-1 text-[10px] font-semibold leading-none text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link href="/commissions/new" prefetch={false} className="header-cta ml-1 inline-flex lg:ml-3">
              <span className="hidden min-[500px]:inline">Commission a Work</span>
              <span className="min-[500px]:hidden">Commission</span>
            </Link>

            <button
              ref={openRef}
              type="button"
              className={cn("header-icon ml-0.5 grid place-items-center", !showMenu && "is-collapsed")}
              aria-label="Open menu"
              aria-expanded={menu}
              aria-controls={menu ? titleId : undefined}
              aria-hidden={!showMenu}
              tabIndex={showMenu ? undefined : -1}
              onClick={() => setMenu(true)}
            >
              <Glyph name="menu" />
            </button>
          </div>
        </div>
      </header>
      {drawer}
    </>
  );
}

function Glyph({ name }: { name: string }) {
  return <Icon name={name} className="h-[var(--icon-glyph)] w-[var(--icon-glyph)]" />;
}

function IconButton({
  label,
  onClick,
  children,
  className,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const collapsed = className?.includes("is-collapsed");
  return (
    <button
      type="button"
      className={cn("header-icon place-items-center", className)}
      aria-label={label}
      aria-hidden={collapsed}
      tabIndex={collapsed ? -1 : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
