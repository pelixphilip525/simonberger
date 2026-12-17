export type BenefitTheme = {
  icon: string;
  iconBg: string;
  iconColor: string;
  pillBg: string;
  pillColor: string;
  wash: string;
};

export type BenefitCardConfig = {
  promotionType: string;
  kind: "featured" | "secondary";
  title: string;
  titleLines?: string[];
  description: string;
  image: string;
  imageAlt: string;
  theme: BenefitTheme;
  actionLabel?: string;
  guestActionLabel?: string;
};

const FEATURED: BenefitCardConfig[] = [
  {
    promotionType: "CHRISTMAS_ACQUISITION",
    kind: "featured",
    title: "Extraordinary Art. Exceptional Christmas.",
    titleLines: ["Extraordinary Art.", "Exceptional", "Christmas."],
    description:
      "Enjoy up to 40% off selected glass artworks this Christmas. Discover a meaningful gift or bring an extraordinary artistic expression into your own space.",
    image: "/acquisition-benefits/01-christmas.webp",
    imageAlt: "Vulcanus, a black-framed glass portrait, presented with a restrained festive gift",
    actionLabel: "Explore selected works",
    theme: {
      icon: "gift",
      iconBg: "#FDE9DC",
      iconColor: "#9A4824",
      pillBg: "#FCE3D5",
      pillColor: "#8B3918",
      wash: "#F4DFD3",
    },
  },
  {
    promotionType: "FIRST_ACQUISITION",
    kind: "featured",
    title: "Begin Your Collection with Something Extraordinary.",
    titleLines: ["Begin Your", "Collection with", "Something", "Extraordinary."],
    description:
      "Enjoy 30% off your first eligible purchase, together with complimentary shipping. Begin your collection with an extraordinary original glass artwork.",
    image: "/acquisition-benefits/02-first-purchase.webp",
    imageAlt: "Jupiter, a black-framed glass portrait in a bright gallery setting",
    actionLabel: "Explore the collection",
    theme: {
      icon: "shoppingBag",
      iconBg: "#E5EFF4",
      iconColor: "#35657B",
      pillBg: "#E2EBF5",
      pillColor: "#174C70",
      wash: "#DFEAF0",
    },
  },
  {
    promotionType: "SECOND_ACQUISITION",
    kind: "featured",
    title: "Continue Your Journey of Collecting Art.",
    titleLines: ["Continue Your", "Journey of", "Collecting Art."],
    description:
      "Enjoy 15% off your second eligible purchase within 60 days of your first acquisition. Continue developing your personal collection with another distinctive artwork.",
    image: "/acquisition-benefits/03-second-purchase.webp",
    imageAlt: "Two original glass portraits displayed together",
    actionLabel: "Explore the collection",
    theme: {
      icon: "repeat",
      iconBg: "#E6F1EA",
      iconColor: "#39735A",
      pillBg: "#E0EFE5",
      pillColor: "#276247",
      wash: "#E8EFE8",
    },
  },
  {
    promotionType: "MULTI_ARTWORK_ACQUISITION",
    kind: "featured",
    title: "The More You Collect, the More You Receive.",
    titleLines: ["The More You", "Collect, the More", "You Receive."],
    description:
      "Purchase two or more eligible artworks to receive complimentary call reservations, approved customization fee waivers, and priority delivery consideration. Purchase three or more to unlock an additional 10% collection discount.",
    image: "/acquisition-benefits/04-collect-more.webp",
    imageAlt: "Three original glass portraits arranged as a growing collection",
    actionLabel: "Browse works",
    theme: {
      icon: "layers",
      iconBg: "#FCEDD9",
      iconColor: "#946222",
      pillBg: "#F8E9D3",
      pillColor: "#805019",
      wash: "#EEE5D7",
    },
  },
  {
    promotionType: "SEVEN_DAY_CHECKIN",
    kind: "featured",
    title: "Seven Days. One Exceptional Reward.",
    titleLines: ["Seven Days.", "One Exceptional", "Reward."],
    description:
      "Visit our website while signed in for seven consecutive days to unlock a 5% discount on eligible artworks on the seventh day. Begin another seven-day cycle to earn the reward again.",
    image: "/acquisition-benefits/05-seven-days.webp",
    imageAlt: "A desk calendar showing 7 beside a turquoise Half-Sphere glass sculpture",
    actionLabel: "View my benefits",
    guestActionLabel: "Sign in to begin",
    theme: {
      icon: "calendarCheck",
      iconBg: "#EEE5F4",
      iconColor: "#75548A",
      pillBg: "#EDE1F2",
      pillColor: "#64457B",
      wash: "#F0E8F3",
    },
  },
  {
    promotionType: "ART_AMBASSADOR",
    kind: "featured",
    title: "Share Your Passion. Unlock Exceptional Benefits.",
    titleLines: ["Share Your Passion.", "Unlock Exceptional", "Benefits."],
    description:
      "Introduce new collectors to Simon Berger's extraordinary glass art. Qualifying referrals, purchases, call reservations, or commission orders may unlock a 10% acquisition discount, subject to studio approval.",
    image: "/acquisition-benefits/06-art-ambassador.webp",
    imageAlt: "Collectors viewing an original glass portrait in a gallery",
    actionLabel: "Contact the studio",
    theme: {
      icon: "users",
      iconBg: "#E5EBF6",
      iconColor: "#47688E",
      pillBg: "#E3EAF7",
      pillColor: "#34567E",
      wash: "#E8EDF5",
    },
  },
];

