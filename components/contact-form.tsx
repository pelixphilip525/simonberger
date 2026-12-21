"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import type { ContactSettings } from "@/lib/settings";

const INQUIRY_OPTIONS = [
  "General inquiry",
  "Artwork acquisition",
  "Bespoke commission",
  "Art Ambassador Application",
  "Exhibition inquiry",
  "Gallery or institutional collaboration",
  "Press or media inquiry",
  "Studio visit inquiry",
  "Other",
] as const;

const CATEGORIES = [
  {
    icon: "image",
    title: "Artwork Inquiries",
    description: "Availability, acquisitions and artwork information.",
    topic: "Artwork acquisition",
  },
  {
    icon: "hammer",
    title: "Bespoke Commissions",
    description: "Personal portraits and custom glass artworks.",
    topic: "Bespoke commission",
  },
  {
    icon: "landmark",
    title: "Exhibitions & Collaborations",
    description: "Galleries, institutions and creative partnerships.",
    topic: "Exhibition inquiry",
  },
  {
    icon: "messageCircle",
    title: "General Inquiries",
    description: "Studio visits, press and other questions.",
    topic: "General inquiry",
  },
] as const;

export function ContactForm({
  initialTopic = "",
  productId,
  productTitle,
  contact,
}: {
  initialTopic?: string;
  productId?: string;
  productTitle?: string;
  contact?: ContactSettings;
}) {
  const ui = useUi();
  const searchParams = useSearchParams();
  const workSlug = searchParams.get("work");
  const [resolvedProductId, setResolvedProductId] = useState(productId);
  const [resolvedProductTitle, setResolvedProductTitle] = useState(productTitle);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(initialTopic);
  const [message, setMessage] = useState(productTitle ? `Inquiry regarding "${productTitle}": ` : "");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!workSlug || productId) return;
    let cancelled = false;
    api<{ id: string; title: string }>(`/api/products/${encodeURIComponent(workSlug)}`)
      .then((product) => {
        if (cancelled) return;
        setResolvedProductId(product.id);
        setResolvedProductTitle(product.title);
        setTopic((current) => current || "Artwork acquisition");
        setMessage((current) => current || `Inquiry regarding "${product.title}": `);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [workSlug, productId]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const company = String(form.get("company") || "");
    const submittedTopic = resolvedProductTitle
      ? `${topic || "Artwork acquisition"} — ${resolvedProductTitle}`
      : topic || "General inquiry";

    try {
      await api("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          topic: submittedTopic,
          message,
          company,
          productId: resolvedProductId,
        }),
      });
      setDone(true);
      ui.setNotice("Message sent to the studio.", "normal");
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : "Your message could not be sent. Please try again.";
      setError(msg);
      ui.setNotice(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  const hasVerifiedContact = Boolean(contact?.email || contact?.phone || contact?.address || contact?.hours);

  return (
    <div className="contact-page page-shell">
      <div className="contact-layout">
        <div className="contact-editorial">
          <div className="contact-editorial__texture" aria-hidden />

          <p className="contact-kicker">
            <span>Contact</span>
            <span className="contact-kicker__rule" aria-hidden />
          </p>
          <h1 className="contact-title">Connect with the Studio</h1>
          <p className="contact-lede">Every meaningful artwork begins with a conversation.</p>

          <div className="contact-copy">
            <p>
              Whether you are interested in acquiring an original artwork, commissioning a personal piece, or exploring
              an artistic collaboration, we welcome your inquiry.
            </p>
            <p>Share your ideas, questions, or interests with the studio using the contact form.</p>
          </div>

          {hasVerifiedContact && (
            <div className="contact-verified">
              {contact?.email && <p>{contact.email}</p>}
              {contact?.phone && <p>{contact.phone}</p>}
              {contact?.address && <p className="whitespace-pre-line">{contact.address}</p>}
              {contact?.hours && <p>{contact.hours}</p>}
            </div>
          )}

          <section className="contact-categories" aria-labelledby="contact-assist-heading">
            <h2 id="contact-assist-heading" className="contact-categories__heading">
              How can we assist you?
            </h2>
            <ul className="contact-categories__list">
              {CATEGORIES.map((category) => {
                const selected = topic === category.topic;
                return (
                  <li key={category.title}>
                    <button
                      type="button"
                      className={`contact-category${selected ? " is-selected" : ""}`}
                      aria-pressed={selected}
                      onClick={() => setTopic(category.topic)}
                    >
                      <span className="contact-category__icon" aria-hidden>
                        <Icon name={category.icon} />
                      </span>
                      <span className="contact-category__body">
                        <span className="contact-category__title">{category.title}</span>
                        <span className="contact-category__desc">{category.description}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="contact-card">
          <div className="contact-card__head">
            <h2 className="contact-card__title">Send an Inquiry</h2>
            <p className="contact-card__subtitle">Tell us a little about what you have in mind.</p>
          </div>

          {done ? (
            <div className="contact-success" role="status" aria-live="polite">
              <span className="contact-success__icon" aria-hidden>
                <Icon name="check" />
              </span>
              <div>
                <h3 className="contact-success__title">Thank you for your inquiry.</h3>
                <p className="contact-success__text">Your message has been submitted to the studio.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="contact-form" noValidate={false}>
              <div className="contact-field">
                <label htmlFor="contact-name" className="contact-label">
                  Full name <span className="contact-required" aria-hidden>*</span>
                </label>
                <div className="contact-input-wrap">
                  <span className="contact-input-icon" aria-hidden>
                    <Icon name="user" />
                  </span>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Your full name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    disabled={loading}
                    className="contact-input contact-input--with-icon"
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-email" className="contact-label">
                  Email address <span className="contact-required" aria-hidden>*</span>
                </label>
                <div className="contact-input-wrap">
                  <span className="contact-input-icon" aria-hidden>
                    <Icon name="mail" />
                  </span>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={loading}
                    className="contact-input contact-input--with-icon"
                  />
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-topic" className="contact-label">
                  Inquiry type <span className="contact-required" aria-hidden>*</span>
                </label>
                <div className="contact-select-wrap">
                  <select
                    id="contact-topic"
                    name="topic"
                    required
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    disabled={loading}
                    className={`contact-input contact-select${topic ? "" : " is-placeholder"}`}
                  >
                    <option value="">Select an inquiry type</option>
                    {INQUIRY_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <span className="contact-select-chevron" aria-hidden>
                    <Icon name="chevronDown" />
                  </span>
                </div>
              </div>

              <div className="contact-field">
                <label htmlFor="contact-message" className="contact-label">
                  Your message <span className="contact-required" aria-hidden>*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  required
                  placeholder="Tell us about the artwork, commission, or inquiry you have in mind..."
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  disabled={loading}
                  className="contact-input contact-textarea"
                />
              </div>

              <input className="hidden" name="company" tabIndex={-1} autoComplete="off" aria-hidden />

              {error && (
                <p className="contact-error" role="alert" aria-live="assertive">
                  {error}
                </p>
              )}

              <button type="submit" className="contact-submit" disabled={loading} aria-busy={loading}>
                {loading ? (
                  <>
                    <span className="contact-spinner" aria-hidden />
                    <span>Sending Message...</span>
                  </>
                ) : (
                  <>
                    <span>Send Message</span>
                    <Icon name="send" className="contact-submit__icon" />
                  </>
                )}
              </button>

              <p className="contact-privacy">
                <span className="contact-privacy__icon" aria-hidden>
                  <Icon name="lock" />
                </span>
                <span>
                  Your information is used to respond to your inquiry. Please refer to our{" "}
                  <Link href="/privacy" className="contact-privacy__link">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
