export type HomeAd = {
  id: string;
  title: string;
  icon: string;
  bannerImage: string;
  bannerAlt: string;
  description: string;
  buttonText: string;
  href: string;
};

/** Configurable homepage advertisements. Edit this list to change the modal. */
export const HOME_ADS: HomeAd[] = [
  {
    id: "seven-days",
    title: "Seven Days of Art",
    icon: "calendarCheck",
    bannerImage: "/home-ads/seven-days.jpg",
    bannerAlt: "Visit for 7 consecutive days to unlock 5% off, valid on day 7",
    description:
      "Return for seven consecutive days and unlock 5% off, valid on day 7. A new streak can be completed to earn the reward again.",
    buttonText: "See the streak reward",
    href: "/acquisition-benefits",
  },
  {
    id: "first-purchase",
    title: "First Purchase",
    icon: "shoppingBag",
    bannerImage: "/home-ads/first-purchase.jpg",
    bannerAlt: "30% off and free shipping on your first eligible purchase",
    description:
      "Your first eligible purchase includes 30% off and complimentary shipping, carefully crated for delivery.",
    buttonText: "Explore the collection",
    href: "/works",
  },
  {
    id: "art-ambassador",
    title: "Art Ambassador",
    icon: "handshake",
    bannerImage: "/home-ads/art-ambassador.jpg",
    bannerAlt: "Earn 10% off by introducing new customers or recommending the studio online",
    description:
      "Introduce new customers through purchases, call reservations, or commission orders, or recommend the studio online. The program is subject to studio approval.",
    buttonText: "View ambassador benefits",
    href: "/acquisition-benefits",
  },
  {
    id: "christmas-exclusive",
    title: "Christmas Exclusive",
    icon: "gift",
    bannerImage: "/home-ads/christmas.jpg",
    bannerAlt: "Up to 40% off selected original glass artworks for Christmas",
    description:
      "Celebrate Christmas with original glass art. Up to 40% off is available on selected artworks.",
    buttonText: "View selected artworks",
    href: "/works",
  },
  {
    id: "second-purchase",
    title: "Second Purchase",
    icon: "repeat",
    bannerImage: "/home-ads/second-purchase.jpg",
    bannerAlt: "15% off your second eligible purchase within 60 days of your first acquisition",
    description:
      "After your first acquisition, a second eligible purchase within 60 days is offered at 15% off.",
    buttonText: "See acquisition benefits",
    href: "/acquisition-benefits",
  },
  {
    id: "collect-more",
    title: "Collect More",
    icon: "layers",
    bannerImage: "/home-ads/collect-more.jpg",
    bannerAlt: "Buy 2 artworks for collector services, or buy 3 or more for 10% off",
    description:
      "Two artworks include a free call reservation, waived eligible customization fees, and priority delivery consideration. Three or more also include 10% off.",
    buttonText: "Browse artworks",
    href: "/works",
  },
];

export const HOME_AD_DISMISS_KEY = "sb_home_ad_dismiss_date";
export const HOME_AD_DELAY_MS = 2000;
