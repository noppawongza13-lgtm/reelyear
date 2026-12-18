import { NextResponse } from "next/server";

interface PersonCredit {
  name: string;
  photoUrl: string | null;
}

interface TmdbEnrichment {
  posterUrl: string | null;
  runtime: number | null;
  genres: string[];
  countries: string[];
  director: string | null;
  directorPhoto: string | null;
  actors: PersonCredit[]; // Male (TMDB gender === 2)
  actresses: PersonCredit[]; // Female (TMDB gender === 1)
  isTheatrical: boolean;
}

const MAX_CACHE_SIZE = 2500;
const MISS_TTL_MS = 10 * 60 * 1000; // 10 minutes negative cache for unknown titles

const memoryCache = new Map<string, TmdbEnrichment>();
const missCache = new Map<string, number>();
const inflightLookups = new Map<string, Promise<TmdbEnrichment | null>>();

function setBoundedCache(key: string, value: TmdbEnrichment) {
  if (memoryCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
  memoryCache.set(key, value);
}

function normalizeTitle(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\u0E00-\u0E7F]+/g, " ")
    .trim();
}

async function fetchTmdbJson<T>(url: string): Promise<T | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (res.status === 429 && attempt === 0) {
        await new Promise((r) => setTimeout(r, 400));
        continue;
      }
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }
  return null;
}

async function lookupTvFallback(
  title: string,
  year: number | null,
  apiKey: string
): Promise<TmdbEnrichment | null> {
  const params = new URLSearchParams({
    api_key: apiKey,
    query: title,
    include_adult: "false",
  });
  if (year) params.set("first_air_date_year", String(year));

  let searchData = await fetchTmdbJson<{
    results?: Array<{ id: number; name?: string; first_air_date?: string }>;
  }>(`https://api.themoviedb.org/3/search/tv?${params.toString()}`);

  let tvId = searchData?.results?.[0]?.id ?? null;

  if (!tvId && year) {
    const broadParams = new URLSearchParams({
      api_key: apiKey,
      query: title,
      include_adult: "false",
    });
    searchData = await fetchTmdbJson<{
      results?: Array<{ id: number; name?: string; first_air_date?: string }>;
    }>(`https://api.themoviedb.org/3/search/tv?${broadParams.toString()}`);
    const nearMatch = (searchData?.results ?? []).find((r) => {
      const airYear = r.first_air_date
        ? Number.parseInt(r.first_air_date.slice(0, 4), 10)
        : NaN;
      return !Number.isNaN(airYear) && Math.abs(airYear - year) <= 1;
    });
    tvId = nearMatch?.id ?? null;
  }

  if (!tvId) return null;

  const detail = await fetchTmdbJson<{
    poster_path?: string | null;
    episode_run_time?: number[];
    genres?: Array<{ name: string }>;
    production_countries?: Array<{ name: string; iso_3166_1?: string }>;
    created_by?: Array<{ name: string; profile_path?: string | null }>;
    credits?: {
      cast?: Array<{
        name: string;
        gender?: number;
        order?: number;
        profile_path?: string | null;
      }>;
    };
  }>(
    `https://api.themoviedb.org/3/tv/${tvId}?api_key=${apiKey}&append_to_response=credits`
  );
  if (!detail) return null;

  const creator = detail.created_by?.[0] ?? null;
  const topCast = (detail.credits?.cast ?? [])
    .slice()
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    .slice(0, 10);

  return {
    posterUrl: detail.poster_path
      ? `https://image.tmdb.org/t/p/w342${detail.poster_path}`
      : null,
    runtime: detail.episode_run_time?.[0] ?? null,
    genres: (detail.genres ?? []).map((g) => g.name),
    countries: (detail.production_countries ?? []).map((c) =>
      c.iso_3166_1 === "US"
        ? "United States"
        : c.iso_3166_1 === "GB"
        ? "United Kingdom"
        : c.iso_3166_1 === "KR"
        ? "South Korea"
        : c.name
    ),
    director: creator?.name ?? null,
    directorPhoto: creator?.profile_path
      ? `https://image.tmdb.org/t/p/w185${creator.profile_path}`
      : null,
    actors: topCast
      .filter((c) => c.gender === 2 && Boolean(c.name))
      .map((c) => ({
        name: c.name,
        photoUrl: c.profile_path
          ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
          : null,
      })),
    actresses: topCast
      .filter((c) => c.gender === 1 && Boolean(c.name))
      .map((c) => ({
        name: c.name,
        photoUrl: c.profile_path
          ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
          : null,
      })),
    // TV / limited series are never counted as 2026 theatrical movie releases
    isTheatrical: false,
  };
}

