import type {
  BreakdownItem,
  BreakdownSampleFilm,
  ComputedStats,
  FilmEntry,
  MonthBucket,
  RatingBucket,
  RewatchSummaryItem,
} from "@/types/recap";

const THEATER_TAG_REGEX =
  /\b(theat(er|re)s?|cinema|imax|4dx|screenx|dolby|amc|regal|major|sf\s*cinema|sf|lido|house\s*samyan|samyan|big\s*screen|movie\s*theat(er|re))\b|โรงหนัง|โรงภาพยนตร์|ในโรง|ดูในโรง/i;

const RATING_STEPS = [5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5];

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatStars(rating: number | null): string {
  if (rating === null || Number.isNaN(rating)) return "Unrated";
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  return `${"★".repeat(full)}${half ? "½" : ""}`;
}

export function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return "—";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getCriticPersona(avg: number | null): { title: string; subtitle: string } {
  if (avg === null) {
    return {
      title: "Pure Observer",
      subtitle: "No scores needed — you just let the film speak.",
    };
  }
  if (avg >= 4.2) {
    return {
      title: "Generous Soul",
      subtitle: "You find the magic in almost everything you watch.",
    };
  }
  if (avg >= 3.7) {
    return {
      title: "Warm Cinephile",
      subtitle: "High taste, big heart — great films stay with you.",
    };
  }
  if (avg >= 3.2) {
    return {
      title: "Balanced Critic",
      subtitle: "Fair eyes and steady standards across the whole year.",
    };
  }
  if (avg >= 2.6) {
    return {
      title: "Selective Eye",
      subtitle: "Stars don't come easy on your reel.",
    };
  }
  return {
    title: "Tough Crowd",
    subtitle: "If a film earned five stars from you, it earned history.",
  };
}

const COUNTRY_FULL_NAMES: Record<string, string> = {
  usa: "United States",
  us: "United States",
  "u.s.": "United States",
  "u.s.a.": "United States",
  "united states of america": "United States",
  uk: "United Kingdom",
  gb: "United Kingdom",
  "u.k.": "United Kingdom",
  "great britain": "United Kingdom",
  korea: "South Korea",
  "republic of korea": "South Korea",
  "korea, republic of": "South Korea",
  "hong kong": "Hong Kong",
  uae: "United Arab Emirates",
  ussr: "Soviet Union",
  "russian federation": "Russia",
  czechia: "Czech Republic",
};

export function normalizeCountryName(raw: string): string {
  const clean = raw.trim();
  if (!clean) return "";
  return COUNTRY_FULL_NAMES[clean.toLowerCase()] ?? clean;
}

