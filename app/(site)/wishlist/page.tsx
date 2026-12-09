import Link from "next/link";
import { Icon } from "@/components/icons";
import { WishlistView } from "@/components/wishlist-view";

export const metadata = {
  title: "Wishlist",
  description: "Your personal collection of saved Simon Berger glass artworks.",
};

export default function WishlistPage() {
  return (
    <div className="wishlist-page page-shell">
      <nav className="wishlist-breadcrumb" aria-label="Breadcrumb">
        <ol className="wishlist-breadcrumb__list">
          <li>
            <Link href="/" className="wishlist-breadcrumb__link">
              Home
            </Link>
          </li>
          <li className="wishlist-breadcrumb__sep" aria-hidden>
            <Icon name="chevronRight" />
          </li>
          <li>
            <span className="wishlist-breadcrumb__current" aria-current="page">
              Wishlist
            </span>
          </li>
        </ol>
      </nav>

      <header className="wishlist-hero">
        <p className="wishlist-hero__kicker">
          <span>Your Collection</span>
          <span className="wishlist-hero__rule" aria-hidden />
        </p>
        <h1 className="wishlist-hero__title">My Wishlist</h1>
        <p className="wishlist-hero__lede">A personal collection of works that speak to you.</p>
        <p className="wishlist-hero__desc">
          Save the artworks that inspire you, revisit your favorites, and explore the possibility of making them part of
          your collection.
        </p>
      </header>

      <WishlistView />
    </div>
  );
}
