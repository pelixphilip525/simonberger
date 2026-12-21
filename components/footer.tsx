import Link from "next/link";
import { Logo } from "@/components/logo";
import type { BrandSettings, ContactSettings, SocialSettings } from "@/lib/settings";
import { NewsletterForm } from "@/components/newsletter-form";

export function Footer({
  brand,
  contact,
  social,
  blurb,
}: {
  brand: BrandSettings;
  contact: ContactSettings;
  social: SocialSettings;
  blurb: string;
}) {
  const socials = [
    ["Instagram", social.instagram],
    ["YouTube", social.youtube],
    ["Facebook", social.facebook],
    ["LinkedIn", social.linkedin],
  ].filter((item) => item[1]);

  return (
    <footer className="mt-16 border-t border-line">
      <div className="bg-sand">
        <div className="page-shell flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="font-serif text-[clamp(2rem,1.5rem+2vw,2.5rem)] leading-none">Stay in the Loop</p>
            <p className="mt-2 max-w-md text-sm text-stone">New works, exhibitions, and commission openings.</p>
          </div>
          <NewsletterForm />
        </div>
      </div>
      <div className="page-shell grid gap-10 bg-ivory py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo name={brand.name} studio={brand.studio} monogram={brand.monogram} className="h-16" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone">{blurb}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone">Contact</p>
          <div className="mt-3 space-y-1 text-sm">
            {contact.email ? <p>{contact.email}</p> : <p>Write through the contact form.</p>}
            {contact.phone && <p>{contact.phone}</p>}
            {contact.address && <p className="whitespace-pre-line text-stone">{contact.address}</p>}
            {contact.hours && <p className="text-stone">{contact.hours}</p>}
            <Link href="/contact" prefetch={false} className="inline-block pt-2 text-teal">
              Contact the studio
            </Link>
          </div>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["/works", "Works"],
              ["/collections", "Collections"],
              ["/commissions", "Commissions"],
              ["/process", "Process"],
              ["/about", "About"],
              ["/exhibitions", "Exhibitions"],
              ["/wishlist", "Wishlist"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="hover:text-teal">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-stone">Policies</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["/shipping", "Shipping & Delivery"],
              ["/returns", "Returns"],
              ["/payment-policy", "Payment"],
              ["/privacy", "Privacy"],
              ["/terms", "Terms"],
              ["/faq", "FAQ"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="hover:text-teal">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          {socials.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              {socials.map(([label, href]) => (
                <a key={label} href={href} className="text-teal" target="_blank" rel="noreferrer">
                  {label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-line px-page-x py-4 text-center text-xs text-stone transition-[padding] duration-300">
        © {new Date().getFullYear()} {brand.legalName}. All rights reserved.
      </div>
    </footer>
  );
}
