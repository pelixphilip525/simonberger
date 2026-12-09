"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, type PublicUser } from "@/lib/client";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";

export function AuthForms({
  mode,
  next = "/",
  headingId,
}: {
  mode: "login" | "register" | "forgot";
  next?: string;
  headingId?: string;
}) {
  const ui = useUi();
  const router = useRouter();
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");

  const hasLength = passwordValue.length >= 10;
  const hasLetter = /[A-Za-z]/.test(passwordValue);
  const hasNumber = /\d/.test(passwordValue);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    setInfo("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form.entries());
    try {
      if (mode === "login") {
        const data = await api<{ user: PublicUser }>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify(body),
        });
        ui.setUser(data.user);
        ui.close();
        ui.setNotice("Signed in successfully.", "normal");
        router.push(next);
        router.refresh();
      } else if (mode === "register") {
        const data = await api<{ user?: PublicUser; requiresVerification?: boolean; message: string }>("/api/auth/register", {
          method: "POST",
          body: JSON.stringify(body),
        });
        if (data.requiresVerification) {
          setInfo(data.message);
          ui.setNotice(data.message, "normal");
        } else if (data.user) {
          ui.setUser(data.user);
          ui.close();
          ui.setNotice(data.message || "Account created.", "normal");
          router.push(next);
          router.refresh();
        }
      } else {
        const data = await api<{ message: string }>("/api/auth/forgot", {
          method: "POST",
          body: JSON.stringify(body),
        });
        setInfo(data.message);
        ui.setNotice(data.message || "Password reset instructions sent.", "normal");
      }
    } catch (reason) {
      const msg = reason instanceof Error ? reason.message : "Could not continue.";
      setError(msg);
      ui.setNotice(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  const googleHref = `/api/auth/google?next=${encodeURIComponent(next)}`;

  return (
    <div className="auth-form-wrap">
      <header className="auth-header">
        <h2 id={headingId} className="auth-header__title">
          {mode === "login"
            ? "Welcome Back"
            : mode === "register"
              ? "Create Your Account"
              : "Reset Your Password"}
        </h2>
        {mode === "register" && (
          <p className="auth-header__lede">Your personal journey into the world of glass art.</p>
        )}
        <p className="auth-header__desc">
          {mode === "login"
            ? "Sign in to your personal collector account."
            : mode === "register"
              ? "Save your favorite works, manage acquisitions and create bespoke commissions."
              : "Enter the email address associated with your account to request a password reset link."}
        </p>
      </header>

      {mode !== "forgot" && (
        <>
          <a href={googleHref} className="auth-google-btn">
            <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] shrink-0" aria-hidden>
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </a>

          <div className="auth-divider" aria-hidden>
            <span className="auth-divider__line" />
            <span className="auth-divider__text">
              {mode === "login" ? "or sign in with email" : "or register with email"}
            </span>
            <span className="auth-divider__line" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="auth-form">
        {mode === "register" && (
          <div className="auth-field">
            <label htmlFor={`auth-name-${mode}`} className="auth-label">
              Full name
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden>
                <Icon name="user" className="h-[18px] w-[18px]" />
              </span>
              <input
                id={`auth-name-${mode}`}
                className="auth-input auth-input--leading"
                name="name"
                type="text"
                required
                minLength={2}
                autoComplete="name"
                placeholder="Enter your full name"
                disabled={loading}
              />
            </div>
          </div>
        )}

        <div className="auth-field">
          <label htmlFor={`auth-email-${mode}`} className="auth-label">
            Email address
          </label>
          <div className="auth-input-wrap">
            <span className="auth-input-icon" aria-hidden>
              <Icon name="mail" className="h-[18px] w-[18px]" />
            </span>
            <input
              id={`auth-email-${mode}`}
              className="auth-input auth-input--leading"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="Enter your email address"
              disabled={loading}
            />
          </div>
        </div>

        {mode !== "forgot" && (
          <div className="auth-field">
            <label htmlFor={`auth-password-${mode}`} className="auth-label">
              Password
            </label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon" aria-hidden>
                <Icon name="lock" className="h-[18px] w-[18px]" />
              </span>
              <input
                id={`auth-password-${mode}`}
                className="auth-input auth-input--leading auth-input--trailing"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={mode === "register" ? 10 : 1}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                placeholder={mode === "login" ? "Enter your password" : "Create a password"}
                value={passwordValue}
                onChange={(event) => setPasswordValue(event.target.value)}
                disabled={loading}
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                <Icon name={showPassword ? "eyeOff" : "eye"} className="h-[18px] w-[18px]" />
              </button>
            </div>

            {mode === "login" && (
              <div className="auth-forgot-row">
                <button
                  type="button"
                  className="auth-text-link"
                  onClick={() => ui.open({ name: "forgot" })}
                >
                  Forgot password?
                </button>
              </div>
            )}

            {mode === "register" && (
              <div className="auth-pw-rules" aria-live="polite">
                <p className="auth-pw-rules__title">Password requirements</p>
                <ul className="auth-pw-rules__list">
                  <li className={`auth-pw-rule${hasLength ? " is-met" : ""}`}>
                    <span className="auth-pw-rule__dot" aria-hidden>
                      {hasLength ? <Icon name="circleCheck" className="h-3.5 w-3.5" /> : <span className="auth-pw-rule__circle" />}
                    </span>
                    <span>At least 10 characters</span>
                  </li>
                  <li className={`auth-pw-rule${hasLetter ? " is-met" : ""}`}>
                    <span className="auth-pw-rule__dot" aria-hidden>
                      {hasLetter ? <Icon name="circleCheck" className="h-3.5 w-3.5" /> : <span className="auth-pw-rule__circle" />}
                    </span>
                    <span>At least one letter</span>
                  </li>
                  <li className={`auth-pw-rule${hasNumber ? " is-met" : ""}`}>
                    <span className="auth-pw-rule__dot" aria-hidden>
                      {hasNumber ? <Icon name="circleCheck" className="h-3.5 w-3.5" /> : <span className="auth-pw-rule__circle" />}
                    </span>
                    <span>At least one number</span>
                  </li>
                </ul>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="auth-alert auth-alert--error" role="alert">
            <Icon name="alertCircle" className="h-[18px] w-[18px] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="auth-alert auth-alert--success" role="status">
            <Icon name="circleCheck" className="h-[18px] w-[18px] shrink-0" />
            <span>{info}</span>
          </div>
        )}

        <button
          type="submit"
          className="auth-submit-btn"
          disabled={loading}
          aria-busy={loading}
        >
          <span>
            {loading
              ? mode === "login"
                ? "Signing in…"
                : mode === "register"
                  ? "Creating account…"
                  : "Sending reset link…"
              : mode === "login"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : "Send Reset Link"}
          </span>
          <Icon name="arrowRight" className="h-[18px] w-[18px]" />
        </button>

        {mode === "register" && (
          <p className="auth-legal">
            By creating an account, you agree to our{" "}
            <Link href="/terms" className="auth-legal__link" onClick={ui.close}>
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="auth-legal__link" onClick={ui.close}>
              Privacy Policy
            </Link>
            .
          </p>
        )}
      </form>

      <div className="auth-footer">
        {mode === "login" && (
          <p className="auth-footer__text">
            New to Simon Berger?{" "}
            <button
              type="button"
              className="auth-footer__link"
              onClick={() => ui.open({ name: "register" })}
            >
              Create an account
            </button>
          </p>
        )}
        {mode === "register" && (
          <p className="auth-footer__text">
            Already have an account?{" "}
            <button
              type="button"
              className="auth-footer__link"
              onClick={() => ui.open({ name: "login" })}
            >
              Sign in
            </button>
          </p>
        )}
        {mode === "forgot" && (
          <p className="auth-footer__text">
            Remembered your password?{" "}
            <button
              type="button"
              className="auth-footer__link"
              onClick={() => ui.open({ name: "login" })}
            >
              Back to Sign In
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
