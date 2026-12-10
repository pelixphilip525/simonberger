import { CartView } from "@/components/cart-view";

export const metadata = {
  title: "My Shopping Bag",
  description: "Review your selected Simon Berger glass artworks before proceeding with your acquisition.",
};

export default function CartPage() {
  return (
    <section className="min-h-[70vh] bg-[#F5F0EB]">
      <div className="mx-auto w-full max-w-[1440px] box-border px-4 py-10 sm:px-8 sm:py-12 lg:px-14 lg:py-14">
        <CartView />
      </div>
    </section>
  );
}
