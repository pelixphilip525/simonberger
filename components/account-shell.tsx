"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { removeAvatar, uploadAvatar } from "@/app/(site)/account/actions";

const NAV_ITEMS = [
  { href: "/account", label: "Overview", icon: "dashboard", exact: true },
  { href: "/account/benefits", label: "My Benefits", icon: "gift", exact: false },
  { href: "/account/balance", label: "Balance", icon: "wallet", exact: false },
  { href: "/account/profile", label: "Profile", icon: "user", exact: false },
  { href: "/account/addresses", label: "Addresses", icon: "pin", exact: false },
  { href: "/account/calls", label: "Calls", icon: "phone", exact: false },
  { href: "/wishlist", label: "Wishlist", icon: "heart", exact: false },
  { href: "/account/commissions", label: "Commissions", icon: "filePen", exact: false },
] as const;

const PAGE_LABELS: Record<string, string> = {
  "/account/benefits": "My Benefits",
  "/account/balance": "Balance & Deposits",
  "/account/commissions": "Commissions",
  "/account/calls": "Calls",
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
  logoutAction,
  children,
}: {
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/account";
  const router = useRouter();
  const ui = useUi();
  const name = ui.user?.name || "Collector";
  const email = ui.user?.email || "";
  const avatarUrl = ui.user?.avatarUrl ?? null;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentAvatar, setCurrentAvatar] = useState<string | null>(avatarUrl);
  const [uploading, setUploading] = useState(false);
  const subLabel = PAGE_LABELS[pathname];
  const initials = getInitials(name);

  useEffect(() => {
    setCurrentAvatar(avatarUrl);
  }, [avatarUrl]);

  async function onAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || uploading) return;
    setUploading(true);
    const data = new FormData();
    data.set("avatar", file);
    try {
      const result = await uploadAvatar(data);
      if (result.ok && result.avatarUrl) {
        setCurrentAvatar(result.avatarUrl);
        ui.setNotice("Profile photo updated.", "normal");
        router.refresh();
      } else {
        ui.setNotice(result.error || "Could not upload profile photo.", "error");
      }
    } catch {
      ui.setNotice("Could not upload profile photo. Please try again.", "error");
    } finally {
      setUploading(false);
    }
  }

  async function onRemoveAvatar() {
    if (!currentAvatar || uploading) return;
    setUploading(true);
    try {
      const result = await removeAvatar();
      if (result.ok) {
        setCurrentAvatar(null);
        ui.setNotice("Profile photo removed.", "normal");
        router.refresh();
      } else {
        ui.setNotice(result.error || "Could not remove profile photo.", "error");
      }
    } catch {
      ui.setNotice("Could not remove profile photo. Please try again.", "error");
    } finally {
      setUploading(false);
    }
  }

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
            <div className="account-avatar-wrap">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onAvatarChange}
                disabled={uploading}
              />
              <button
                type="button"
                className="account-avatar account-avatar--interactive"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-busy={uploading}
                aria-label="Change profile photo"
                title="Click to change profile photo"
              >
                {currentAvatar ? (
                  <img src={currentAvatar} alt={`${name} profile photo`} className="account-avatar__img" />
                ) : (
                  initials
                )}
                <span className="account-avatar__overlay" aria-hidden>
                  <Icon name="image" className="h-4 w-4" />
                </span>
              </button>
              {currentAvatar && (
                <button
                  type="button"
                  className="account-avatar__remove"
                  onClick={onRemoveAvatar}
                  disabled={uploading}
                  aria-label="Remove profile photo"
                  title="Remove profile photo"
                >
                  <Icon name="close" className="h-3 w-3" />
                </button>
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
