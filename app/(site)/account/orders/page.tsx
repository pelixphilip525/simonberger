import { redirect } from "next/navigation";

/** User Orders hub removed — purchases are confirmed on the checkout page. */
export default function OrdersPageRedirect() {
  redirect("/account");
}
