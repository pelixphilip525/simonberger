export type ArtistFilm = {
  id: string;
  category: string;
  title: string;
  description: string;
  /** MP4 source (Safari / fallback). */
  src: string;
  /** Optional WebM source — preferred when the browser supports it. */
  srcWebm?: string;
  poster: string;
  posterAlt: string;
  posterPosition?: string;
  duration?: string;
};

/** Home — longer exhibition / performance films */
export function getHomeArtistFilms(): ArtistFilm[] {
  return [
    {
      id: "live-creation",
      category: "01 · LIVE CREATION",
      title: "Beauty in Destruction — Live Demonstration",
      description:
        "Filmed during Simon Berger’s Beauty in Destruction solo exhibition at West Chelsea Contemporary in Austin, this demonstration follows the artist as he strikes tempered laminated glass with a hammer. Each controlled impact builds light, shadow and contour until a portrait emerges from the fractures — destruction becoming the instrument of creation before a live audience.",
      // Hosted on GitHub Releases (file exceeds GitHub's 100MB git limit). No WebM twin published yet.
      src: "https://github.com/pelixphilip525/simonberger/releases/download/v1.0.0/film-live-creation.mp4",
      poster: "/videos/film-01-poster.webp",
      posterAlt: "Simon Berger hammering laminated glass during the Beauty in Destruction live demonstration",
      posterPosition: "center 38%",
      duration: "5:46",
    },
    {
      id: "artistic-performance",
      category: "02 · ARTISTIC PERFORMANCE",
      title: "Artglass at Mazel Galerie",
      description:
        "At Mazel Galerie in Brussels, Berger performs with Artglass so the glass itself becomes the artwork. In this short performance film, the roles of support and image reverse: anti-reflective Artglass is struck, cracked and transformed into a living portrait in front of the gallery audience.",
      src: "/videos/film-mazel-gallery.mp4",
      srcWebm: "/videos/film-mazel-gallery.webm",
      poster: "/videos/film-02-poster.webp",
      posterAlt: "Title card and performance of Simon Berger with Artglass at Mazel Galerie, Brussels",
      posterPosition: "center 45%",
      duration: "0:55",
    },
    {
      id: "exhibition-events",
      category: "03 · EXHIBITIONS",
      title: "Fracture, Light and Presence",
      description:
        "A closer study of Berger’s finished surfaces and exhibition presence. Moving from dense networks of cracks to the completed glass portrait in the gallery, the film shows how impact, light and viewpoint continually reshape what the viewer sees — presence held in shattered glass.",
      src: "/videos/film-simon-berger.mp4",
      srcWebm: "/videos/film-simon-berger.webm",
      poster: "/videos/film-03-poster.webp",
      posterAlt: "Simon Berger working on a glass portrait in the studio",
      posterPosition: "center 40%",
      duration: "6:02",
    },
  ];
}

/** About — original short NOA contemporary studio films */
export function getAboutArtistFilms(): ArtistFilm[] {
  return [
    {
      id: "about-live-creation",
      category: "01 · LIVE CREATION",
      title: "A Portrait Takes Form",
      description:
        "Witness a portrait emerge through controlled impacts as Simon Berger transforms glass before a live audience.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary.mp4",
      srcWebm: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary.webm",
      poster: "/videos/about-01-poster.webp",
      posterAlt: "Simon Berger working on a framed glass portrait during a live creation",
      posterPosition: "center 38%",
      duration: "0:13",
    },
    {
      id: "about-artistic-performance",
      category: "02 · ARTISTIC PERFORMANCE",
      title: "Art Before an Audience",
      description:
        "Experience the energy of a live gallery performance, where artistic creation becomes a shared encounter.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(1).mp4",
      srcWebm: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(1).webm",
      poster: "/videos/about-02-poster.webp",
      posterAlt: "Overhead view of Simon Berger performing live in a gallery surrounded by visitors",
      posterPosition: "center 45%",
      duration: "0:16",
    },
    {
      id: "about-exhibition-events",
      category: "03 · EXHIBITION & EVENTS",
      title: "The Persistence of Presence",
      description:
        "Explore a moment of live creation, exhibition and dialogue between the artist, his works and the public.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(2).mp4",
      srcWebm: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(2).webm",
      poster: "/videos/about-03-poster.webp",
      posterAlt: "Completed fractured glass portrait on display in an exhibition space",
      posterPosition: "center 42%",
      duration: "0:28",
    },
  ];
}

/**
 * Process — the five films that fit under GitHub’s size limit (excludes the 161MB
 * live-creation film, which stays on Home via GitHub Releases).
 */
export function getProcessArtistFilms(): ArtistFilm[] {
  const home = getHomeArtistFilms().filter((film) => film.id !== "live-creation");
  const about = getAboutArtistFilms();
  return [...home, ...about];
}

/** @deprecated Prefer getHomeArtistFilms / getAboutArtistFilms / getProcessArtistFilms */
export function getArtistFilms(): ArtistFilm[] {
  return getHomeArtistFilms();
}
