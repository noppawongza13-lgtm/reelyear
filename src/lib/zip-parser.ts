import JSZip from "jszip";
import Papa from "papaparse";
import type { FilmEntry, ProfileInfo, RecapPayload } from "@/types/recap";
import { cleanReviewText } from "./stats";

type CsvRow = Record<string, string | undefined>;

function parseCsvText(csvText: string): CsvRow[] {
  const result = Papa.parse<CsvRow>(csvText, {
    header: true,
    skipEmptyLines: true,
  });
  return result.data ?? [];
}

function parseRating(value: string | undefined): number | null {
  if (!value) return null;
  const num = Number.parseFloat(value.trim());
  if (Number.isNaN(num) || num <= 0) return null;
  return Math.min(5, Math.max(0.5, Math.round(num * 2) / 2));
}

function parseYear(value: string | undefined): number | null {
  if (!value) return null;
  const num = Number.parseInt(value.trim(), 10);
  if (Number.isNaN(num) || num < 1880 || num > 2100) return null;
  return num;
}

function parseTags(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function filmKey(title: string, year: number | null): string {
  return `${title.trim().toLowerCase()}__${year ?? ""}`;
}

function buildFromTables(
  tables: {
    diary?: CsvRow[];
    ratings?: CsvRow[];
    watched?: CsvRow[];
    reviews?: CsvRow[];
    likes?: CsvRow[];
    profile?: CsvRow[];
  },
  source: "zip" | "csv",
  year = 2026
): RecapPayload {
  const warnings: string[] = [];

  const likesSet = new Set<string>();
  for (const row of tables.likes ?? []) {
    if (row.Name) likesSet.add(filmKey(row.Name, parseYear(row.Year)));
  }

  const ratingsMap = new Map<string, number>();
  for (const row of tables.ratings ?? []) {
    if (!row.Name) continue;
    const r = parseRating(row.Rating);
    if (r !== null) ratingsMap.set(filmKey(row.Name, parseYear(row.Year)), r);
  }

  const reviewsByDate = new Map<string, string>();
  const undatedReviewsByYear = new Map<string, string>();
  const archiveReviewsMap = new Map<string, string>();
  const reviewTagsByDate = new Map<string, string[]>();
  const undatedReviewTagsByYear = new Map<string, string[]>();
  const archiveReviewTagsMap = new Map<string, string[]>();

  for (const row of tables.reviews ?? []) {
    if (!row.Name) continue;
    const key = filmKey(row.Name, parseYear(row.Year));
    const watchedDate = (row["Watched Date"] || "").trim();
    const loggedDate = (row.Date || "").trim();
    const dateKey = watchedDate || loggedDate;
    const dateYear = dateKey.slice(0, 4);

    const parsedTags = parseTags(row.Tags);
    if (parsedTags.length > 0) {
      if (watchedDate) reviewTagsByDate.set(`${key}__${watchedDate}`, parsedTags);
      if (loggedDate && !reviewTagsByDate.has(`${key}__${loggedDate}`)) {
        reviewTagsByDate.set(`${key}__${loggedDate}`, parsedTags);
      }
      if (!watchedDate && dateYear.length === 4 && !undatedReviewTagsByYear.has(`${key}__${dateYear}`)) {
        undatedReviewTagsByYear.set(`${key}__${dateYear}`, parsedTags);
      }
      if (!archiveReviewTagsMap.has(key)) archiveReviewTagsMap.set(key, parsedTags);
    }

    if (!row.Review) continue;
    const cleanedReview = cleanReviewText(row.Review);
    if (!cleanedReview) continue;
    if (watchedDate) reviewsByDate.set(`${key}__${watchedDate}`, cleanedReview);
    if (loggedDate && !reviewsByDate.has(`${key}__${loggedDate}`)) {
      reviewsByDate.set(`${key}__${loggedDate}`, cleanedReview);
    }
    if (!watchedDate && dateYear.length === 4 && !undatedReviewsByYear.has(`${key}__${dateYear}`)) {
      undatedReviewsByYear.set(`${key}__${dateYear}`, cleanedReview);
    }
    if (!archiveReviewsMap.has(key)) archiveReviewsMap.set(key, cleanedReview);
  }

  const entries: FilmEntry[] = [];
  const diaryRows = tables.diary ?? [];

  if (diaryRows.length > 0) {
    const loggedKeys = new Set<string>();
    diaryRows.forEach((row, index) => {
      const title = row.Name?.trim();
      if (!title) return;
      const filmYear = parseYear(row.Year);
      const watchedDate = (row["Watched Date"] || row.Date || "").trim() || null;
      const loggedDate = (row.Date || "").trim() || null;
      const entryYear = watchedDate ? watchedDate.slice(0, 4) : "";
      const key = filmKey(title, filmYear);
      loggedKeys.add(key);
      const rating = parseRating(row.Rating) ?? ratingsMap.get(key) ?? null;
      const rewatch = (row.Rewatch || "").trim().toLowerCase() === "yes";
      const review =
        (watchedDate && reviewsByDate.get(`${key}__${watchedDate}`)) ||
        (loggedDate && reviewsByDate.get(`${key}__${loggedDate}`)) ||
        (entryYear && undatedReviewsByYear.get(`${key}__${entryYear}`)) ||
        null;
      const matchedReviewTags =
        (watchedDate && reviewTagsByDate.get(`${key}__${watchedDate}`)) ||
        (loggedDate && reviewTagsByDate.get(`${key}__${loggedDate}`)) ||
        (entryYear && undatedReviewTagsByYear.get(`${key}__${entryYear}`)) ||
        [];
      const tags = Array.from(
        new Set([...parseTags(row.Tags), ...matchedReviewTags])
      );

      entries.push({
        id: `csv-${index}-${title}`,
        title,
        year: filmYear,
        watchedDate,
        rating,
        rewatch,
        liked: likesSet.has(key),
        tags,
        review,
        letterboxdUrl: row["Letterboxd URI"]?.trim() || undefined,
      });
    });

    // Also include films from watched.csv / ratings.csv that were never logged in diary.csv
    // so "All Time" mode truly reflects the member's entire Letterboxd history while
    // keeping 2026 diary stats 100% pure (watchedDate: null excludes them from year-only filter).
    const supplementalRows = [...(tables.watched ?? []), ...(tables.ratings ?? [])];
    supplementalRows.forEach((row, idx) => {
      const title = row.Name?.trim();
      if (!title) return;
      const filmYear = parseYear(row.Year);
      const key = filmKey(title, filmYear);
      if (loggedKeys.has(key)) return;
      loggedKeys.add(key);
      entries.push({
        id: `archive-${idx}-${title}`,
        title,
        year: filmYear,
        watchedDate: null,
        rating: parseRating(row.Rating) ?? ratingsMap.get(key) ?? null,
        rewatch: false,
        liked: likesSet.has(key),
        tags: archiveReviewTagsMap.get(key) ?? [],
        review: archiveReviewsMap.get(key) ?? null,
        letterboxdUrl: row["Letterboxd URI"]?.trim() || undefined,
      });
    });
  } else if ((tables.ratings ?? []).length > 0 || (tables.watched ?? []).length > 0) {
    warnings.push(
      "No diary.csv found — using ratings/watched history instead. Some dates may reflect when you logged rather than watched."
    );
    const baseRows = (tables.ratings?.length ? tables.ratings : tables.watched) ?? [];
    baseRows.forEach((row, index) => {
      const title = row.Name?.trim();
      if (!title) return;
      const filmYear = parseYear(row.Year);
      const key = filmKey(title, filmYear);
      const fallbackDate = (row.Date || "").trim() || null;
      const fallbackYear = fallbackDate ? fallbackDate.slice(0, 4) : "";
      entries.push({
        id: `fallback-${index}-${title}`,
        title,
        year: filmYear,
        watchedDate: fallbackDate,
        rating: parseRating(row.Rating) ?? ratingsMap.get(key) ?? null,
        rewatch: false,
        liked: likesSet.has(key),
        review:
          (fallbackDate && reviewsByDate.get(`${key}__${fallbackDate}`)) ||
          (fallbackYear && undatedReviewsByYear.get(`${key}__${fallbackYear}`)) ||
          null,
        letterboxdUrl: row["Letterboxd URI"]?.trim() || undefined,
      });
    });
  } else {
    throw new Error(
      "Could not find diary.csv, ratings.csv, or watched.csv inside your file."
    );
  }

  // Profile info
  const profileRow = tables.profile?.[0];
  const username = profileRow?.Username?.trim() || "letterboxd-member";
  const displayName =
    [profileRow?.["Given Name"], profileRow?.["Family Name"]]
      .filter(Boolean)
      .join(" ")
      .trim() || username;
  const bio = profileRow?.Bio?.trim() || null;
  const location = profileRow?.Location?.trim() || null;
  const favoriteRaw = profileRow?.["Favorite Films"]?.trim() || "";

  // profile.csv stores favorites as film URIs (usually boxd.it short links).
  // watched.csv / ratings.csv / likes share the same film URIs, so map them back.
  const filmByUri = new Map<string, { title: string; year: number | null }>();
  for (const row of [
    ...(tables.watched ?? []),
    ...(tables.ratings ?? []),
    ...(tables.likes ?? []),
  ]) {
    const uri = row["Letterboxd URI"]?.trim();
    if (uri && row.Name) {
      filmByUri.set(uri.replace(/\/$/, ""), {
        title: row.Name.trim(),
        year: parseYear(row.Year),
      });
    }
  }

  const favorites = favoriteRaw
    ? favoriteRaw
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean)
        .slice(0, 4)
        .map((url) => {
          const known = filmByUri.get(url.replace(/\/$/, ""));
          if (known) {
            return { title: known.title, year: known.year, letterboxdUrl: url };
          }
          const parts = url.split("/").filter(Boolean);
          const slug = parts[parts.length - 1] ?? "Favorite Film";
          const looksLikeSlug = url.includes("/film/");
          return {
            title: looksLikeSlug
              ? slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
              : "Favorite Film",
            year: null,
            letterboxdUrl: url,
          };
        })
    : [];

  const profile: ProfileInfo = {
    username,
    displayName,
    avatarUrl: null,
    bio,
    location,
    favorites,
  };

  const yearCount = entries.filter(
    (e) => e.watchedDate && e.watchedDate.startsWith(`${year}-`)
  ).length;

  return {
    source,
    year,
    profile,
    entries,
    warnings,
    hasFullArchive: entries.length > yearCount,
  };
}

