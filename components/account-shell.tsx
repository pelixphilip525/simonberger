"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

const NAV_ITEMS = [
  { href: "/account", label: "Overview", icon: "dashboard", exact: true },
  { href: "/account/orders", label: "Orders", icon: "bag", exact: false },
  { href: "/account/commissions", label: "Commissions", icon: "filePen", exact: false },
  { href: "/account/addresses", label: "Addresses", icon: "pin", exact: false },
  { href: "/account/profile", label: "Profile", icon: "user", exact: false },
  { href: "/wishlist", label: "Wishlist", icon: "heart", exact: false },
] as const;

const PAGE_LABELS: Record<string, string> = {
  "/account/orders": "Orders",
  "/account/commissions": "Commissions",
  "/account/addresses": "Addresses",
  "/account/profile": "Profile",
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountShell({
  name,
  email,
  avatarUrl,
  logoutAction,
  children,
}: {
  name: string;
  email: string;
  avatarUrl?: string | null;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/account";
  const subLabel = PAGE_LABELS[pathname];
  const initials = getInitials(name);

  return (
    <div className="account-page page-shell">
      <nav className="account-breadcrumb" aria-label="Breadcrumb">
        <ol className="account-breadcrumb__list">
          <li>
            <Link href="/" className="account-breadcrumb__link">
              Home
            </Link>
          </li>
          <li className="account-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            {subLabel ? (
              <Link href="/account" className="account-breadcrumb__link">
                My Account
              </Link>
            ) : (
              <span className="account-breadcrumb__current" aria-current="page">
                My Account
              </span>
            )}
          </li>
          {subLabel && (
            <>
              <li className="account-breadcrumb__sep" aria-hidden>
                <Icon name="chevronRight" />
              </li>
              <li>
                <span className="account-breadcrumb__current" aria-current="page">
                  {subLabel}
                </span>
              </li>
            </>
          )}
        </ol>
      </nav>

      <div className="account-layout">
        <aside className="account-sidebar" aria-label="Account navigation">
          <div className="account-identity">
            <div className="account-avatar" aria-hidden={!avatarUrl}>
              {avatarUrl ? (
                <img src={avatarUrl} alt={`${name} profile photo`} className="account-avatar__img" />
              ) : (
                initials
              )}
            </div>
            <div className="account-identity__copy">
              <p className="account-identity__name">{name}</p>
              <p className="account-identity__sub">My collector account</p>
              <p className="account-identity__email">{email}</p>
            </div>
          </div>

          <hr className="account-sidebar__divider" />

          <nav className="account-nav" aria-label="Account sections">
            {NAV_ITEMS.map((item) => {
              const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`account-nav__link${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon name={item.icon} className="account-nav__icon" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <hr className="account-sidebar__divider" />

          <form action={logoutAction} className="account-logout-form">
            <button type="submit" className="account-logout">
              <Icon name="logOut" className="account-nav__icon" />
              <span>Sign out</span>
            </button>
          </form>
        </aside>

        <div className="account-main">{children}</div>
      </div>
    </div>
  );
}
