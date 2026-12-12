"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/dialog";
import { AuthModal } from "@/components/auth-modal";
import { NewsletterForm } from "@/components/newsletter-form";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { api } from "@/lib/client";
import { Button, Field } from "@/components/ui";
import { countries } from "@/lib/countries";
import { formatUsd } from "@/lib/utils";
import type { Card } from "@/lib/catalog";
import { BuyNowModal } from "@/components/buy-now-modal";

function BuyNowModalHost({
  productId,
  title,
  priceCents,
}: {
  productId: string;
  title: string;
  priceCents: number;
}) {
  const ui = useUi();
  return (
    <BuyNowModal
      open
      onClose={ui.close}
      productId={productId}
      title={title}
      priceCents={priceCents}
    />
  );
}

const PREVIEW_ZOOM = 3;
const PREVIEW_LENS = 280;
const PREVIEW_HOVER_MS = 1000;

export function Modals() {
  const ui = useUi();
  const router = useRouter();
  const modal = ui.modal;

  const authMode =
    modal.name === "login" || modal.name === "register" || modal.name === "forgot"
      ? modal.name
      : null;

  return (
    <>
      <AuthModal mode={authMode} onClose={ui.close} />
      <Dialog open={modal.name === "newsletter"} title="Stay in the loop" onClose={ui.close}>
        <p className="mb-4 text-sm text-stone">New artworks, exhibitions, and commission openings.</p>
        <NewsletterForm compact />
      </Dialog>
      <SearchOverlay />
      {modal.name === "buy" && (
        <BuyNowModalHost
          productId={modal.productId}
          title={modal.title}
          priceCents={modal.priceCents}
        />
      )}
      {modal.name === "quickview" && <QuickView slug={modal.slug} />}
      {modal.name === "preview" && (
        <Preview
          src={modal.src}
          alt={modal.alt}
          title={modal.title}
          category={modal.category}
          material={modal.material}
          priceCents={modal.priceCents}
          purchasable={modal.purchasable}
          availability={modal.availability}
        />
      )}
      {modal.name === "remove" && (
        <Dialog open title="Remove from basket" onClose={ui.close}>
          <p className="text-sm text-stone">Remove {modal.title} from your basket?</p>
          <div className="mt-5 flex gap-3">
            <Button
              variant="danger"
              onClick={async () => {
                try {
                  await ui.removeFromCart(modal.itemId);
                  ui.close();
                  router.refresh();
                } catch (reason) {
                  ui.setNotice(reason instanceof Error ? reason.message : "Unable to update your shopping bag. Please try again.", "error");
                }
              }}
            >
              Remove
            </Button>
            <Button variant="outline" onClick={ui.close}>
              Keep it
            </Button>
          </div>
        </Dialog>
      )}
      {modal.name === "cancel-order" && (
        <Dialog open title="Cancel order" onClose={ui.close}>
          <p className="text-sm text-stone">Cancel {modal.reference}? This is only possible before payment is confirmed.</p>
          <div className="mt-5 flex gap-3">
            <Button
              variant="danger"
              onClick={async () => {
                try {
                  await api(`/api/orders/${modal.reference}/cancel`, { method: "POST" });
                  ui.close();
                  ui.setNotice("Order cancelled.", "normal");
                  router.refresh();
                } catch (reason) {
                  ui.setNotice(reason instanceof Error ? reason.message : "Could not cancel order.", "error");
                }
              }}
            >
              Cancel order
            </Button>
            <Button variant="outline" onClick={ui.close}>
              Keep it
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function SearchOverlay() {
  const ui = useUi();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ products: Card[]; archive: { href: string; title: string }[] }>({ products: [], archive: [] });

  useEffect(() => {
    if (ui.modal.name !== "search") return;
    const timer = setTimeout(() => {
      if (q.trim().length < 2) {
        setResults({ products: [], archive: [] });
        return;
      }
      api<{ products: Card[]; archive: { href: string; title: string }[] }>(`/api/search?q=${encodeURIComponent(q)}`)
        .then(setResults)
        .catch(() => undefined);
    }, 200);
    return () => clearTimeout(timer);
  }, [q, ui.modal.name]);

  if (ui.modal.name !== "search") return null;
  return (
    <div className="fixed inset-0 z-[60] bg-ivory/95">
      <div className="mx-auto max-w-3xl px-5 pt-8">
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone">Search</p>
          <button type="button" className="grid h-10 w-10 place-items-center text-ink" aria-label="Close" onClick={ui.close}>
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        <input autoFocus className="mt-4 w-full border-b border-ink bg-transparent py-3 font-serif text-4xl outline-none" placeholder="Search works and exhibitions" value={q} onChange={(event) => setQ(event.target.value)} />
        <div className="mt-8 space-y-6">
          {results.products.map((product) => (
            <a key={product.id} href={`/works/${product.slug}`} className="flex items-center gap-4" onClick={ui.close}>
              {product.image && <img src={product.image} alt="" className="h-16 w-16 bg-sand object-contain" />}
              <span>
                <span className="block font-serif text-2xl">{product.title}</span>
                <span className="text-sm text-stone">{product.purchasable ? formatUsd(product.priceCents) : "Price on request"}</span>
              </span>
            </a>
          ))}
          {results.archive.map((item) => (
            <a key={item.href} href={item.href} className="block text-sm hover:text-teal" onClick={ui.close}>
              {item.title}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function AcquireDialog({ productId, title }: { productId: string; title: string }) {
  const ui = useUi();
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const data = await api<{ reference: string }>("/api/acquire", {
        method: "POST",
        body: JSON.stringify({ productId, ...Object.fromEntries(form.entries()) }),
      });
      ui.close();
      ui.setNotice("Acquisition request sent.", "normal");
      router.push(`/checkout/confirmation/${data.reference}`);
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : "Could not send the request.";
      setError(msg);
      ui.setNotice(msg, "error");
      setLoading(false);
    }
  }

  return (
    <Dialog open title={`Request ${title}`} onClose={ui.close}>
      <p className="mb-4 text-sm leading-relaxed text-stone">This sends an enquiry. It does not reserve the work and it does not take payment.</p>
      <form onSubmit={onSubmit} className="space-y-3">
        <Field label="Name">
          <input className="field" name="name" required defaultValue={ui.user?.name || ""} />
        </Field>
        <Field label="Email">
          <input className="field" type="email" name="email" required defaultValue={ui.user?.email || ""} />
        </Field>
        <Field label="Country">
          <select className="field" name="country" defaultValue="">
            <option value="">Select</option>
            {countries.map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Note">
          <textarea className="field min-h-28" name="note" />
        </Field>
        {error && <p className="text-sm text-red-800">{error}</p>}
        {ui.user ? (
          <Button type="submit" loading={loading}>
            Send request
          </Button>
        ) : (
          <Button type="button" onClick={() => ui.open({ name: "register" })}>
            Login
          </Button>
        )}
      </form>
    </Dialog>
  );
}

function QuickView({ slug }: { slug: string }) {
  const ui = useUi();
  const [product, setProduct] = useState<Card & { description?: string } | null>(null);
  useEffect(() => {
    api<Card & { description?: string }>(`/api/products/${slug}`)
      .then(setProduct)
      .catch(() => setProduct(null));
  }, [slug]);
  return (
    <Dialog open title={product?.title || "Work"} onClose={ui.close} wide>
      {!product ? (
        <p className="text-sm text-stone">Loading</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {product.image && <img src={product.image} alt={product.imageAlt} className="w-full bg-sand object-contain" />}
          <div>
            <p className="text-sm text-stone">{[product.category, product.material, product.dimensions].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 text-sm leading-relaxed">{product.description}</p>
            <p className="mt-4">{product.purchasable ? formatUsd(product.priceCents) : "Price on request"}</p>
            <div className="mt-5 flex gap-3">
              <Button href={`/works/${product.slug}`} onClick={() => ui.close()}>
                View the work
              </Button>
              {product.purchasable && product.priceCents != null ? (
                <Button
                  variant="outline"
                  onClick={() =>
                    ui.open({
                      name: "buy",
                      productId: product.id,
                      title: product.title,
                      priceCents: product.priceCents!,
                    })
                  }
                >
                  Purchase
                </Button>
              ) : (
                <Button href={`/commissions/new?work=${product.slug}`} onClick={() => ui.close()} variant="outline">
                  Commission similar
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

function Preview({
  src,
  alt,
  title,
  category,
  material,
  priceCents,
  purchasable,
  availability,
}: {
  src: string;
  alt: string;
  title: string;
  category?: string;
  material?: string | null;
  priceCents?: number | null;
  purchasable?: boolean;
  availability?: string;
}) {
  const ui = useUi();
  const { medium, frame } = splitMaterial(material ?? null);
  const priceLabel =
    purchasable && priceCents != null ? formatUsd(priceCents) : availabilityLine(availability || "ON_REQUEST");

  return (
    <Dialog
      open
      title={title}
      subtitle={category}
      titleClassName="artwork-preview-title"
      onClose={ui.close}
      wide
    >
      <PreviewZoom src={src} alt={alt} />
      <div className="artwork-preview-details">
        <div className="artwork-card__specs">
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="layers" />
              <span>Medium</span>
            </div>
            <p className="artwork-card__spec-value">{medium || "—"}</p>
          </div>
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="frame" />
              <span>Frame</span>
            </div>
            <p className="artwork-card__spec-value">{frame || "—"}</p>
          </div>
          <div className="artwork-card__spec">
            <div className="artwork-card__spec-label">
              <Icon name="tag" />
              <span>Price</span>
            </div>
            <p className="artwork-card__spec-value">{priceLabel}</p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function PreviewZoom({ src, alt }: { src: string; alt: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointer = useRef({ x: 0, y: 0, inside: false });
  const armed = useRef(false);
  const [active, setActive] = useState(false);
  const [lens, setLens] = useState({ left: 0, top: 0, bgX: 0, bgY: 0, width: 0, height: 0, size: PREVIEW_LENS });

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const clearHoverTimer = () => {
      if (hoverTimer.current) {
        clearTimeout(hoverTimer.current);
        hoverTimer.current = null;
      }
    };

    const updateLens = (clientX: number, clientY: number) => {
      const img = imgRef.current;
      if (!img) return;
      const stageRect = stage.getBoundingClientRect();
      const rect = img.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Clamp to the visible image box inside the stage (not overflowing bounds).
      const visibleLeft = Math.max(rect.left, stageRect.left);
      const visibleTop = Math.max(rect.top, stageRect.top);
      const visibleRight = Math.min(rect.right, stageRect.right);
      const visibleBottom = Math.min(rect.bottom, stageRect.bottom);
      const visibleWidth = Math.max(0, visibleRight - visibleLeft);
      const visibleHeight = Math.max(0, visibleBottom - visibleTop);
      if (visibleWidth <= 0 || visibleHeight <= 0) return;

      const size = Math.min(PREVIEW_LENS, visibleWidth, visibleHeight);
      const x = Math.max(0, Math.min(clientX - visibleLeft, visibleWidth));
      const y = Math.max(0, Math.min(clientY - visibleTop, visibleHeight));
      const half = size / 2;
      const lensLeft = Math.max(0, Math.min(x - half, Math.max(0, visibleWidth - size)));
      const lensTop = Math.max(0, Math.min(y - half, Math.max(0, visibleHeight - size)));

      // Map lens against the full displayed image rect for accurate 3× sampling.
      const sampleX = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const sampleY = Math.max(0, Math.min(clientY - rect.top, rect.height));

      setLens({
        left: visibleLeft - stageRect.left + lensLeft,
        top: visibleTop - stageRect.top + lensTop,
        bgX: -(sampleX * PREVIEW_ZOOM - half),
        bgY: -(sampleY * PREVIEW_ZOOM - half),
        width: rect.width,
        height: rect.height,
        size,
      });
    };

    const armLens = () => {
      if (!pointer.current.inside) return;
      armed.current = true;
      updateLens(pointer.current.x, pointer.current.y);
      setActive(true);
    };

    const onEnter = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY, inside: true };
      clearHoverTimer();
      hoverTimer.current = setTimeout(armLens, PREVIEW_HOVER_MS);
    };

    const onMove = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY, inside: true };
      if (!armed.current) {
        if (!hoverTimer.current) {
          hoverTimer.current = setTimeout(armLens, PREVIEW_HOVER_MS);
        }
        return;
      }
      updateLens(event.clientX, event.clientY);
      setActive(true);
    };

    const onLeave = () => {
      pointer.current.inside = false;
      armed.current = false;
      clearHoverTimer();
      setActive(false);
    };

    stage.addEventListener("pointerenter", onEnter);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      clearHoverTimer();
      armed.current = false;
      stage.removeEventListener("pointerenter", onEnter);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [src]);

  return (
    <div ref={stageRef} className="artwork-preview-zoom">
      <div className="artwork-preview-zoom__frame">
        <img ref={imgRef} src={src} alt={alt} className="artwork-preview-zoom__image" draggable={false} />
      </div>
      {active && lens.width > 0 && (
        <div
          className="artwork-preview-zoom__lens"
          style={{
            width: lens.size,
            height: lens.size,
            left: lens.left,
            top: lens.top,
            backgroundImage: `url(${JSON.stringify(src)})`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${lens.width * PREVIEW_ZOOM}px ${lens.height * PREVIEW_ZOOM}px`,
            backgroundPosition: `${lens.bgX}px ${lens.bgY}px`,
          }}
          aria-hidden
        />
      )}
    </div>
  );
}

function splitMaterial(material: string | null) {
  if (!material) return { medium: null as string | null, frame: null as string | null };
  const parts = material
    .split(",")
    .map((part) => formatSpec(part.trim()))
    .filter(Boolean);
  if (parts.length >= 2) return { medium: parts[0], frame: parts.slice(1).join(", ") };
  const lower = material.toLowerCase();
  if (lower.includes("frame")) return { medium: "Glass", frame: formatSpec(material) };
  return { medium: formatSpec(material), frame: null };
}

function formatSpec(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function availabilityLine(availability: string) {
  if (availability === "SOLD") return "Sold";
  if (availability === "AVAILABLE") return "Available";
  return "On request";
}
