import { CartView } from "@/components/cart-view";

export const metadata = { title: "Cart" };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-page px-page-x py-12">
      <h1 className="mb-8 font-serif text-5xl">Cart</h1>
      <CartView />
    </div>
  );
}
