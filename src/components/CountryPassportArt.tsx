"use client";

import React, { useEffect, useState } from "react";
import { proxyImg } from "@/lib/image-proxy";

const COUNTRY_CODES: Record<string, { iso2: string; iso3: string }> = {
  "united states": { iso2: "us", iso3: "USA" },
  "united kingdom": { iso2: "gb", iso3: "GBR" },
  japan: { iso2: "jp", iso3: "JPN" },
  "south korea": { iso2: "kr", iso3: "KOR" },
  thailand: { iso2: "th", iso3: "THA" },
  france: { iso2: "fr", iso3: "FRA" },
  canada: { iso2: "ca", iso3: "CAN" },
  germany: { iso2: "de", iso3: "DEU" },
  italy: { iso2: "it", iso3: "ITA" },
  spain: { iso2: "es", iso3: "ESP" },
  poland: { iso2: "pl", iso3: "POL" },
  "hong kong": { iso2: "hk", iso3: "CHN" },
  india: { iso2: "in", iso3: "IND" },
  australia: { iso2: "au", iso3: "AUS" },
  sweden: { iso2: "se", iso3: "SWE" },
  norway: { iso2: "no", iso3: "NOR" },
  denmark: { iso2: "dk", iso3: "DNK" },
  ireland: { iso2: "ie", iso3: "IRL" },
  belgium: { iso2: "be", iso3: "BEL" },
  mexico: { iso2: "mx", iso3: "MEX" },
  brazil: { iso2: "br", iso3: "BRA" },
  taiwan: { iso2: "tw", iso3: "TWN" },
  china: { iso2: "cn", iso3: "CHN" },
  "new zealand": { iso2: "nz", iso3: "NZL" },
  netherlands: { iso2: "nl", iso3: "NLD" },
  iran: { iso2: "ir", iso3: "IRN" },
  finland: { iso2: "fi", iso3: "FIN" },
  switzerland: { iso2: "ch", iso3: "CHE" },
  austria: { iso2: "at", iso3: "AUT" },
  russia: { iso2: "ru", iso3: "RUS" },
  argentina: { iso2: "ar", iso3: "ARG" },
  "czech republic": { iso2: "cz", iso3: "CZE" },
  portugal: { iso2: "pt", iso3: "PRT" },
  greece: { iso2: "gr", iso3: "GRC" },
  turkey: { iso2: "tr", iso3: "TUR" },
  philippines: { iso2: "ph", iso3: "PHL" },
  indonesia: { iso2: "id", iso3: "IDN" },
  vietnam: { iso2: "vn", iso3: "VNM" },
  singapore: { iso2: "sg", iso3: "MYS" },
  malaysia: { iso2: "my", iso3: "MYS" },
  hungary: { iso2: "hu", iso3: "HUN" },
  romania: { iso2: "ro", iso3: "ROU" },
  israel: { iso2: "il", iso3: "ISR" },
  "south africa": { iso2: "za", iso3: "ZAF" },
  colombia: { iso2: "co", iso3: "COL" },
  chile: { iso2: "cl", iso3: "CHL" },
  iceland: { iso2: "is", iso3: "ISL" },
  ukraine: { iso2: "ua", iso3: "UKR" },
  egypt: { iso2: "eg", iso3: "EGY" },
  morocco: { iso2: "ma", iso3: "MAR" },
  nigeria: { iso2: "ng", iso3: "NGA" },
  "soviet union": { iso2: "ru", iso3: "RUS" },
};

// Keep mainland focus for multi-continent countries so maps sit straight & well-framed
const MAINLAND_BOUNDS: Record<
  string,
  { minLon: number; maxLon: number; minLat: number; maxLat: number }
> = {
  USA: { minLon: -130, maxLon: -65, minLat: 23, maxLat: 51 },
  FRA: { minLon: -6, maxLon: 11, minLat: 41, maxLat: 52 },
  NLD: { minLon: 3, maxLon: 8, minLat: 50, maxLat: 54 },
  PRT: { minLon: -10, maxLon: -6, minLat: 36, maxLat: 43 },
  ESP: { minLon: -10, maxLon: 5, minLat: 35, maxLat: 44 },
  NOR: { minLon: 4, maxLon: 32, minLat: 57, maxLat: 72 },
};

