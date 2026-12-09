"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { api } from "@/lib/client";

const TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
] as const;

const CHANNELS = [
  { id: "VIDEO", label: "Video Call", icon: "eye" },
  { id: "PHONE", label: "Phone Call", icon: "phone" },
  { id: "WHATSAPP", label: "WhatsApp", icon: "messageCircle" },
] as const;

const CALL_DURATIONS = [
  { id: "15m", label: "15 minutes", price: "$1" },
  { id: "30m", label: "30 minutes", price: "$1" },
  { id: "30m+", label: "More than 30 minutes", price: "$2" },
] as const;

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ArtworkConsultation({
  productId,
  productTitle,
}: {
  productId: string;
  productTitle: string;
}) {
  const ui = useUi();
  const [tab, setTab] = useState<"message" | "call">("message");

  // Shared prefill
  const [name, setName] = useState(ui.user?.name || "");
  const [email, setEmail] = useState(ui.user?.email || "");
  const [phone, setPhone] = useState(ui.user?.phone || "");

  // Message state
  const [message, setMessage] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [msgSent, setMsgSent] = useState(false);
  const [msgError, setMsgError] = useState("");

  // Call schedule state
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("14:00");
  const [timezone, setTimezone] = useState("UTC");
  const [channel, setChannel] = useState<"VIDEO" | "PHONE" | "WHATSAPP">("VIDEO");
  const [duration, setDuration] = useState<(typeof CALL_DURATIONS)[number]["id"]>("30m");
  const [notes, setNotes] = useState("");
  const [bookingCall, setBookingCall] = useState(false);
  const [callBooked, setCallBooked] = useState(false);
  const [callError, setCallError] = useState("");

  const selectedDuration =
    CALL_DURATIONS.find((item) => item.id === duration) ?? CALL_DURATIONS[1];

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setTimezone(tz);
    } catch {
      /* keep UTC */
    }
  }, []);

  useEffect(() => {
    if (ui.user) {
      setName((prev) => prev || ui.user?.name || "");
      setEmail((prev) => prev || ui.user?.email || "");
      setPhone((prev) => prev || ui.user?.phone || "");
    }
  }, [ui.user]);

  async function onSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ui.requireAuth("send a message")) return;
    if (sendingMsg) return;
    setSendingMsg(true);
    setMsgError("");
    try {
      await api("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          topic: `Artwork Inquiry — ${productTitle}`,
          message,
          productId,
        }),
      });
      setMsgSent(true);
      setMessage("");
      ui.setNotice("Message sent to the studio.", "normal");
    } catch (reason) {
      const err = reason instanceof Error ? reason.message : "Could not send message.";
      setMsgError(err);
      ui.setNotice(err, "error");
    } finally {
      setSendingMsg(false);
    }
  }

  async function onScheduleCall(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ui.requireAuth("schedule a private call")) return;
    if (bookingCall) return;
    setBookingCall(true);
    setCallError("");
    try {
      await api("/api/calls", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone,
          preferredDate,
          preferredTime,
          timezone,
          channel,
          notes: [`Duration: ${selectedDuration.label} (${selectedDuration.price})`, notes.trim()]
            .filter(Boolean)
            .join("\n"),
          productId,
          productTitle,
        }),
      });
      setCallBooked(true);
      setNotes("");
      ui.setNotice("Private call scheduled. The studio will confirm shortly.", "normal");
    } catch (reason) {
      const err = reason instanceof Error ? reason.message : "Could not schedule call.";
      setCallError(err);
      ui.setNotice(err, "error");
    } finally {
      setBookingCall(false);
    }
  }

  return (
    <section id="discuss-work" className="work-consult" aria-labelledby="work-consult-heading">
      <div className="work-consult__head">
        <div>
          <p className="work-consult__kicker">Private Consultation</p>
          <h2 id="work-consult-heading" className="work-consult__title">
            Discuss {productTitle}
          </h2>
          <p className="work-consult__desc">
            Send a direct message to the studio about this artwork, or schedule a private consultation call at your convenience.
          </p>
        </div>

        <div className="work-consult__tabs" role="tablist" aria-label="Consultation options">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "message"}
            className={`work-consult__tab${tab === "message" ? " is-active" : ""}`}
            onClick={() => setTab("message")}
          >
            <Icon name="mail" className="h-4 w-4" />
            <span>Send a Message</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "call"}
            className={`work-consult__tab${tab === "call" ? " is-active" : ""}`}
            onClick={() => setTab("call")}
          >
            <Icon name="phone" className="h-4 w-4" />
            <span>Schedule a Call</span>
          </button>
        </div>
      </div>

      {tab === "message" ? (
        msgSent ? (
          <div className="work-consult__success" role="status">
            <Icon name="circleCheck" className="h-6 w-6 text-[#103F38]" />
            <div>
              <p className="work-consult__success-title">Message received</p>
              <p className="work-consult__success-text">
                Thank you for reaching out about <strong>{productTitle}</strong>. The studio will reply to {email} shortly.
              </p>
              <button
                type="button"
                className="work-consult__reset"
                onClick={() => setMsgSent(false)}
              >
                Send another message
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSendMessage} className="work-consult__form">
            <div className="work-consult__grid">
              <div className="cm-field">
                <label htmlFor="consult-msg-name" className="cm-label">
                  Full name <span className="cm-required" aria-hidden>*</span>
                </label>
                <input
                  id="consult-msg-name"
                  type="text"
                  required
                  minLength={2}
                  className="cm-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                />
              </div>

              <div className="cm-field">
                <label htmlFor="consult-msg-email" className="cm-label">
                  Email address <span className="cm-required" aria-hidden>*</span>
                </label>
                <input
                  id="consult-msg-email"
                  type="email"
                  required
                  className="cm-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>

              <div className="cm-field cm-field--full">
                <label htmlFor="consult-msg-body" className="cm-label">
                  Your message about {productTitle} <span className="cm-required" aria-hidden>*</span>
                </label>
                <textarea
                  id="consult-msg-body"
                  required
                  minLength={5}
                  className="cm-textarea"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask about availability, framing, lighting, provenance, or installation requirements..."
                />
              </div>
            </div>

            {msgError && (
              <p className="cm-error" role="alert">
                <Icon name="alertCircle" className="h-4 w-4 shrink-0" />
                <span>{msgError}</span>
              </p>
            )}

            <div className="work-consult__actions">
              {ui.user ? (
                <button
                  type="submit"
                  className="cm-btn cm-btn--primary"
                  disabled={sendingMsg}
                  aria-busy={sendingMsg}
                >
                  <span>{sendingMsg ? "Sending…" : "Send Message"}</span>
                  <Icon name="send" className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  className="cm-btn cm-btn--primary"
                  onClick={() => ui.open({ name: "register" })}
                >
                  <span>Login</span>
                  <Icon name="arrowRight" className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        )
      ) : callBooked ? (
        <div className="work-consult__success" role="status">
          <Icon name="circleCheck" className="h-6 w-6 text-[#103F38]" />
          <div>
            <p className="work-consult__success-title">Private call requested</p>
            <p className="work-consult__success-text">
              We received your request for <strong>{preferredDate}</strong> at <strong>{preferredTime}</strong> ({timezone}) via{" "}
              <strong>{channel}</strong> to discuss <strong>{productTitle}</strong>. You can track its status in your account.
            </p>
            <button
              type="button"
              className="work-consult__reset"
              onClick={() => setCallBooked(false)}
            >
              Schedule another call
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onScheduleCall} className="work-consult__form">
          <div className="work-consult__grid">
            <div className="cm-field">
              <label htmlFor="consult-call-name" className="cm-label">
                Full name <span className="cm-required" aria-hidden>*</span>
              </label>
              <input
                id="consult-call-name"
                type="text"
                required
                minLength={2}
                className="cm-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
            </div>

            <div className="cm-field">
              <label htmlFor="consult-call-email" className="cm-label">
                Email address <span className="cm-required" aria-hidden>*</span>
              </label>
              <input
                id="consult-call-email"
                type="email"
                required
                className="cm-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="cm-field">
              <label htmlFor="consult-call-phone" className="cm-label">
                Phone number <span className="cm-required" aria-hidden>*</span>
              </label>
              <input
                id="consult-call-phone"
                type="tel"
                required
                minLength={5}
                className="cm-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+41 79 000 00 00"
              />
            </div>

            <div className="cm-field">
              <label htmlFor="consult-call-date" className="cm-label">
                Preferred date <span className="cm-required" aria-hidden>*</span>
              </label>
              <input
                id="consult-call-date"
                type="date"
                required
                min={todayIso()}
                className="cm-input"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
              />
            </div>

            <div className="cm-field">
              <label htmlFor="consult-call-time" className="cm-label">
                Preferred time ({timezone}) <span className="cm-required" aria-hidden>*</span>
              </label>
              <div className="cm-select-wrap">
                <select
                  id="consult-call-time"
                  className="cm-input cm-select"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                <span className="cm-select-chevron" aria-hidden>
                  <Icon name="chevronDown" className="h-4 w-4" />
                </span>
              </div>
            </div>

            <div className="cm-field">
              <span className="cm-label">Preferred channel</span>
              <div className="work-consult__channels">
                {CHANNELS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`work-consult__channel${channel === item.id ? " is-active" : ""}`}
                    onClick={() => setChannel(item.id)}
                  >
                    <Icon name={item.icon} className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="cm-field cm-field--full">
              <span className="cm-label">Call duration</span>
              <div className="work-consult__channels">
                {CALL_DURATIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`work-consult__channel${duration === item.id ? " is-active" : ""}`}
                    onClick={() => setDuration(item.id)}
                  >
                    <span>
                      {item.label} ({item.price})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="cm-field cm-field--full">
              <label htmlFor="consult-call-notes" className="cm-label">
                Discussion topics <span className="cm-optional">(Optional)</span>
              </label>
              <textarea
                id="consult-call-notes"
                className="cm-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share any questions you would like to cover during the call..."
              />
            </div>
          </div>

          {callError && (
            <p className="cm-error" role="alert">
              <Icon name="alertCircle" className="h-4 w-4 shrink-0" />
              <span>{callError}</span>
            </p>
          )}

          <div className="work-consult__actions">
            {ui.user ? (
              <button
                type="submit"
                className="cm-btn cm-btn--primary"
                disabled={bookingCall}
                aria-busy={bookingCall}
              >
                <span>
                  {bookingCall ? "Scheduling…" : `Request Private Call (${selectedDuration.price})`}
                </span>
                <Icon name="arrowRight" className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                className="cm-btn cm-btn--primary"
                onClick={() => ui.open({ name: "register" })}
              >
                <span>Login</span>
                <Icon name="arrowRight" className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