async function lookupFilm(
  title: string,
  year: number | null,
  apiKey: string,
  tmdbId?: number | null
): Promise<TmdbEnrichment | null> {
  const key = `${title.trim().toLowerCase()}__${year ?? ""}`;
  const cached = memoryCache.get(key);
  if (cached) return cached;

  const missedAt = missCache.get(key);
  if (missedAt && Date.now() - missedAt < MISS_TTL_MS) {
    return null;
  }

  const existingInflight = inflightLookups.get(key);
  if (existingInflight) return existingInflight;

  const promise = performFilmLookup(title, year, apiKey, key, tmdbId).finally(() => {
    inflightLookups.delete(key);
  });
  inflightLookups.set(key, promise);
  return promise;
}

async function performFilmLookup(
  title: string,
  year: number | null,
  apiKey: string,
  key: string,
  tmdbId?: number | null
): Promise<TmdbEnrichment | null> {
  try {
    let movieId = tmdbId ?? null;

    if (!movieId) {
      // Use primary_release_year so a 2026 TV series (e.g. Carrie 2026) does NOT
      // falsely match an older movie's 2026 re-release (e.g. Carrie 1976).
      const searchParams = new URLSearchParams({
        api_key: apiKey,
        query: title,
        include_adult: "false",
      });
      if (year) searchParams.set("primary_release_year", String(year));

      const searchData = await fetchTmdbJson<{
        results?: Array<{ id: number; title?: string; release_date?: string }>;
      }>(`https://api.themoviedb.org/3/search/movie?${searchParams.toString()}`);
      movieId = searchData?.results?.[0]?.id ?? null;

      // Festival vs wide release fallback: allow +/- 1 year difference, or exact normalized title match
      if (!movieId) {
        const broadParams = new URLSearchParams({
          api_key: apiKey,
          query: title,
          include_adult: "false",
        });
        const broadData = await fetchTmdbJson<{
          results?: Array<{ id: number; title?: string; original_title?: string; release_date?: string }>;
        }>(`https://api.themoviedb.org/3/search/movie?${broadParams.toString()}`);
        const candidates = broadData?.results ?? [];

        if (year) {
          const nearMatch = candidates.find((r) => {
            const relYear = r.release_date
              ? Number.parseInt(r.release_date.slice(0, 4), 10)
              : NaN;
            return !Number.isNaN(relYear) && Math.abs(relYear - year) <= 1;
          });
          movieId = nearMatch?.id ?? null;
        }

        if (!movieId && !year) {
          const norm = normalizeTitle(title);
          const exact = candidates.find(
            (r) =>
              normalizeTitle(r.title ?? "") === norm ||
              normalizeTitle(r.original_title ?? "") === norm
          );
          movieId = exact?.id ?? candidates[0]?.id ?? null;
        }
      }
    }

    // Fallback to TMDB TV search for Letterboxd limited series / miniseries (marked isTheatrical: false)
    if (!movieId) {
      const tvEnriched = await lookupTvFallback(title, year, apiKey);
      if (tvEnriched) {
        setBoundedCache(key, tvEnriched);
        return tvEnriched;
      }
      missCache.set(key, Date.now());
      return null;
    }

    const detail = await fetchTmdbJson<{
      poster_path?: string | null;
      runtime?: number | null;
      genres?: Array<{ name: string }>;
      production_countries?: Array<{ name: string; iso_3166_1?: string }>;
      release_dates?: {
        results?: Array<{
          release_dates?: Array<{ type?: number }>;
        }>;
      };
      credits?: {
        crew?: Array<{ job: string; name: string; profile_path?: string | null }>;
        cast?: Array<{
          name: string;
          gender?: number;
          order?: number;
          profile_path?: string | null;
        }>;
      };
    }>(
      `https://api.themoviedb.org/3/movie/${movieId}?api_key=${apiKey}&append_to_response=credits,release_dates`
    );
    if (!detail) return null;

    const directorObj =
      detail.credits?.crew?.find((c) => c.job === "Director") ?? null;
    const director = directorObj?.name ?? null;
    const directorPhoto = directorObj?.profile_path
      ? `https://image.tmdb.org/t/p/w185${directorObj.profile_path}`
      : null;

    // Take top 10 billed cast members so stats reflect main cast, not uncredited extras
    const topCast = (detail.credits?.cast ?? [])
      .slice()
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      .slice(0, 10);

    const actors: PersonCredit[] = topCast
      .filter((c) => c.gender === 2 && Boolean(c.name))
      .map((c) => ({
        name: c.name,
        photoUrl: c.profile_path
          ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
          : null,
      }));

    const actresses: PersonCredit[] = topCast
      .filter((c) => c.gender === 1 && Boolean(c.name))
      .map((c) => ({
        name: c.name,
        photoUrl: c.profile_path
          ? `https://image.tmdb.org/t/p/w185${c.profile_path}`
          : null,
      }));
    const countries = (detail.production_countries ?? []).map((c) =>
      c.iso_3166_1 === "US"
        ? "United States"
        : c.iso_3166_1 === "GB"
        ? "United Kingdom"
        : c.iso_3166_1 === "KR"
        ? "South Korea"
        : c.name
    );

    const genresList = (detail.genres ?? []).map((g) => g.name);
    const hasTheatricalRelease = (detail.release_dates?.results ?? []).some((country) =>
      (country.release_dates ?? []).some((rd) => rd.type === 2 || rd.type === 3)
    );
    const isTheatrical =
      hasTheatricalRelease &&
      !genresList.includes("TV Movie") &&
      (detail.runtime === null ||
        detail.runtime === undefined ||
        detail.runtime === 0 ||
        detail.runtime >= 45);

    const enriched: TmdbEnrichment = {
      posterUrl: detail.poster_path
        ? `https://image.tmdb.org/t/p/w342${detail.poster_path}`
        : null,
      runtime: detail.runtime && detail.runtime > 0 ? detail.runtime : null,
      genres: genresList,
      countries,
      director,
      directorPhoto,
      actors,
      actresses,
      isTheatrical,
    };

    setBoundedCache(key, enriched);
    return enriched;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ enabled: false, results: {} });
  }

  try {
    const body = (await req.json()) as {
      films?: Array<{ title: string; year: number | null; tmdbId?: number | null }>;
    };
    const films = (body.films ?? []).slice(0, 400);

    // Deduplicate
    const unique = new Map<string, { title: string; year: number | null; tmdbId?: number | null }>();
    for (const f of films) {
      if (!f?.title) continue;
      const k = `${f.title.trim().toLowerCase()}__${f.year ?? ""}`;
      if (!unique.has(k)) unique.set(k, f);
    }

    const entries = Array.from(unique.entries());
    const results: Record<string, TmdbEnrichment> = {};

    // Process in batches of 8 to stay polite with TMDB rate limits
    const batchSize = 8;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      const settled = await Promise.all(
        batch.map(async ([k, f]) => {
          const data = await lookupFilm(f.title, f.year, apiKey, f.tmdbId);
          return [k, data] as const;
        })
      );
      for (const [k, data] of settled) {
        if (data) results[k] = data;
      }
    }

    return NextResponse.json({ enabled: true, results });
  } catch {
    return NextResponse.json({ enabled: true, results: {} });
  }
}