const COUNTRY_BAR_PALETTES: Record<string, string> = {
  "united states": "linear-gradient(90deg, #B22234 0%, #3C3B6E 100%)",
  "united kingdom": "linear-gradient(90deg, #012169 0%, #C8102E 100%)",
  france: "linear-gradient(90deg, #0055A4 0%, #EF4135 100%)",
  germany: "linear-gradient(90deg, #1F2937 0%, #DD0000 55%, #EAB308 100%)",
  canada: "#D80621",
  japan: "#BC002D",
  "south korea": "linear-gradient(90deg, #CD2E3A 0%, #0047A0 100%)",
  thailand: "linear-gradient(90deg, #A51931 0%, #2D2A4A 50%, #A51931 100%)",
  italy: "linear-gradient(90deg, #009246 0%, #CE2B37 100%)",
  spain: "linear-gradient(90deg, #AA151B 0%, #F1BF00 100%)",
  poland: "#DC143C",
  "hong kong": "#DE2910",
  china: "linear-gradient(90deg, #DE2910 0%, #F59E0B 100%)",
  taiwan: "linear-gradient(90deg, #000095 0%, #FE0000 100%)",
  india: "linear-gradient(90deg, #FF9933 0%, #138808 100%)",
  australia: "linear-gradient(90deg, #00008B 0%, #E4002B 100%)",
  "new zealand": "linear-gradient(90deg, #00247D 0%, #CC142B 100%)",
  sweden: "linear-gradient(90deg, #006AA7 0%, #FECC02 100%)",
  norway: "linear-gradient(90deg, #BA0C2F 0%, #00205B 100%)",
  denmark: "#C60C30",
  finland: "#003580",
  ireland: "linear-gradient(90deg, #169B62 0%, #FF883E 100%)",
  belgium: "linear-gradient(90deg, #1F2937 0%, #EAB308 55%, #EF3340 100%)",
  netherlands: "linear-gradient(90deg, #AE1C28 0%, #21468B 100%)",
  switzerland: "#D52B1E",
  austria: "#ED2939",
  mexico: "linear-gradient(90deg, #006847 0%, #CE1126 100%)",
  brazil: "linear-gradient(90deg, #009C3B 0%, #FACC15 100%)",
  argentina: "linear-gradient(90deg, #74ACDF 0%, #F6B40E 100%)",
  chile: "linear-gradient(90deg, #0039A6 0%, #D52B1E 100%)",
  colombia: "linear-gradient(90deg, #EAB308 0%, #003893 55%, #CE1126 100%)",
  portugal: "linear-gradient(90deg, #006600 0%, #FF0000 100%)",
  greece: "#0D5EAF",
  turkey: "#E30A17",
  iran: "linear-gradient(90deg, #239F40 0%, #DA0000 100%)",
  russia: "linear-gradient(90deg, #0039A6 0%, #D52B1E 100%)",
  ukraine: "linear-gradient(90deg, #0057B7 0%, #FFD700 100%)",
  "czech republic": "linear-gradient(90deg, #11457E 0%, #D7141A 100%)",
  hungary: "linear-gradient(90deg, #CE2939 0%, #477050 100%)",
  romania: "linear-gradient(90deg, #002B7F 0%, #FCD116 55%, #CE1126 100%)",
  philippines: "linear-gradient(90deg, #0038A8 0%, #CE1126 100%)",
  indonesia: "#CE1126",
  vietnam: "linear-gradient(90deg, #DA251D 0%, #F59E0B 100%)",
  singapore: "#EF3340",
  malaysia: "linear-gradient(90deg, #010066 0%, #CC0001 100%)",
  "south africa": "linear-gradient(90deg, #007749 0%, #FFB81C 55%, #001489 100%)",
  iceland: "linear-gradient(90deg, #02529C 0%, #DC1E35 100%)",
  israel: "#0038B8",
  egypt: "linear-gradient(90deg, #CE1126 0%, #1F2937 100%)",
  morocco: "linear-gradient(90deg, #C1272D 0%, #006233 100%)",
  nigeria: "#008751",
  "soviet union": "#CC0000",
};

const FALLBACK_BARS = ["#D93829", "#1D4ED8", "#047857", "#C2410C", "#6D28D9", "#475569"];

export function getCountryBarBackground(country: string, fallbackIndex = 0): string {
  const key = country.trim().toLowerCase();
  return COUNTRY_BAR_PALETTES[key] ?? FALLBACK_BARS[fallbackIndex % FALLBACK_BARS.length];
}

export function getCountryIso2(country?: string): string | null {
  if (!country) return null;
  return COUNTRY_CODES[country.trim().toLowerCase()]?.iso2 ?? null;
}

export function getCountryIso3(country?: string): string | null {
  if (!country) return null;
  return COUNTRY_CODES[country.trim().toLowerCase()]?.iso3 ?? null;
}

