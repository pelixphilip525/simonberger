import { PREFERENTIAL_OFFERS } from "@/lib/preferential-offers";

export type HomeAd = {
  id: string;
  menuTitle: string;
  title: string;
  icon: string;
  bannerImage: string;
  bannerAlt: string;
  description: string;
  buttonText: string;
  href: string;
  guestButtonText?: string;
  guestHref?: string;
};

/** Sidebar labels stay short. The panel uses the full offer title and description. */
const AD_MENU_TITLES: Record<string, string> = {
  "christmas-exclusive": "Christmas Exclusive",
  "first-purchase": "First Purchase",
  "second-purchase": "Second Purchase",
  "collect-more": "Collect More",
  "seven-days": "Seven Days of Art",
  "art-ambassador": "Art Ambassador",
};

const AD_MEDIA: Record<string, Pick<HomeAd, "icon" | "bannerImage" | "bannerAlt">> = {
  "christmas-exclusive": {
    icon: "gift",
    bannerImage: "/home-ads/christmas.webp",
    bannerAlt: "Extraordinary Art. Exceptional Christmas.",
  },
  "first-purchase": {
    icon: "shoppingBag",
    bannerImage: "/home-ads/first-purchase.webp",
    bannerAlt: "Begin Your Collection with Something Extraordinary",
  },
  "second-purchase": {
    icon: "repeat",
    bannerImage: "/home-ads/second-purchase.webp",
    bannerAlt: "Continue Your Journey of Collecting Art",
  },
  "collect-more": {
    icon: "layers",
    bannerImage: "/home-ads/collect-more.webp",
    bannerAlt: "The More You Collect, the More You Receive",
  },
  "seven-days": {
    icon: "calendarCheck",
    bannerImage: "/home-ads/seven-days.webp",
    bannerAlt: "Seven Days. One Exceptional Reward.",
  },
  "art-ambassador": {
    icon: "handshake",
    bannerImage: "/home-ads/art-ambassador.webp",
    bannerAlt: "Share Your Passion. Unlock Exceptional Benefits.",
  },
};

/** Configurable homepage advertisements. Edit this list to change the modal. */
export const HOME_ADS: HomeAd[] = PREFERENTIAL_OFFERS.map((offer) => ({
  id: offer.id,
  menuTitle: AD_MENU_TITLES[offer.id] || offer.title,
  title: offer.title,
  description: offer.description,
  buttonText: offer.buttonText,
  href: offer.href,
  guestButtonText: offer.guestButtonText,
  guestHref: offer.guestHref,
  ...AD_MEDIA[offer.id],
}));

export const HOME_AD_DISMISS_KEY = "sb_home_ad_dismiss_date";
export const HOME_AD_DELAY_MS = 2000;
