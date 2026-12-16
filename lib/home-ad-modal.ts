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
    id: "christmas-exclusive",
    title: "Christmas Exclusive",
    icon: "gift",
    bannerImage: "/media/archive/WORKS/Jupiter_portrait_crop.jpg",
    bannerAlt: "Jupiter, a glass portrait formed by fractured laminated glass",
    description:
      "A seasonal invitation to selected works from the studio archive — original glass portraits, ready to be collected.",
    buttonText: "Explore selected works",
    href: "/works",
  },
  {
    id: "first-acquisition",
    title: "First Acquisition",
    icon: "shoppingBag",
    bannerImage: "/media/archive/WORKS/catalogue/portrait-de-femme.jpg",
    bannerAlt: "Portrait de femme, a glass portrait",
    description:
      "Begin a collection with an original work. The studio guides each first acquisition with clear pricing, crating, and delivery.",
    buttonText: "View the collection",
    href: "/works",
  },
  {
    id: "custom-commission",
    title: "Custom Commission",
    icon: "pen",
    bannerImage: "/videos/hero-poster.png",
    bannerAlt: "A framed glass portrait hanging on a sunlit wall",
    description:
      "Transform a photograph, memory, or person into an original glass portrait developed from your own story.",
    buttonText: "Start a commission",
    href: "/commissions/new",
  },
  {
    id: "selected-works",
    title: "Selected Works",
    icon: "image",
    bannerImage: "/media/archive/WORKS/catalogue/femme-sans-bracelet.jpg",
    bannerAlt: "Femme sans bracelet, a glass portrait",
    description:
      "Discover featured portraits and sculptural works, each formed by controlled impact on laminated glass.",
    buttonText: "Browse selected works",
    href: "/works",
  },
  {
    id: "curated-collections",
    title: "Curated Collections",
    icon: "layers",
    bannerImage: "/media/archive/WORKS/NOA_Simon-Berger_Tower_150-50-20cm_%C2%A9Joerg-Haefeli_web.jpg",
    bannerAlt: "Tower, a glass panel from the studio archive",
    description:
      "Explore portraits, sculptures, installations, and limited works grouped by the language of each collection.",
    buttonText: "View collections",
    href: "/collections",
  },
  {
    id: "acquisition-benefits",
    title: "Collector Privileges",
    icon: "sparkles",
    bannerImage: "/media/archive/WORKS/catalogue/m-eugene-carriere.jpg",
    bannerAlt: "M. Eugène Carrière, a glass portrait",
    description:
      "Thoughtfully considered acquisition benefits for collectors — designed to bring extraordinary glass works closer.",
    buttonText: "See acquisition benefits",
    href: "/acquisition-benefits",
  },
];

export const HOME_AD_DISMISS_KEY = "sb_home_ad_dismiss_date";
export const HOME_AD_DELAY_MS = 2000;
