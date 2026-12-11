import { aboutImages } from "@/lib/archive";
import { mediaUrl } from "@/lib/files";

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
  const images = aboutImages();

  return [
    {
      id: "the-artist",
      category: "01 · THE ARTIST",
      title: "Meet Simon Berger",
      description: "An introduction to the artist, his vision and distinctive artistic language.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary.mp4",
      poster: images.portrait.src,
      posterAlt: "Simon Berger in his studio",
      posterPosition: "center 22%",
    },
    {
      id: "the-process",
      category: "02 · THE PROCESS",
      title: "From Impact to Image",
      description: "Discover how controlled fractures transform glass into expressive works of art.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(1).mp4",
      poster: images.materiality.src,
      posterAlt: "Simon Berger working with glass in the studio",
      posterPosition: "center",
    },
    {
      id: "the-artworks",
      category: "03 · THE ARTWORKS",
      title: "Beyond the Surface",
      description: "Explore the relationship between fractured glass, light and human perception.",
      src: "/videos/Simon%20Berger%20Swiss%20Contemporary%20Artist%20NOA%20contemporary%20(2).mp4",
      poster: mediaUrl("archive/WORKS/Jupiter_web.jpg"),
      posterAlt: "Fractured glass artwork by Simon Berger",
      posterPosition: "center",
    },
  ];
}