const SECONDARY: BenefitCardConfig[] = [
  {
    promotionType: "WISHLIST_OFFER",
    kind: "secondary",
    title: "Saved artwork",
    description: "Personalized offers",
    image: "/acquisition-benefits/07-saved-artwork.webp",
    imageAlt: "A phone displaying an original glass portrait",
    theme: {
      icon: "bookmark",
      iconBg: "#EEE5F4",
      iconColor: "#75548A",
      pillBg: "#EDE1F2",
      pillColor: "#64457B",
      wash: "#F3EEF6",
    },
  },
  {
    promotionType: "CURATED_COLLECTION",
    kind: "secondary",
    title: "Curated collection",
    description: "Package offers",
    image: "/acquisition-benefits/08-curated-collection.webp",
    imageAlt: "Three original glass portraits presented as a curated group",
    theme: {
      icon: "layers",
      iconBg: "#E5EFE3",
      iconColor: "#527755",
      pillBg: "#E5EFE3",
      pillColor: "#527755",
      wash: "#E8EFE8",
    },
  },
  {
    promotionType: "CART_RECOVERY",
    kind: "secondary",
    title: "Complete your acquisition",
    titleLines: ["Complete your", "acquisition"],
    description: "5% off",
    image: "/acquisition-benefits/09-complete-acquisition.webp",
    imageAlt: "A tablet displaying the glass portrait Neptune",
    theme: {
      icon: "shoppingCart",
      iconBg: "#F9E9D1",
      iconColor: "#92641F",
      pillBg: "#F9E9D1",
      pillColor: "#92641F",
      wash: "#F4EDE3",
    },
  },
  {
    promotionType: "BIRTHDAY_PRIVILEGE",
    kind: "secondary",
    title: "Celebrate with art",
    description: "10% birthday benefit",
    image: "/acquisition-benefits/10-celebrate-with-art.webp",
    imageAlt: "An original glass portrait with a candle and ribbon",
    theme: {
      icon: "cake",
      iconBg: "#FCE3D5",
      iconColor: "#A45230",
      pillBg: "#FCE3D5",
      pillColor: "#A45230",
      wash: "#F6EBE3",
    },
  },
  {
    promotionType: "NEW_RELEASE_PRIVILEGE",
    kind: "secondary",
    title: "New release",
    description: "New release privilege",
    image: "/acquisition-benefits/11-new-release.webp",
    imageAlt: "A turquoise Tower glass sculpture",
    theme: {
      icon: "megaphone",
      iconBg: "#EEE5F4",
      iconColor: "#75548A",
      pillBg: "#EDE1F2",
      pillColor: "#64457B",
      wash: "#F1EDF4",
    },
  },
  {
    promotionType: "ARTWORK_RESERVATION",
    kind: "secondary",
    title: "Reserve this artwork",
    description: "48-hour reservation",
    image: "/acquisition-benefits/12-reserve-artwork.webp",
    imageAlt: "A turquoise Half-Sphere glass sculpture on a gallery pedestal",
    theme: {
      icon: "tag",
      iconBg: "#E1EDE5",
      iconColor: "#3A7461",
      pillBg: "#E1EDE5",
      pillColor: "#3A7461",
      wash: "#EAF3EE",
    },
  },
  {
    promotionType: "COMMISSION_UPGRADE",
    kind: "secondary",
    title: "Customization upgrade",
    titleLines: ["Customization", "upgrade"],
    description: "Eligible upgrade",
    image: "/acquisition-benefits/13-customization-upgrade.webp",
    imageAlt: "Detail of layered turquoise glass beside a dark frame",
    theme: {
      icon: "slidersHorizontal",
      iconBg: "#F9E9D1",
      iconColor: "#92641F",
      pillBg: "#F9E9D1",
      pillColor: "#92641F",
      wash: "#F3EEE6",
    },
  },
  {
    promotionType: "ARTWORK_COMMISSION_PRIVILEGE",
    kind: "secondary",
    title: "Commission privilege",
    description: "Eligible commission offer",
    image: "/acquisition-benefits/14-commission-privilege.webp",
    imageAlt: "Hands holding a print of an original fractured-glass portrait",
    theme: {
      icon: "palette",
      iconBg: "#EEE5F4",
      iconColor: "#75548A",
      pillBg: "#EEE5F4",
      pillColor: "#75548A",
      wash: "#F3EEF6",
    },
  },
];

