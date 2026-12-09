"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { resendVerificationEmail } from "@/app/(site)/account/actions";

export function EmailVerificationNotice() {
  const ui = useUi();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleResend() {
    if (loading) return;
    setLoading(true);
    try {
      const result = await resendVerificationEmail();
      if (result.ok) {
        setSent(true);
        ui.setNotice(result.message, "normal");
      } else {
        ui.setNotice(result.message, "warning");
      }
    } catch {
      ui.setNotice("Could not send verification email. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="account-verify" role="status">
      <span className="account-verify__icon" aria-hidden>
        <Icon name="mail" />
      </span>
      <div className="account-verify__copy">
        <p className="account-verify__title">Verify your email address</p>
        <p className="account-verify__text">
          Your email address has not been confirmed yet. Please verify your email to keep your account up to date.
        </p>
      </div>
      <button
        type="button"
        className="account-verify__btn"
        disabled={loading || sent}
        aria-busy={loading}
        onClick={handleResend}
      >
        {loading ? "Sending…" : sent ? "Verification sent" : "Resend verification email"}
      </button>
    </div>
  );
}
