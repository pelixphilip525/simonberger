"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import {
  archiveProduct,
  deleteProduct,
  duplicateProduct,
  toggleProductPublished,
} from "@/app/admin/actions";

const SANS = "font-[family-name:var(--font-gallery-sans),Arial,sans-serif]";
const SERIF = "font-[family-name:var(--font-gallery-serif),Georgia,serif]";

export function ArtworkActionsMenu({
  id,
  slug,
  title,
  published,
}: {
  id: string;
  slug: string;
  title: string;
  published: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  function updatePosition() {
    const btn = buttonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 216;
    const menuHeight = 290;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= menuHeight ? rect.bottom + 6 : Math.max(12, rect.top - menuHeight - 6);
    const left = Math.max(12, Math.min(window.innerWidth - menuWidth - 12, rect.right - menuWidth));
    setPos({ top, left });
  }

  useEffect(() => {
    if (!open) return;
    updatePosition();

    function onClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    function onScrollOrResize() {
      setOpen(false);
    }

    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScrollOrResize, true);
    window.addEventListener("resize", onScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScrollOrResize, true);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [open]);

  const itemClass = `flex min-h-[40px] w-full items-center gap-2.5 rounded-[6px] px-3 text-left ${SANS} text-[13.5px] font-normal text-[#454945] transition-colors duration-150 hover:bg-[#E9EDE6] hover:text-[#171917] focus-visible:bg-[#E9EDE6] focus-visible:outline-none`;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`More actions for ${title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[8px] bg-transparent text-[#454945] transition-colors duration-180 hover:bg-[#E9EDE6] hover:text-[#103F38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#103F38]"
      >
        <Icon name="ellipsisVertical" className="h-5 w-5" />
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Actions for ${title}`}
            style={{ top: pos.top, left: pos.left }}
            className="fixed z-50 min-w-[216px] rounded-[10px] border border-[#DEDAD4] bg-[#FAF7F3] p-1.5 shadow-[0_8px_24px_rgba(36,30,23,0.10)]"
          >
            <Link
              role="menuitem"
              href={`/works/${slug}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Icon name="eye" className="h-[17px] w-[17px] shrink-0 text-[#62645F]" />
              <span>View artwork</span>
            </Link>

            <Link
              role="menuitem"
              href={`/admin/products/${id}`}
              prefetch={false}
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Icon name="pen" className="h-[17px] w-[17px] shrink-0 text-[#62645F]" />
              <span>Edit artwork</span>
            </Link>

            <form action={duplicateProduct} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" role="menuitem" className={itemClass}>
                <Icon name="copy" className="h-[17px] w-[17px] shrink-0 text-[#62645F]" />
                <span>Duplicate artwork</span>
              </button>
            </form>

            <form action={toggleProductPublished} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="id" value={id} />
              <button type="submit" role="menuitem" className={itemClass}>
                <Icon
                  name={published ? "eyeOff" : "eye"}
                  className="h-[17px] w-[17px] shrink-0 text-[#62645F]"
                />
                <span>{published ? "Unpublish artwork" : "Publish artwork"}</span>
              </button>
            </form>

            <form action={archiveProduct} onSubmit={() => setOpen(false)}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="stay" value="1" />
              <button type="submit" role="menuitem" className={itemClass}>
                <Icon name="archive" className="h-[17px] w-[17px] shrink-0 text-[#62645F]" />
                <span>Archive artwork</span>
              </button>
            </form>

            <div className="my-1.5 h-px bg-[#DEDAD4]" role="separator" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setConfirmDelete(true);
              }}
              className={`flex min-h-[40px] w-full items-center gap-2.5 rounded-[6px] px-3 text-left ${SANS} text-[13.5px] font-normal text-[#A33D36] transition-colors duration-150 hover:bg-[#FAF0EC] focus-visible:bg-[#FAF0EC] focus-visible:outline-none`}
            >
              <Icon name="trash2" className="h-[17px] w-[17px] shrink-0 text-[#A33D36]" />
              <span>Delete artwork</span>
            </button>
          </div>,
          document.body,
        )}

      {confirmDelete &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-title-${id}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#171917]/40 p-4"
            onClick={() => setConfirmDelete(false)}
          >
            <div
              className="w-full max-w-[440px] rounded-[16px] border border-[#DEDAD4] bg-[#FAF7F3] p-6 shadow-[0_12px_36px_rgba(36,30,23,0.16)]"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id={`delete-title-${id}`} className={`${SERIF} text-[24px] font-medium text-[#171917]`}>
                Delete “{title}”?
              </h2>
              <p className={`mt-2 ${SANS} text-[14px] leading-[1.6] text-[#62645F]`}>
                This permanently removes the artwork record from the catalogue. If the artwork is referenced in any
                order, it will be archived instead.
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={`inline-flex h-[42px] items-center justify-center rounded-[8px] border border-[#D7D2CC] bg-transparent px-4 ${SANS} text-[14px] font-medium text-[#454945] transition hover:bg-[#E9EDE6]`}
                >
                  Cancel
                </button>
                <form action={deleteProduct} onSubmit={() => setConfirmDelete(false)}>
                  <input type="hidden" name="id" value={id} />
                  <button
                    type="submit"
                    className={`inline-flex h-[42px] items-center justify-center gap-2 rounded-[8px] bg-[#A33D36] px-4 ${SANS} text-[14px] font-semibold text-white transition hover:bg-[#8B322C]`}
                  >
                    <Icon name="trash2" className="h-4 w-4" />
                    <span>Delete artwork</span>
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
