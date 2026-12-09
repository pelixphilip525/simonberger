import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { countries } from "@/lib/countries";
import { Icon } from "@/components/icons";
import { saveAddress, deleteAddress } from "@/app/(site)/account/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Addresses" };

export default async function AddressesPage() {
  const session = await requireUser();
  const addresses = await prisma.address.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="account-overview">
      <header className="account-header">
        <p className="account-header__kicker">
          <span>Account</span>
          <span className="account-header__rule" aria-hidden />
        </p>
        <h1 className="account-header__title">Addresses</h1>
        <p className="account-header__subtitle">Manage delivery destinations for future artwork shipments.</p>
      </header>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Saved Addresses</h2>
        </div>

        {addresses.length === 0 ? (
          <div className="account-empty">
            <span className="account-empty__icon" aria-hidden>
              <Icon name="pin" />
            </span>
            <h3 className="account-empty__title">No saved addresses yet</h3>
            <p className="account-empty__text">Add an address below for future artwork delivery arrangements.</p>
          </div>
        ) : (
          <div className="account-address-grid">
            {addresses.map((address) => (
              <article key={address.id} className="account-address-card">
                <div className="account-address-card__body">
                  <p className="account-address-card__name">{address.fullName}</p>
                  <p className="account-address-card__lines">
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}
                    <br />
                    {address.city}
                    {address.region ? `, ${address.region}` : ""} {address.postal}
                    <br />
                    {address.country}
                  </p>
                  {address.phone && <p className="account-address-card__phone">{address.phone}</p>}
                </div>
                <form action={deleteAddress}>
                  <input type="hidden" name="id" value={address.id} />
                  <button type="submit" className="account-remove-btn">
                    Remove
                  </button>
                </form>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="account-card">
        <div className="account-card__head">
          <h2 className="account-card__title">Add an Address</h2>
        </div>

        <form action={saveAddress} className="account-form">
          <div className="account-form__grid">
            <div className="account-field">
              <label htmlFor="addr-name" className="account-label">
                Full name <span className="account-required" aria-hidden>*</span>
              </label>
              <input id="addr-name" className="account-input" name="fullName" placeholder="Recipient name" required />
            </div>

            <div className="account-field">
              <label htmlFor="addr-phone" className="account-label">
                Phone
              </label>
              <input id="addr-phone" className="account-input" name="phone" placeholder="Optional phone number" />
            </div>

            <div className="account-field account-field--full">
              <label htmlFor="addr-line1" className="account-label">
                Street address <span className="account-required" aria-hidden>*</span>
              </label>
              <input id="addr-line1" className="account-input" name="line1" placeholder="Street and number" required />
            </div>

            <div className="account-field account-field--full">
              <label htmlFor="addr-line2" className="account-label">
                Apartment, suite, etc.
              </label>
              <input id="addr-line2" className="account-input" name="line2" placeholder="Optional" />
            </div>

            <div className="account-field">
              <label htmlFor="addr-city" className="account-label">
                City <span className="account-required" aria-hidden>*</span>
              </label>
              <input id="addr-city" className="account-input" name="city" placeholder="City" required />
            </div>

            <div className="account-field">
              <label htmlFor="addr-region" className="account-label">
                State / Region
              </label>
              <input id="addr-region" className="account-input" name="region" placeholder="Optional" />
            </div>

            <div className="account-field">
              <label htmlFor="addr-postal" className="account-label">
                Postal code
              </label>
              <input id="addr-postal" className="account-input" name="postal" placeholder="Postal code" />
            </div>

            <div className="account-field">
              <label htmlFor="addr-country" className="account-label">
                Country <span className="account-required" aria-hidden>*</span>
              </label>
              <select id="addr-country" className="account-input" name="country" required defaultValue="">
                <option value="">Select country</option>
                {countries.map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="account-form__actions">
            <button type="submit" className="account-btn account-btn--primary">
              Save Address
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
