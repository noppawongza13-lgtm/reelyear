import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "URMOVIES — Your Year in Movies",
    short_name: "URMOVIES",
    description:
      "Turn your Letterboxd diary into a shareable cinema recap — ratings, genres, passport, directors & ticket stubs.",
    start_url: "/",
    display: "standalone",
    background_color: "#0E0F12",
    theme_color: "#0E0F12",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