export function CountryFlag({
  country,
  className = "",
}: {
  country: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const iso2 = getCountryIso2(country);

  if (!iso2 || failed) {
    const code = country
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 2)
      .toUpperCase();
    return (
      <div
        className={`font-mono-tech flex h-[18px] w-[26px] shrink-0 items-center justify-center rounded-[2px] border border-[#141414]/20 bg-[#141414]/8 text-[8px] font-bold text-[#57524A] ${className}`}
      >
        {code || "GL"}
      </div>
    );
  }

  return (
    <div
      className={`relative h-[18px] w-[26px] shrink-0 overflow-hidden rounded-[2px] border border-[#141414]/20 bg-[#e6dfd1] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxyImg(`https://flagcdn.com/w80/${iso2}.png`) ?? `https://flagcdn.com/w80/${iso2}.png`}
        alt={`${country} flag`}
        draggable={false}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover saturate-[0.86] contrast-[0.96]"
      />
    </div>
  );
}

type Ring = Array<[number, number]>;

interface ProjectedGeo {
  d: string;
  viewBox: string;
}

const geoPathCache = new Map<string, ProjectedGeo>();

function extractPolygons(geojson: unknown): Ring[] {
  const rings: Ring[] = [];
  const walk = (node: unknown) => {
    if (!node || typeof node !== "object") return;
    const obj = node as {
      type?: string;
      features?: unknown[];
      geometry?: unknown;
      coordinates?: unknown;
    };
    if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
      obj.features.forEach(walk);
    } else if (obj.type === "Feature" && obj.geometry) {
      walk(obj.geometry);
    } else if (obj.type === "Polygon" && Array.isArray(obj.coordinates)) {
      const outer = obj.coordinates[0];
      if (Array.isArray(outer)) rings.push(outer as Ring);
    } else if (obj.type === "MultiPolygon" && Array.isArray(obj.coordinates)) {
      for (const poly of obj.coordinates) {
        if (Array.isArray(poly) && Array.isArray(poly[0])) {
          rings.push(poly[0] as Ring);
        }
      }
    }
  };
  walk(geojson);
  return rings;
}

function projectToStraightSvg(rings: Ring[], iso3: string): ProjectedGeo | null {
  const bounds = MAINLAND_BOUNDS[iso3];
  let filtered = rings;
  if (bounds) {
    const inside = rings.filter((ring) => {
      const mid = ring[Math.floor(ring.length / 2)] ?? ring[0];
      if (!mid) return false;
      const [lon, lat] = mid;
      return (
        lon >= bounds.minLon &&
        lon <= bounds.maxLon &&
        lat >= bounds.minLat &&
        lat <= bounds.maxLat
      );
    });
    if (inside.length > 0) filtered = inside;
  }

  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  for (const ring of filtered) {
    for (const [lon, lat] of ring) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }
  if (!Number.isFinite(minLon) || maxLon === minLon || maxLat === minLat) return null;

  // Straight North-Up Equirectangular projection with cosine-latitude aspect ratio correction
  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const cosLat = Math.max(0.25, Math.cos(midLatRad));

  const spanX = (maxLon - minLon) * cosLat;
  const spanY = maxLat - minLat;
  const targetH = 260;
  const scale = targetH / spanY;
  const targetW = Math.max(120, Math.round(spanX * scale));

  const pathParts: string[] = [];
  for (const ring of filtered) {
    if (ring.length < 3) continue;
    const cmds = ring.map(([lon, lat], idx) => {
      const x = ((lon - minLon) * cosLat * scale).toFixed(1);
      const y = ((maxLat - lat) * scale).toFixed(1);
      return `${idx === 0 ? "M" : "L"}${x},${y}`;
    });
    pathParts.push(`${cmds.join(" ")} Z`);
  }

  return {
    d: pathParts.join(" "),
    viewBox: `-8 -8 ${targetW + 16} ${targetH + 16}`,
  };
}

/**
 * Real Natural Earth GeoJSON map of the user's #1 most-watched country,
 * projected straight North-Up (zero tilt/slant) and cropped tastefully on the right.
 */
export function CountrySilhouetteWatermark({ country }: { country?: string }) {
  const iso3 = getCountryIso3(country);
  const cachedGeo = iso3 ? geoPathCache.get(iso3) ?? null : null;
  const [fetched, setFetched] = useState<{ iso3: string; geo: ProjectedGeo } | null>(null);
  const geo = cachedGeo ?? (fetched && fetched.iso3 === iso3 ? fetched.geo : null);

  useEffect(() => {
    if (!iso3 || geoPathCache.has(iso3)) return;
    let cancelled = false;
    fetch(`https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries/${iso3}.geo.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const projected = projectToStraightSvg(extractPolygons(data), iso3);
        if (projected) {
          geoPathCache.set(iso3, projected);
          setFetched({ iso3, geo: projected });
        }
      })
      .catch(() => {
        // Silently skip watermark if offline
      });
    return () => {
      cancelled = true;
    };
  }, [iso3]);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Subtle straight passport coordinate grid */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #141414 1px, transparent 1px), linear-gradient(to bottom, #141414 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      {geo && (
        <svg
          viewBox={geo.viewBox}
          preserveAspectRatio="xMaxYMid meet"
          className="absolute top-1/2 -right-6 h-[92%] w-auto max-w-[85%] -translate-y-1/2 opacity-[0.085]"
        >
          <path d={geo.d} fill="#141414" stroke="#141414" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}
