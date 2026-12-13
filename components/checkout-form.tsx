"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, type PublicUser } from "@/lib/client";
import { Button, Field } from "@/components/ui";
import { countries } from "@/lib/countries";
import { formatUsd } from "@/lib/utils";

type Method = { id: string; name: string; description: string; priceCents: number | null };
type Address = { id: string; fullName: string; line1: string; line2: string | null; city: string; region: string | null; postal: string | null; country: string; phone: string | null };

export function CheckoutForm({ methods, user, addresses }: { methods: Method[]; user: PublicUser | null; addresses: Address[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [methodId, setMethodId] = useState(methods[0]?.id || "");
  const key = useMemo(() => crypto.randomUUID(), []);
  const method = methods.find((item) => item.id === methodId);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const addressId = String(form.get("addressId") || "");
    const saved = addresses.find((item) => item.id === addressId);
    const address = saved
      ? saved
      : {
          fullName: form.get("name"),
          line1: form.get("line1"),
          line2: form.get("line2"),
          city: form.get("city"),
          region: form.get("region"),
          postal: form.get("postal"),
          country: form.get("country"),
        };
    try {
      const data = await api<{ reference: string }>("/api/checkout", {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          name: form.get("name"),
          phone: form.get("phone"),
          note: form.get("note"),
          shippingMethodId: methodId,
          idempotencyKey: key,
          address,
        }),
      });
      router.push(`/checkout/confirmation/${data.reference}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Checkout could not be completed.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="space-y-4">
        <Field label="Full name"><input className="field" name="name" required defaultValue={user?.name || ""} /></Field>
        <Field label="Email"><input className="field" type="email" name="email" required defaultValue={user?.email || ""} /></Field>
        <Field label="Phone"><input className="field" name="phone" defaultValue={user?.phone || ""} /></Field>
        {addresses.length > 0 && (
          <Field label="Saved address">
            <select className="field" name="addressId" defaultValue="">
              <option value="">Enter a new address</option>
              {addresses.map((address) => (
                <option key={address.id} value={address.id}>{address.line1}, {address.city}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Address"><input className="field" name="line1" required={!addresses.length} /></Field>
        <Field label="Address line 2"><input className="field" name="line2" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="City"><input className="field" name="city" required={!addresses.length} /></Field>
          <Field label="Region"><input className="field" name="region" /></Field>
          <Field label="Postal code"><input className="field" name="postal" /></Field>
          <Field label="Country">
            <select className="field" name="country" required defaultValue="">
              <option value="">Select</option>
              {countries.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
            </select>
          </Field>
        </div>
        <fieldset className="space-y-3">
          <legend className="label">Delivery</legend>
          {methods.map((item) => (
            <label key={item.id} className={`block border px-4 py-3 text-sm ${methodId === item.id ? "border-teal" : "border-line"}`}>
              <input className="mr-2" type="radio" name="shipping" checked={methodId === item.id} onChange={() => setMethodId(item.id)} />
              <span className="font-medium">{item.name}</span>
              <span className="mt-1 block text-stone">{item.description}</span>
              <span className="mt-1 block">
                {item.priceCents == null
                  ? "Calculated from Switzerland to your country"
                  : formatUsd(item.priceCents)}
              </span>
            </label>
          ))}
        </fieldset>
        <Field label="Note"><textarea className="field min-h-24" name="note" /></Field>
      </div>
      <aside className="h-fit border border-line bg-white p-5">
        <h2 className="font-serif text-3xl">Pay artwork + shipping</h2>
        <p className="mt-3 text-sm leading-relaxed text-stone">
          {method?.priceCents == null
            ? "Shipping is calculated from Switzerland to your delivery country and added to the artwork price. No studio quote or approval is required — you can pay as soon as the total is ready."
            : `Delivery on this method is ${formatUsd(method.priceCents)}. The payable total is artwork + shipping (and any tax). No studio approval is required.`}
        </p>
        <p className="mt-3 text-sm text-stone">Import duties are not included unless noted on the invoice.</p>
        {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
        <Button className="mt-5 w-full" type="submit" loading={loading}>
          Continue to payment
        </Button>
      </aside>
    </form>
  );
}