export const BENEFIT_CARD_CONFIG = [...FEATURED, ...SECONDARY];

export const BENEFIT_CARD_BY_TYPE = Object.fromEntries(
  BENEFIT_CARD_CONFIG.map((card) => [card.promotionType, card]),
) as Record<string, BenefitCardConfig>;

export function benefitStatusLabel(effective: string, stored: string) {
  if (effective === "ACTIVE") return { key: "available", label: "Available" };
  if (stored === "PAUSED" || effective === "PAUSED") return { key: "paused", label: "Paused" };
  return { key: "soon", label: "Coming soon" };
}

export function benefitDiscountLabel(
  promotionType: string,
  discountType: string,
  discountValue: number,
  complimentaryShipping = false,
) {
  if (discountType !== "PERCENT" || discountValue <= 0) return null;
  if (promotionType === "CHRISTMAS_ACQUISITION") {
    return { lead: "Up to", value: `${discountValue}%`, suffix: "OFF" };
  }
  if (promotionType === "FIRST_ACQUISITION") {
    return {
      value: `${discountValue}%`,
      suffix: complimentaryShipping ? "OFF + Free Shipping" : "OFF",
    };
  }
  if (promotionType === "MULTI_ARTWORK_ACQUISITION") {
    return { value: `${discountValue}%`, suffix: "OFF (3+ Artworks)" };
  }
  return { value: `${discountValue}%`, suffix: "OFF" };
}

export function featuredBenefitDescription(
  promotionType: string,
  discountValue: number,
  fallback: string,
  complimentaryShipping = false,
) {
  if (discountValue <= 0) return fallback;
  if (promotionType === "CHRISTMAS_ACQUISITION") {
    return `Enjoy up to ${discountValue}% off selected glass artworks this Christmas.`;
  }
  if (promotionType === "FIRST_ACQUISITION") {
    return complimentaryShipping
      ? `Enjoy ${discountValue}% off your first eligible purchase with complimentary shipping.`
      : `Enjoy ${discountValue}% off your first eligible purchase.`;
  }
  if (promotionType === "SECOND_ACQUISITION") {
    return `Enjoy ${discountValue}% off your second eligible purchase within 60 days.`;
  }
  if (promotionType === "MULTI_ARTWORK_ACQUISITION") {
    return `Two or more eligible works: complimentary calls, approved customization fee waivers and priority delivery consideration. Three or more: ${discountValue}% off.`;
  }
  if (promotionType === "SEVEN_DAY_CHECKIN") {
    return `Visit while signed in for seven consecutive days to enjoy ${discountValue}% off on day seven. Begin again to earn another reward.`;
  }
  if (promotionType === "ART_AMBASSADOR") {
    return `Qualifying referrals and orders can earn a ${discountValue}% discount, subject to studio approval.`;
  }
  return fallback;
}

export function secondaryBenefitLabel(
  promotionType: string,
  statusKey: string,
  discountType: string,
  discountValue: number,
  fallback: string,
) {
  if (promotionType === "NEW_RELEASE_PRIVILEGE") {
    if (statusKey === "paused") return "Paused";
    if (discountType === "PERCENT" && discountValue > 0) return `Up to ${discountValue}% OFF`;
    return "New release privilege";
  }
  if (promotionType === "CART_RECOVERY" && discountType === "PERCENT" && discountValue > 0) {
    return `${discountValue}% OFF`;
  }
  if (promotionType === "BIRTHDAY_PRIVILEGE" && discountType === "PERCENT" && discountValue > 0) {
    return `${discountValue}% birthday benefit`;
  }
  return fallback;
}
