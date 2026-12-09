import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { CheckoutForm } from "@/components/checkout-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const session = await getSession();
  const [methods, addresses] = await Promise.all([
    prisma.shippingMethod.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    session ? prisma.address.findMany({ where: { userId: session.id } }) : Promise.resolve([]),
  ]);
  const user = session
    ? { id: session.id, email: session.email, name: session.name, role: session.role, phone: session.phone, emailVerified: session.emailVerified }
    : null;
  return (
    <div className="mx-auto max-w-page px-page-x py-12">
      <h1 className="mb-8 font-serif text-5xl">Checkout</h1>
      <CheckoutForm methods={methods} user={user} addresses={addresses} />
    </div>
  );
}
