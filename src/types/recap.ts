export interface FilmEntry {
  id: string;
  title: string;
  year: number | null;
  watchedDate: string | null; // ISO YYYY-MM-DD
  rating: number | null; // 0.5 to 5.0 in 0.5 increments
  rewatch: boolean;
  liked: boolean;
  tags?: string[];
  review: string | null;
  letterboxdUrl?: string;
  slug?: string;
  tmdbId?: number | null;
  posterUrl?: string | null;
  // Enriched via TMDB (or included in demo)
  runtime?: number | null; // minutes
  genres?: string[];
  countries?: string[];
  director?: string | null;
  directorPhoto?: string | null;
  actors?: Array<{ name: string; photoUrl?: string | null }>; // Male (TMDB gender === 2)
  actresses?: Array<{ name: string; photoUrl?: string | null }>; // Female (TMDB gender === 1)
  isTheatrical?: boolean | null; // True when TMDB release_dates includes theatrical (type 2 or 3)
}

export interface ProfileInfo {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  favorites: Array<{
    title: string;
    year: number | null;
    posterUrl?: string | null;
    letterboxdUrl?: string;
  }>;
}

export type DataSource = "link" | "rss-fallback" | "zip" | "csv" | "demo";

export interface RecapPayload {
  source: DataSource;
  year: number;
  profile: ProfileInfo;
  entries: FilmEntry[];
  warnings: string[];
  tmdbEnabled?: boolean;
  hasFullArchive?: boolean;
  /** True when only the latest RSS logs (max 50) could be loaded */
  isPartial?: boolean;
  feedRange?: { from: string | null; to: string | null } | null;
}

export interface RatingBucket {
  key: string; // "5.0", "4.5", ..., "0.5", "unrated"
  label: string;
  value: number | null;
  count: number;
  percentage: number;
  films: FilmEntry[];
}

export interface BreakdownSampleFilm {
  id: string;
  title: string;
  year: number | null;
  posterUrl?: string | null;
  rating: number | null;
}

export interface BreakdownItem {
  name: string;
  count: number;
  percentage: number;
  photoUrl?: string | null;
  avgRating?: number | null;
  sampleFilms?: BreakdownSampleFilm[];
}

export interface MonthBucket {
  monthIndex: number; // 0-11
  shortLabel: string;
  fullLabel: string;
  count: number;
  films: FilmEntry[];
}

export interface RewatchSummaryItem {
  film: FilmEntry;
  watchCount: number;
  isRewatchFlag: boolean;
}

export interface DecadeBucket {
  label: string; // e.g. "2020s", "1990s"
  decadeStart: number;
  count: number;
  percentage: number;
}

export interface ComputedStats {
  scopeLabel: string;
  totalFilms: number;
  uniqueFilms: number;
  rewatches: number;
  avgPerWeek: number;
  totalMinutes: number;
  totalHours: number;
  totalDays: number;
  ratedCount: number;
  unratedCount: number;
  avgRating: number | null;
  modeRating: RatingBucket | null;
  criticPersona: {
    title: string;
    subtitle: string;
  };
  ratingBuckets: RatingBucket[];
  monthlyBuckets: MonthBucket[];
  peakMonth: MonthBucket | null;
  peakMonths: MonthBucket[];
  quietMonth: MonthBucket | null;
  topGenres: BreakdownItem[];
  topCountries: BreakdownItem[];
  topDirectors: BreakdownItem[];
  topActors: BreakdownItem[];
  topActresses: BreakdownItem[];
  firstFilm: FilmEntry | null;
  lastFilm: FilmEntry | null;
  fiveStarFilms: FilmEntry[];
  reviewCount: number;
  featuredReview: FilmEntry | null;
  featuredReviewReason: string | null;
  top4OfYear: FilmEntry[];
  theaterFilms: FilmEntry[];
  currentYearReleases: FilmEntry[];
  mostRewatched: RewatchSummaryItem[];
  decades: DecadeBucket[];
  oldestFilm: FilmEntry | null;
  longestFilm: FilmEntry | null;
  shortestFilm: FilmEntry | null;
  longestStreak: number;
  biggestDay: { date: string; count: number; films: FilmEntry[] } | null;
  favoriteWeekday: { dayIndex: number; count: number } | null;
  hasEnrichment: boolean;
}
