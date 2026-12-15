import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Checkout" };

/** Address checkout is retired — pay from the shopping bag with balance or wallet. */
export default function CheckoutPage() {
  redirect("/cart");
}
