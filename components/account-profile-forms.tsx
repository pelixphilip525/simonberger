"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons";
import { useUi } from "@/components/providers";
import { updateProfile } from "@/app/(site)/account/actions";

export function AccountProfileForms({
  initialName,
  email,
  initialPhone,
  initialBirthMonth,
  initialBirthDay,
}: {
  initialName: string;
  email: string;
  initialPhone: string;
  initialAvatarUrl?: string | null;
  initialBirthMonth?: number | null;
  initialBirthDay?: number | null;
}) {
  const ui = useUi();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [birthMonth, setBirthMonth] = useState(initialBirthMonth ? String(initialBirthMonth) : "");
  const [birthDay, setBirthDay] = useState(initialBirthDay ? String(initialBirthDay) : "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  async function onProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingProfile) return;
    setSavingProfile(true);
    setProfileError("");
    const data = new FormData();
    data.set("name", name);
    data.set("phone", phone);
    data.set("birthMonth", birthMonth);
    data.set("birthDay", birthDay);
    try {
      const result = await updateProfile(data);
      if (result.ok) {
        ui.setNotice("Personal details saved.", "normal");
        router.refresh();
      } else {
        setProfileError(result.error || "Could not update personal details.");
      }
    } catch {
      setProfileError("Could not update personal details. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function onPasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword || !password) return;
    setSavingPassword(true);
    setPasswordError("");
    const data = new FormData();
    data.set("password", password);
    try {
      const result = await updateProfile(data);
      if (result.ok) {
        setPassword("");
        ui.setNotice("Password updated.", "normal");
      } else {
        setPasswordError(result.error || "Could not update password.");
      }
    } catch {
      setPasswordError("Could not update password. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="account-profile-stack">
      <section className="account-card" aria-labelledby="profile-personal-heading">
        <div className="account-card__head">
          <div>
            <h2 id="profile-personal-heading" className="account-card__title">
              Personal Information
            </h2>
            <p className="account-card__subtitle">This information is used for studio communication and inquiries.</p>
          </div>
        </div>

        <form onSubmit={onProfileSubmit} className="account-form">
          <div className="account-form__grid">
            <div className="account-field">
              <label htmlFor="profile-name" className="account-label">
                Full name <span className="account-required" aria-hidden>*</span>
              </label>
              <div className="account-input-wrap">
                <span className="account-input-icon" aria-hidden>
                  <Icon name="user" />
                </span>
                <input
                  id="profile-name"
                  name="name"
                  type="text"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  disabled={savingProfile}
                  className="account-input account-input--with-icon"
                />
              </div>
            </div>

            <div className="account-field">
              <label htmlFor="profile-phone" className="account-label">
                Phone
              </label>
              <div className="account-input-wrap">
                <span className="account-input-icon" aria-hidden>
                  <Icon name="phone" />
                </span>
                <input
                  id="profile-phone"
                  name="phone"
                  type="tel"
                  placeholder="Optional phone number"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  disabled={savingProfile}
                  className="account-input account-input--with-icon"
                />
              </div>
            </div>

            <div className="account-field">
              <label htmlFor="profile-birth-month" className="account-label">
                Birthday month
              </label>
              <input
                id="profile-birth-month"
                name="birthMonth"
                type="number"
                min={1}
                max={12}
                placeholder="1–12 (optional)"
                value={birthMonth}
                onChange={(event) => setBirthMonth(event.target.value)}
                disabled={savingProfile || Boolean(initialBirthMonth && initialBirthDay)}
                className="account-input"
              />
            </div>

            <div className="account-field">
              <label htmlFor="profile-birth-day" className="account-label">
                Birthday day
              </label>
              <input
                id="profile-birth-day"
                name="birthDay"
                type="number"
                min={1}
                max={31}
                placeholder="1–31 (optional)"
                value={birthDay}
                onChange={(event) => setBirthDay(event.target.value)}
                disabled={savingProfile || Boolean(initialBirthMonth && initialBirthDay)}
                className="account-input"
              />
              <p className="mt-1 text-xs text-[#62645F]">Used only for the birthday acquisition privilege. Year not required.</p>
            </div>

            <div className="account-field account-field--full">
              <label htmlFor="profile-email" className="account-label">
                Email address
              </label>
              <div className="account-input-wrap">
                <span className="account-input-icon" aria-hidden>
                  <Icon name="mail" />
                </span>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  disabled
                  readOnly
                  className="account-input account-input--with-icon"
                />
              </div>
            </div>
          </div>

          {profileError && (
            <p className="account-error" role="alert">
              {profileError}
            </p>
          )}

          <div className="account-form__actions">
            <button
              type="button"
              className="account-btn account-btn--ghost"
              disabled={savingProfile}
              onClick={() => {
                setName(initialName);
                setPhone(initialPhone);
                setProfileError("");
              }}
            >
              Cancel
            </button>
            <button type="submit" className="account-btn account-btn--primary" disabled={savingProfile} aria-busy={savingProfile}>
              {savingProfile ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </section>

      <section className="account-card" aria-labelledby="profile-security-heading">
        <div className="account-card__head account-card__head--icon">
          <span className="account-badge-icon" aria-hidden>
            <Icon name="lock" />
          </span>
          <div>
            <h2 id="profile-security-heading" className="account-card__title">
              Account Security
            </h2>
            <p className="account-card__subtitle">Manage your password. Updating signs out other active sessions.</p>
          </div>
        </div>

        <form onSubmit={onPasswordSubmit} className="account-form">
          <div className="account-field">
            <label htmlFor="profile-password" className="account-label">
              New password
            </label>
            <div className="account-input-wrap">
              <input
                id="profile-password"
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 10 characters, with a letter and a number"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={savingPassword}
                autoComplete="new-password"
                className="account-input account-input--with-trailing"
              />
              <button
                type="button"
                className="account-input-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                <Icon name="eye" />
              </button>
            </div>
          </div>

          {passwordError && (
            <p className="account-error" role="alert">
              {passwordError}
            </p>
          )}

          <div className="account-form__actions">
            <button
              type="submit"
              className="account-btn account-btn--secondary"
              disabled={savingPassword || !password}
              aria-busy={savingPassword}
            >
              {savingPassword ? "Updating…" : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
