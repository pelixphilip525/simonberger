export type PreferentialOffer = {
  id: string;
  promotionType: string;
  title: string;
  description: string;
  buttonText: string;
  href: string;
  guestButtonText?: string;
  guestHref?: string;
};

/** Public acquisition offers, in the order shown on the preferential conditions page. */
export const PREFERENTIAL_OFFERS: PreferentialOffer[] = [
  {
    id: "christmas-exclusive",
    promotionType: "CHRISTMAS_ACQUISITION",
    title: "Extraordinary Art. Exceptional Christmas.",
    description:
      "Celebrate the festive season with up to 40% off selected original glass artworks. Discover a meaningful gift for someone special or bring an extraordinary artistic expression into your own space. Take advantage of this limited-time opportunity to acquire a remarkable work of art at an exceptional price.",
    buttonText: "View selected artworks",
    href: "/works",
  },
  {
    id: "first-purchase",
    promotionType: "FIRST_ACQUISITION",
    title: "Begin Your Collection with Something Extraordinary",
    description:
      "Enjoy 30% off your first eligible purchase, together with complimentary shipping. Discover the remarkable beauty of Simon Berger's glass artworks and experience the pleasure of owning an original piece. Your journey into contemporary glass art begins with an exceptional welcome.",
    buttonText: "Explore the collection",
    href: "/works",
  },
  {
    id: "second-purchase",
    promotionType: "SECOND_ACQUISITION",
    title: "Continue Your Journey of Collecting Art",
    description:
      "Enjoy 15% off your second eligible purchase within 60 days of your first acquisition. Expand your personal collection with another distinctive artwork that complements your space and artistic taste. Let your appreciation for glass art grow into something even more meaningful.",
    buttonText: "Explore the collection",
    href: "/works",
  },
  {
    id: "collect-more",
    promotionType: "MULTI_ARTWORK_ACQUISITION",
    title: "The More You Collect, the More You Receive",
    description:
      "Acquire two or more eligible artworks to enjoy complimentary call reservations, approved customization fee waivers and priority delivery consideration. Purchase three or more eligible artworks to unlock a 10% collection discount alongside these additional privileges. Build your own remarkable collection with greater creative freedom and exceptional purchasing value.",
    buttonText: "Browse artworks",
    href: "/works",
  },
  {
    id: "seven-days",
    promotionType: "SEVEN_DAY_CHECKIN",
    title: "Seven Days. One Exceptional Reward.",
    description:
      "Visit our website while signed in for seven consecutive days to unlock a 5% discount on eligible artworks. Enjoy your special acquisition reward exclusively on the seventh day. Whether you use your discount or not, you can begin another seven-day journey to earn the reward again.",
    buttonText: "View my benefits",
    href: "/account/benefits",
    guestButtonText: "Sign in",
    guestHref: "/login?next=/account/benefits",
  },
  {
    id: "art-ambassador",
    promotionType: "ART_AMBASSADOR",
    title: "Share Your Passion. Unlock Exceptional Benefits.",
    description:
      "Introduce others to the extraordinary world of Simon Berger's glass art and help connect new collectors with our studio. Through genuine referrals, purchases, call reservations and commission orders, you can qualify for an exclusive 10% acquisition discount, subject to studio approval. Share your passion for contemporary art and be rewarded for your meaningful contribution.",
    buttonText: "Contact the studio",
    href: "/contact",
  },
];

export const PREFERENTIAL_OFFER_BY_TYPE = Object.fromEntries(
  PREFERENTIAL_OFFERS.map((offer) => [offer.promotionType, offer]),
) as Record<string, PreferentialOffer>;

export function offerAction(offer: PreferentialOffer, signedIn: boolean) {
  if (!signedIn && offer.guestHref) {
    return {
      href: offer.guestHref,
      buttonText: offer.guestButtonText || offer.buttonText,
    };
  }
  return { href: offer.href, buttonText: offer.buttonText };
}
