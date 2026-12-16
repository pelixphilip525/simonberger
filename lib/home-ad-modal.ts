import { PREFERENTIAL_OFFERS } from "@/lib/preferential-offers";

export type HomeAd = {
  id: string;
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

const AD_MEDIA: Record<string, Pick<HomeAd, "icon" | "bannerImage" | "bannerAlt">> = {
  "christmas-exclusive": {
    icon: "gift",
    bannerImage: "/home-ads/christmas.jpg",
    bannerAlt: "Extraordinary Art. Exceptional Christmas.",
  },
  "first-purchase": {
    icon: "shoppingBag",
    bannerImage: "/home-ads/first-purchase.jpg",
    bannerAlt: "Begin Your Collection with Something Extraordinary",
  },
  "second-purchase": {
    icon: "repeat",
    bannerImage: "/home-ads/second-purchase.jpg",
    bannerAlt: "Continue Your Journey of Collecting Art",
  },
  "collect-more": {
    icon: "layers",
    bannerImage: "/home-ads/collect-more.jpg",
    bannerAlt: "The More You Collect, the More You Receive",
  },
  "seven-days": {
    icon: "calendarCheck",
    bannerImage: "/home-ads/seven-days.jpg",
    bannerAlt: "Seven Days. One Exceptional Reward.",
  },
  "art-ambassador": {
    icon: "handshake",
    bannerImage: "/home-ads/art-ambassador.jpg",
    bannerAlt: "Share Your Passion. Unlock Exceptional Benefits.",
  },
};

/** Configurable homepage advertisements. Edit this list to change the modal. */
export const HOME_ADS: HomeAd[] = PREFERENTIAL_OFFERS.map((offer) => ({
  id: offer.id,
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
