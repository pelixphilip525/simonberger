"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { api } from "@/lib/client";

type VerifyStatus = "loading" | "success" | "error";

export default function VerifyPage() {
  const token = useSearchParams().get("token") || "";
  const [status, setStatus] = useState<VerifyStatus>("loading");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMessage("This verification link is missing a token or is no longer valid.");
      return;
    }

    let cancelled = false;
    api("/api/auth/verify", { method: "POST", body: JSON.stringify({ token }) })
      .then(() => {
        if (!cancelled) setStatus("success");
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setStatus("error");
          setErrorMessage(error.message || "We could not verify your email with this link.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="verify-page page-shell">
      <section className="verify-card" aria-live="polite">
        <div className="verify-card__texture" aria-hidden />

        <div className={`verify-card__icon${status === "error" ? " is-error" : ""}`} aria-hidden>
          {status === "error" ? (
            <Icon name="alertCircle" />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10.5V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h10.5" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              <path d="m16 19 2 2 4-4" />
            </svg>
          )}
        </div>

        <p className="verify-card__kicker">Email Verification</p>

        <h1 className="verify-card__title">
          {status === "loading" && "Confirming Your Email"}
          {status === "success" && "Email Confirmed"}
          {status === "error" && "Unable to Confirm Email"}
        </h1>

        <p className="verify-card__text">
          {status === "loading" && "Please wait a moment while we confirm your email address."}
          {status === "success" &&
            "Your email has been confirmed successfully. You can now continue to your collector account and explore works, commissions, and saved pieces."}
          {status === "error" && errorMessage}
        </p>

        <div className="verify-card__actions">
          <Link href="/account" className="verify-card__primary">
            <span>Continue to My Account</span>
            <Icon name="arrowRight" className="verify-card__arrow" />
          </Link>
          <Link href="/works" className="verify-card__secondary">
            Browse the Collection
          </Link>
        </div>
      </section>
    </div>
  );
}