function summarizeFilms(films: FilmEntry[]): {
  avgRating: number | null;
  sampleFilms: BreakdownSampleFilm[];
} {
  const rated = films.filter((f) => f.rating !== null);
  const avgRating =
    rated.length > 0
      ? Number(
          (
            rated.reduce((sum, f) => sum + (f.rating ?? 0), 0) / rated.length
          ).toFixed(2)
        )
      : null;

  const seen = new Set<string>();
  const sampleFilms = [...films]
    .sort((a, b) => {
      const posterDiff = (b.posterUrl ? 1 : 0) - (a.posterUrl ? 1 : 0);
      if (posterDiff !== 0) return posterDiff;
      const rDiff = (b.rating ?? -1) - (a.rating ?? -1);
      if (rDiff !== 0) return rDiff;
      return (b.liked ? 1 : 0) - (a.liked ? 1 : 0);
    })
    .filter((f) => {
      const k = `${f.title.toLowerCase()}__${f.year ?? ""}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 4)
    .map((f) => ({
      id: f.id,
      title: f.title,
      year: f.year,
      posterUrl: f.posterUrl ?? null,
      rating: f.rating,
    }));

  return { avgRating, sampleFilms };
}

function attachFilmSamples(
  items: BreakdownItem[],
  filmsByKey: Map<string, FilmEntry[]>
): BreakdownItem[] {
  return items.map((item) => {
    const matched = filmsByKey.get(item.name) ?? [];
    if (matched.length === 0) return item;
    const { avgRating, sampleFilms } = summarizeFilms(matched);
    return { ...item, avgRating, sampleFilms };
  });
}

function computeTopList(
  values: string[],
  limit = 6,
  denominator?: number
): BreakdownItem[] {
  const counts = new Map<string, number>();
  for (const val of values) {
    const clean = val.trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  const total =
    denominator && denominator > 0
      ? denominator
      : Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  if (total === 0) return [];
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => ({
      name,
      count,
      percentage: Math.min(100, Math.round((count / total) * 100)),
    }));
}

function computeTopPeople(
  people: Array<{ name: string; photoUrl?: string | null }>,
  limit = 5
): BreakdownItem[] {
  const map = new Map<string, { count: number; photoUrl?: string | null }>();
  for (const p of people) {
    const clean = p.name.trim();
    if (!clean) continue;
    const prev = map.get(clean);
    map.set(clean, {
      count: (prev?.count ?? 0) + 1,
      photoUrl: prev?.photoUrl || p.photoUrl || null,
    });
  }
  const total = Array.from(map.values()).reduce((sum, item) => sum + item.count, 0);
  if (total === 0) return [];
  return Array.from(map.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, limit)
    .map(([name, data]) => ({
      name,
      count: data.count,
      percentage: Math.round((data.count / total) * 100),
      photoUrl: data.photoUrl ?? null,
    }));
}

export function filterEntriesByYear(
  entries: FilmEntry[],
  year: number,
  scope: "year" | "all"
): FilmEntry[] {
  if (scope === "all") return entries;
  return entries.filter((entry) => {
    if (!entry.watchedDate) return false;
    return entry.watchedDate.startsWith(`${year}-`);
  });
}

export function computeStats(
  entries: FilmEntry[],
  scopeLabel: string,
  options: { partial?: boolean; targetYear?: number } = {}
): ComputedStats {
  const targetYear = options.targetYear ?? 2026;
  const totalFilms = entries.length;
  const uniqueKeys = new Set(
    entries.map((e) => `${e.title.toLowerCase()}__${e.year ?? ""}`)
  );
  const uniqueFilms = uniqueKeys.size;
  const rewatches = entries.filter((e) => e.rewatch).length;

  // Partial feeds only cover a slice of the year, so measure their real span
  let weeks = 52;
  if (options.partial) {
    const dates = entries
      .map((e) => e.watchedDate)
      .filter((d): d is string => Boolean(d))
      .sort();
    if (dates.length > 1) {
      const spanDays =
        (new Date(dates[dates.length - 1]).getTime() - new Date(dates[0]).getTime()) /
        86_400_000;
      weeks = Math.max(1, spanDays / 7);
    } else {
      weeks = 1;
    }
  }
  const avgPerWeek = totalFilms > 0 ? Number((totalFilms / weeks).toFixed(1)) : 0;

  const totalMinutes = entries.reduce((sum, e) => sum + (e.runtime ?? 0), 0);
  const totalHours = Math.round(totalMinutes / 60);
  const totalDays = Number((totalHours / 24).toFixed(1));

  // Ratings
  const ratingMap = new Map<string, FilmEntry[]>();
  for (const step of RATING_STEPS) {
    ratingMap.set(step.toFixed(1), []);
  }
  ratingMap.set("unrated", []);

  let ratingSum = 0;
  let ratedCount = 0;

  for (const entry of entries) {
    if (entry.rating !== null && entry.rating >= 0.5 && entry.rating <= 5) {
      const rounded = Math.round(entry.rating * 2) / 2;
      const key = rounded.toFixed(1);
      if (!ratingMap.has(key)) ratingMap.set(key, []);
      ratingMap.get(key)!.push(entry);
      ratingSum += rounded;
      ratedCount += 1;
    } else {
      ratingMap.get("unrated")!.push(entry);
    }
  }

  const unratedCount = ratingMap.get("unrated")?.length ?? 0;
  const avgRating =
    ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(2)) : null;

  const ratingBuckets: RatingBucket[] = [
    ...RATING_STEPS.map((val) => {
      const key = val.toFixed(1);
      const films = ratingMap.get(key) ?? [];
      return {
        key,
        label: Number.isInteger(val) ? `${val}★` : `${val}★`,
        value: val,
        count: films.length,
        percentage:
          ratedCount > 0 ? Math.round((films.length / ratedCount) * 100) : 0,
        films,
      };
    }),
    {
      key: "unrated",
      label: "Unrated",
      value: null,
      count: unratedCount,
      percentage:
        totalFilms > 0 ? Math.round((unratedCount / totalFilms) * 100) : 0,
      films: ratingMap.get("unrated") ?? [],
    },
  ];

  const ratedBuckets = ratingBuckets.filter((b) => b.value !== null && b.count > 0);
  const modeRating =
    ratedBuckets.length > 0
      ? ratedBuckets.reduce((best, cur) => (cur.count > best.count ? cur : best))
      : null;

  // Monthly rhythm
  const monthlyBuckets: MonthBucket[] = MONTHS_SHORT.map((shortLabel, idx) => ({
    monthIndex: idx,
    shortLabel,
    fullLabel: MONTHS_FULL[idx],
    count: 0,
    films: [],
  }));

  for (const entry of entries) {
    if (!entry.watchedDate) continue;
    const parts = entry.watchedDate.split("-");
    const month = Number(parts[1]) - 1;
    if (month >= 0 && month <= 11) {
      monthlyBuckets[month].count += 1;
      monthlyBuckets[month].films.push(entry);
    }
  }

  const activeMonths = monthlyBuckets.filter((m) => m.count > 0);
  const maxMonthCount =
    activeMonths.length > 0
      ? Math.max(...activeMonths.map((m) => m.count))
      : 0;
  const peakMonths =
    maxMonthCount > 0
      ? activeMonths.filter((m) => m.count === maxMonthCount)
      : [];
  const peakMonth = peakMonths[0] ?? null;
  const quietMonth =
    activeMonths.length > 1
      ? activeMonths.reduce((low, cur) => (cur.count < low.count ? cur : low))
      : null;

  // Genres & countries: deduplicate tags per film log and compute % of watched films with metadata
  const allGenres: string[] = [];
  let filmsWithGenres = 0;
  const allCountries: string[] = [];
  let filmsWithCountries = 0;
  for (const e of entries) {
    const uniqueEntryGenres = new Set(
      (e.genres ?? []).map((g) => g.trim()).filter(Boolean)
    );
    if (uniqueEntryGenres.size > 0) {
      filmsWithGenres += 1;
      allGenres.push(...uniqueEntryGenres);
    }
    const uniqueEntryCountries = new Set(
      (e.countries ?? []).map(normalizeCountryName).filter(Boolean)
    );
    if (uniqueEntryCountries.size > 0) {
      filmsWithCountries += 1;
      allCountries.push(...uniqueEntryCountries);
    }
  }
  const uniqueFilmEntries = Array.from(
    new Map(
      entries.map((e) => [`${e.title.toLowerCase()}__${e.year ?? ""}`, e])
    ).values()
  );

  const allDirectors = uniqueFilmEntries
    .filter((e) => Boolean(e.director))
    .map((e) => ({ name: e.director!, photoUrl: e.directorPhoto ?? null }));
  const allActors = uniqueFilmEntries.flatMap((e) => e.actors ?? []);
  const allActresses = uniqueFilmEntries.flatMap((e) => e.actresses ?? []);

  const genreFilmMap = new Map<string, FilmEntry[]>();
  const directorFilmMap = new Map<string, FilmEntry[]>();
  const actorFilmMap = new Map<string, FilmEntry[]>();
  const actressFilmMap = new Map<string, FilmEntry[]>();

  for (const e of uniqueFilmEntries) {
    for (const g of e.genres ?? []) {
      const clean = g.trim();
      if (!clean) continue;
      const arr = genreFilmMap.get(clean) ?? [];
      arr.push(e);
      genreFilmMap.set(clean, arr);
    }
    if (e.director?.trim()) {
      const d = e.director.trim();
      const arr = directorFilmMap.get(d) ?? [];
      arr.push(e);
      directorFilmMap.set(d, arr);
    }
    for (const a of e.actors ?? []) {
      const n = a.name.trim();
      if (!n) continue;
      const arr = actorFilmMap.get(n) ?? [];
      arr.push(e);
      actorFilmMap.set(n, arr);
    }
    for (const a of e.actresses ?? []) {
      const n = a.name.trim();
      if (!n) continue;
      const arr = actressFilmMap.get(n) ?? [];
      arr.push(e);
      actressFilmMap.set(n, arr);
    }
  }

  const topGenres = attachFilmSamples(
    computeTopList(allGenres, 6, filmsWithGenres),
    genreFilmMap
  );
  const topCountries = computeTopList(allCountries, 6, filmsWithCountries);
  const topDirectors = attachFilmSamples(computeTopPeople(allDirectors, 5), directorFilmMap);
  const topActors = attachFilmSamples(computeTopPeople(allActors, 5), actorFilmMap);
  const topActresses = attachFilmSamples(computeTopPeople(allActresses, 5), actressFilmMap);
  const hasEnrichment =
    topGenres.length > 0 ||
    topCountries.length > 0 ||
    topDirectors.length > 0 ||
    topActors.length > 0 ||
    topActresses.length > 0 ||
    totalMinutes > 0;

  // First & last chronologically
  const datedEntries = entries
    .filter((e) => Boolean(e.watchedDate))
    .sort((a, b) =>
      a.watchedDate! < b.watchedDate! ? -1 : a.watchedDate! > b.watchedDate! ? 1 : 0
    );

  const firstFilm = datedEntries[0] ?? null;
  const lastFilm = datedEntries[datedEntries.length - 1] ?? null;

  // 5-star films (deduplicated by title+year)
  const fiveStarMap = new Map<string, FilmEntry>();
  for (const entry of ratingMap.get("5.0") ?? []) {
    const key = `${entry.title.toLowerCase()}__${entry.year ?? ""}`;
    if (!fiveStarMap.has(key)) fiveStarMap.set(key, entry);
  }
  const fiveStarFilms = Array.from(fiveStarMap.values());

  // Reviews
  const reviewedEntries = entries.filter(
    (e) => e.review && cleanReviewText(e.review).length > 0
  );
  const reviewCount = reviewedEntries.length;
  const featuredReview =
    reviewedEntries.length > 0
      ? [...reviewedEntries].sort((a, b) => {
          const lenA = cleanReviewText(a.review).length;
          const lenB = cleanReviewText(b.review).length;
          const scoreA =
            (a.liked ? 40 : 0) +
            (a.rating === 5 ? 25 : (a.rating ?? 0) * 4) +
            Math.min(lenA, 240);
          const scoreB =
            (b.liked ? 40 : 0) +
            (b.rating === 5 ? 25 : (b.rating ?? 0) * 4) +
            Math.min(lenB, 240);
          return scoreB - scoreA;
        })[0]
      : null;

  let featuredReviewReason: string | null = null;
  if (featuredReview) {
    const featLen = cleanReviewText(featuredReview.review).length;
    const maxLen = Math.max(
      ...reviewedEntries.map((r) => cleanReviewText(r.review).length)
    );
    const isLongest = featLen >= maxLen && reviewedEntries.length > 1;
    const isFive = featuredReview.rating === 5;
    const isHighRated = (featuredReview.rating ?? 0) >= 4.5;
    const isLiked = featuredReview.liked;
    const yearTag = scopeLabel === "All Time" ? "the archive" : scopeLabel;

    if (reviewCount === 1) {
      featuredReviewReason = `Your only written review of ${yearTag} — saved for the spotlight`;
    } else if (isLongest && isFive && isLiked) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your longest 5★ favorite of ${yearTag}`;
    } else if (isLongest && isFive) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your longest 5★ review of ${yearTag}`;
    } else if (isLongest && isLiked) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your longest liked review of ${yearTag}`;
    } else if (isLongest) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your longest review of ${yearTag}`;
    } else if (isFive && isLiked) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your most expressive 5★ favorite`;
    } else if (isHighRated && isLiked) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — a standout high-rated favorite`;
    } else if (isFive) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — one of your most passionate 5★ takes`;
    } else if (isLiked) {
      featuredReviewReason = `Picked from ${reviewCount} reviews — your most heartfelt liked review`;
    } else {
      featuredReviewReason = `Picked from ${reviewCount} reviews — one of your most detailed notes of ${yearTag}`;
    }
  }

  // Top 4 of the year (deduplicated, scored by rating + liked + review)
  const seenTop4 = new Set<string>();
  const top4Candidates = [...entries].sort((a, b) => {
    const scoreA =
      (a.rating ?? 0) * 20 +
      (a.liked ? 15 : 0) +
      (a.review ? 10 : 0) +
      (a.posterUrl ? 3 : 0);
    const scoreB =
      (b.rating ?? 0) * 20 +
      (b.liked ? 15 : 0) +
      (b.review ? 10 : 0) +
      (b.posterUrl ? 3 : 0);
    return scoreB - scoreA;
  });
  const top4OfYear: FilmEntry[] = [];
  for (const item of top4Candidates) {
    const key = `${item.title.toLowerCase()}__${item.year ?? ""}`;
    if (seenTop4.has(key)) continue;
    seenTop4.add(key);
    top4OfYear.push(item);
    if (top4OfYear.length >= 4) break;
  }

  // Theater-tagged films (from Letterboxd diary/review tags) & 2026 theatrical releases
  const hasTheatricalMetadata = entries.some(
    (e) => e.isTheatrical !== undefined && e.isTheatrical !== null
  );
  const theaterMap = new Map<string, FilmEntry>();
  const currentYearMap = new Map<string, FilmEntry>();
  for (const entry of entries) {
    const key = `${entry.title.toLowerCase()}__${entry.year ?? ""}`;
    const hasTheaterTag = (entry.tags ?? []).some((t) =>
      THEATER_TAG_REGEX.test(t)
    );
    if (hasTheaterTag) {
      const prev = theaterMap.get(key);
      if (!prev || (entry.rating ?? -1) > (prev.rating ?? -1)) {
        theaterMap.set(key, entry);
      }
    }
    // When TMDB metadata is available, require theatrical release (excludes TV series & streaming-only)
    const passesTheatricalCheck = hasTheatricalMetadata
      ? entry.isTheatrical === true
      : true;
    if (entry.year === targetYear && passesTheatricalCheck) {
      const prev = currentYearMap.get(key);
      if (!prev || (entry.rating ?? -1) > (prev.rating ?? -1)) {
        currentYearMap.set(key, entry);
      }
    }
  }

  const sortByRatingThenDate = (a: FilmEntry, b: FilmEntry) => {
    const rDiff = (b.rating ?? -1) - (a.rating ?? -1);
    if (rDiff !== 0) return rDiff;
    const likedDiff = (b.liked ? 1 : 0) - (a.liked ? 1 : 0);
    if (likedDiff !== 0) return likedDiff;
    return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
  };

  const theaterFilms = Array.from(theaterMap.values()).sort(sortByRatingThenDate);
  const currentYearReleases = Array.from(currentYearMap.values()).sort(
    sortByRatingThenDate
  );

  // Most rewatched films (watched 2+ times in this scope OR marked as rewatch)
  const rewatchGroup = new Map<
    string,
    { film: FilmEntry; watchCount: number; isRewatchFlag: boolean }
  >();
  for (const entry of entries) {
    const key = `${entry.title.toLowerCase()}__${entry.year ?? ""}`;
    const prev = rewatchGroup.get(key);
    if (!prev) {
      rewatchGroup.set(key, {
        film: entry,
        watchCount: 1,
        isRewatchFlag: entry.rewatch,
      });
    } else {
      const betterBase =
        (entry.rating ?? -1) >= (prev.film.rating ?? -1) &&
        (entry.posterUrl || !prev.film.posterUrl)
          ? entry
          : prev.film;
      const betterFilm =
        prev.film.liked || entry.liked
          ? { ...betterBase, liked: true }
          : betterBase;
      rewatchGroup.set(key, {
        film: betterFilm,
        watchCount: prev.watchCount + 1,
        isRewatchFlag: prev.isRewatchFlag || entry.rewatch,
      });
    }
  }

  const mostRewatched: RewatchSummaryItem[] = Array.from(rewatchGroup.values())
    .filter((item) => item.watchCount >= 2 || item.isRewatchFlag)
    .sort((a, b) => {
      if (b.watchCount !== a.watchCount) return b.watchCount - a.watchCount;
      const rDiff = (b.film.rating ?? -1) - (a.film.rating ?? -1);
      if (rDiff !== 0) return rDiff;
      const likedDiff = (b.film.liked ? 1 : 0) - (a.film.liked ? 1 : 0);
      if (likedDiff !== 0) return likedDiff;
      return (b.film.watchedDate ?? "").localeCompare(a.film.watchedDate ?? "");
    });

  // Decades breakdown (Cinema Time Machine)
  const decadeMap = new Map<number, number>();
  let yearTaggedCount = 0;
  for (const e of entries) {
    if (e.year && e.year >= 1880 && e.year <= 2100) {
      const dec = Math.floor(e.year / 10) * 10;
      decadeMap.set(dec, (decadeMap.get(dec) ?? 0) + 1);
      yearTaggedCount += 1;
    }
  }
  const decades = Array.from(decadeMap.entries())
    .map(([decadeStart, count]) => ({
      label: `${decadeStart}s`,
      decadeStart,
      count,
      percentage: yearTaggedCount > 0 ? Math.round((count / yearTaggedCount) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || b.decadeStart - a.decadeStart)
    .slice(0, 5);

  // Extremes: Oldest, Longest, Shortest films
  const withYear = entries.filter((e) => e.year && e.year >= 1880);
  const oldestFilm =
    withYear.length > 0
      ? [...withYear].sort((a, b) => {
          const yDiff = (a.year ?? 9999) - (b.year ?? 9999);
          if (yDiff !== 0) return yDiff;
          return (b.rating ?? -1) - (a.rating ?? -1);
        })[0]
      : null;

  const withRuntime = entries.filter((e) => e.runtime && e.runtime > 0);
  const longestFilm =
    withRuntime.length > 0
      ? [...withRuntime].sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0))[0]
      : null;

  const featureRuntimes = withRuntime.filter((e) => (e.runtime ?? 0) >= 35);
  const shortPool = featureRuntimes.length > 0 ? featureRuntimes : withRuntime;
  const shortestFilm =
    shortPool.length > 0
      ? [...shortPool].sort((a, b) => (a.runtime ?? 9999) - (b.runtime ?? 9999))[0]
      : null;

  // Cinema Habits: Longest Streak, Biggest Marathon Day, Favorite Weekday
  const byDate = new Map<string, FilmEntry[]>();
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const e of entries) {
    if (!e.watchedDate) continue;
    const list = byDate.get(e.watchedDate) ?? [];
    list.push(e);
    byDate.set(e.watchedDate, list);
    const dt = new Date(`${e.watchedDate}T12:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      weekdayCounts[dt.getDay()] += 1;
    }
  }

  let biggestDay: { date: string; count: number; films: FilmEntry[] } | null = null;
  for (const [date, films] of byDate.entries()) {
    if (!biggestDay || films.length > biggestDay.count) {
      biggestDay = { date, count: films.length, films };
    }
  }

  const sortedDates = Array.from(byDate.keys()).sort();
  let longestStreak = sortedDates.length > 0 ? 1 : 0;
  let curStreak = sortedDates.length > 0 ? 1 : 0;
  for (let i = 1; i < sortedDates.length; i++) {
    const prevMs = Date.parse(`${sortedDates[i - 1]}T00:00:00Z`);
    const curMs = Date.parse(`${sortedDates[i]}T00:00:00Z`);
    const diffDays = Math.round((curMs - prevMs) / 86400000);
    if (diffDays === 1) {
      curStreak += 1;
      if (curStreak > longestStreak) longestStreak = curStreak;
    } else if (diffDays > 1) {
      curStreak = 1;
    }
  }

  let favoriteWeekday: { dayIndex: number; count: number } | null = null;
  weekdayCounts.forEach((count, dayIndex) => {
    if (count > 0 && (!favoriteWeekday || count > favoriteWeekday.count)) {
      favoriteWeekday = { dayIndex, count };
    }
  });

  return {
    scopeLabel,
    totalFilms,
    uniqueFilms,
    rewatches,
    avgPerWeek,
    totalMinutes,
    totalHours,
    totalDays,
    ratedCount,
    unratedCount,
    avgRating,
    modeRating,
    criticPersona: getCriticPersona(avgRating),
    ratingBuckets,
    monthlyBuckets,
    peakMonth,
    peakMonths,
    quietMonth,
    topGenres,
    topCountries,
    topDirectors,
    topActors,
    topActresses,
    firstFilm,
    lastFilm,
    fiveStarFilms,
    reviewCount,
    featuredReview,
    featuredReviewReason,
    top4OfYear,
    theaterFilms,
    currentYearReleases,
    mostRewatched,
    decades,
    oldestFilm,
    longestFilm,
    shortestFilm,
    longestStreak,
    biggestDay,
    favoriteWeekday,
    hasEnrichment,
  };
}

/**
 * Strip raw HTML tags (e.g. <blockquote>, <i>, <p>, <br>) and decode common
 * HTML entities that Letterboxd includes in reviews.csv exports.
 */
export function cleanReviewText(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/\s*(p|blockquote|div|li)\s*>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}
