export type ArtistFilm = {
  id: string;
  category: string;
  title: string;
  description: string;
  src: string;
  poster: string;
  posterAlt: string;
  posterPosition?: string;
  duration?: string;
};

export function getArtistFilms(): ArtistFilm[] {
  return [
    {
      id: "live-creation",
      category: "01 · LIVE CREATION",
      title: "A Portrait Takes Form",
      description:
        "Witness a portrait emerge through controlled impacts as Simon Berger transforms glass before a live audience.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary.mp4",
      poster: "/videos/film-01-poster.jpg",
      posterAlt: "Simon Berger working on a framed glass portrait during a live creation",
      posterPosition: "center 38%",
      duration: "0:13",
    },
    {
      id: "artistic-performance",
      category: "02 · ARTISTIC PERFORMANCE",
      title: "Art Before an Audience",
      description:
        "Experience the energy of a live gallery performance, where artistic creation becomes a shared encounter.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(1).mp4",
      poster: "/videos/film-02-poster.jpg",
      posterAlt: "Overhead view of Simon Berger performing live in a gallery surrounded by visitors",
      posterPosition: "center 45%",
      duration: "0:16",
    },
    {
      id: "exhibition-events",
      category: "03 · EXHIBITION & EVENTS",
      title: "The Persistence of Presence",
      description:
        "Explore a moment of live creation, exhibition and dialogue between the artist, his works and the public.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(2).mp4",
      poster: "/videos/film-03-poster.jpg",
      posterAlt: "Completed fractured glass portrait on display in an exhibition space",
      posterPosition: "center 42%",
      duration: "0:28",
    },
  ];
}
