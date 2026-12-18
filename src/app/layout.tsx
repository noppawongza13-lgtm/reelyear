import type { Metadata, Viewport } from "next";
import {
  Instrument_Serif,
  Plus_Jakarta_Sans,
  IBM_Plex_Mono,
  IBM_Plex_Sans_Thai,
  Noto_Serif_Thai,
  Cormorant_Garamond,
  Inter,
} from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/context";

const instrumentSerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600", "700"],
});

const ibmPlexSansThai = IBM_Plex_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

const notoSerifThai = Noto_Serif_Thai({
  variable: "--font-thai-display",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cyrillic-display",
  subsets: ["cyrillic", "latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const interCyrillic = Inter({
  variable: "--font-cyrillic-sans",
  subsets: ["cyrillic", "latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

export const viewport: Viewport = {
  themeColor: "#0E0F12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://reelyear.app");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "ReelYear — Your Year in Film",
  description:
    "Turn your Letterboxd diary into a 35mm cinema recap. Paste your link or drop your export ZIP — 100% local & private.",
  openGraph: {
    title: "ReelYear — Your Year in Film",
    description:
      "Turn your Letterboxd diary into a 35mm cinema recap — ratings, genres, cinema passport, directors & shareable ticket stubs.",
    type: "website",
    siteName: "ReelYear",
  },
  twitter: {
    card: "summary_large_image",
    title: "ReelYear — Your Year in Film",
    description:
      "Turn your Letterboxd diary into a 35mm cinema recap with shareable ticket stubs & 35mm film strips.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable} ${ibmPlexSansThai.variable} ${notoSerifThai.variable} ${cormorantGaramond.variable} ${interCyrillic.variable} h-full dark`}
    >
      <body className="min-h-full bg-[#0E0F12] text-[#F2ECE1] antialiased selection:bg-[#FF8000] selection:text-[#0E0F12]">
        <div className="film-grain pointer-events-none fixed inset-0 z-50 opacity-[0.045]" aria-hidden="true" />
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