export async function parseLetterboxdFile(file: File, year = 2026): Promise<RecapPayload> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith(".csv")) {
    const text = await file.text();
    const rows = parseCsvText(text);
    const hasWatchedDate = rows.some((r) => "Watched Date" in r || "Rewatch" in r);
    const hasRating = rows.some((r) => "Rating" in r);
    if (hasWatchedDate) {
      return buildFromTables({ diary: rows }, "csv", year);
    }
    if (hasRating) {
      return buildFromTables({ ratings: rows }, "csv", year);
    }
    return buildFromTables({ watched: rows }, "csv", year);
  }

  if (!lowerName.endsWith(".zip")) {
    throw new Error("Please upload a .zip export from Letterboxd or a .csv file.");
  }

  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  const readZipCsv = async (targetSuffix: string): Promise<CsvRow[]> => {
    const match = Object.keys(zip.files).find(
      (name) =>
        !zip.files[name].dir &&
        name.toLowerCase().endsWith(targetSuffix.toLowerCase())
    );
    if (!match) return [];
    const content = await zip.files[match].async("string");
    return parseCsvText(content);
  };

  const [diary, ratings, watched, reviews, likes, profile] = await Promise.all([
    readZipCsv("diary.csv"),
    readZipCsv("ratings.csv"),
    readZipCsv("watched.csv"),
    readZipCsv("reviews.csv"),
    readZipCsv("likes/films.csv"),
    readZipCsv("profile.csv"),
  ]);

  return buildFromTables(
    { diary, ratings, watched, reviews, likes, profile },
    "zip",
    year
  );
}
