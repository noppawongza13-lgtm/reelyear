import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ReelYear — Your Year in Film",
    short_name: "ReelYear",
    description:
      "Turn your Letterboxd diary into a 35mm cinema recap — ratings, genres, cinema passport, directors & shareable ticket stubs.",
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
