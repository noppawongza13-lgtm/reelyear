"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Play,
  Share2,
  RotateCcw,
  Search,
  Star,
  Globe,
  Clapperboard,
  AlertTriangle,
  Info,
  X,
  Users,
  Video,
  Ticket,
  Repeat,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  Quote,
} from "lucide-react";
import type { ComputedStats, FilmEntry, RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import {
  CRITIC_PERSONAS,
  DASHBOARD_EXTRA_COPY,
  SHORT_MONTHS,
  formatIntroOwner,
  getPersonaKey,
} from "@/lib/i18n/recap-copy";
import { cleanReviewText, formatDateShort, formatStars } from "@/lib/stats";
import { proxyImg } from "@/lib/image-proxy";
import { TicketCard } from "./TicketCard";
import { PosterThumb } from "./PosterThumb";
import { AttributionFooter } from "./AttributionFooter";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { CountryFlag, getCountryBarBackground } from "./CountryPassportArt";

interface DashboardViewProps {
  payload: RecapPayload;
  entries: FilmEntry[];
  stats: ComputedStats;
  scope: "year" | "all";
  onChangeScope: (scope: "year" | "all") => void;
  availableYears?: number[];
  onChangeYear?: (year: number) => void;
  allTimeProgress?: { done: number; total: number } | null;
  onReplayStory: () => void;
  onOpenExport: () => void;
  onReset: () => void;
}

/**
 * Proxied person headshot with graceful initial-monogram fallback on error.
 */
function PersonAvatar({
  name,
  photoUrl,
  size = "h-8 w-8",
}: {
  name: string;
  photoUrl?: string | null;
  size?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = !failed && photoUrl ? proxyImg(photoUrl) ?? photoUrl : null;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  if (src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${size} shrink-0 rounded-full border border-[#F2ECE1]/18 object-cover`}
      />
    );
  }

  return (
    <span
      className={`${size} font-mono-tech flex shrink-0 items-center justify-center rounded-full border border-[#F2ECE1]/15 bg-[#191b22] text-[10px] font-bold text-[#F2ECE1]/65`}
    >
      {initials || "?"}
    </span>
  );
}

function PlateHeader({
  code,
  icon,
  title,
  sub,
  right,
  isWideScript,
}: {
  code: string;
  icon?: React.ReactNode;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  isWideScript: boolean;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[#F2ECE1]/12 pb-3">
      <div className="min-w-0">
        <p className="font-mono-tech mb-1 inline-flex items-center gap-1.5 text-[8.5px] font-bold tracking-[0.2em] text-[#F2ECE1]/42 uppercase">
          {icon}
          <span>{code}</span>
        </p>
        <h2
          className={`font-display text-[#F2ECE1] ${
            isWideScript ? "text-2xl leading-snug" : "text-3xl leading-none"
          }`}
        >
          {title}
        </h2>
        {sub && <p className="mt-1 text-xs text-[#F2ECE1]/55">{sub}</p>}
      </div>
      {right && <div className="ml-auto shrink-0">{right}</div>}
    </div>
  );
}

function ReviewCornerBadge({ label }: { label: string }) {
  return (
    <span
      title={label}
      className="font-mono-tech pointer-events-none absolute top-1.5 right-1.5 z-10 inline-flex items-center gap-1 rounded-[3px] border border-[#FFD859]/55 bg-[#0E0F12]/90 px-1.5 py-0.5 text-[7.5px] font-bold tracking-[0.1em] text-[#FFD859] uppercase shadow-sm"
    >
      <Quote className="h-2.5 w-2.5" />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

function FilmReviewModal({
  film,
  onClose,
  extra,
  unratedLabel,
  isWideScript,
}: {
  film: FilmEntry;
  onClose: () => void;
  extra: (typeof DASHBOARD_EXTRA_COPY)["en"];
  unratedLabel: string;
  isWideScript: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const reviewText = cleanReviewText(film.review);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/84 p-3 sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-[6px] border border-[#F2ECE1]/20 bg-[#111216] shadow-[0_32px_100px_rgba(0,0,0,0.88)]"
      >
        {/* Top 35mm sprocket accent */}
        <div className="sprocket-rail-x mx-4 mt-2.5 shrink-0 opacity-40" aria-hidden="true" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#F2ECE1]/12 px-4 py-2.5 sm:px-5">
          <span className="font-mono-tech inline-flex items-center gap-1.5 text-[9px] font-bold tracking-[0.2em] text-[#FFD859] uppercase">
            <Quote className="h-3 w-3" />
            {extra.reviewBadge} · {film.year ?? "35MM"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F2ECE1]/18 text-[#F2ECE1]/70 transition-colors hover:border-[#FF8000] hover:text-[#FF8000]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Film Info + Poster */}
        <div className="flex shrink-0 gap-3.5 border-b border-[#F2ECE1]/12 bg-[#0B0C0F]/70 p-4 sm:gap-4 sm:p-5">
          <div className="w-20 shrink-0 sm:w-24">
            <PosterThumb
              title={film.title}
              year={film.year}
              posterUrl={film.posterUrl}
              className="border-[#F2ECE1]/22 shadow-md"
            />
          </div>
          <div className="flex min-w-0 flex-1 flex-col justify-between">
            <div>
              <h3
                className={`font-display text-[#F2ECE1] ${
                  isWideScript
                    ? "text-xl leading-snug sm:text-2xl"
                    : "text-2xl leading-tight sm:text-3xl"
                }`}
              >
                {film.title}
              </h3>
              {film.director && (
                <p className="mt-1 text-xs text-[#F2ECE1]/65">
                  <span className="font-mono-tech text-[10px] text-[#F2ECE1]/42 uppercase">
                    {extra.directorLabel}:{" "}
                  </span>
                  {film.director}
                </p>
              )}
              {film.genres && film.genres.length > 0 && (
                <p className="font-mono-tech mt-1 truncate text-[10px] text-[#40BCF4]/85">
                  {film.genres.slice(0, 3).join(" · ")}
                </p>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#00E054]">
                {film.rating !== null ? formatStars(film.rating) : (
                  <span className="font-mono-tech text-[10px] text-[#F2ECE1]/40">
                    {unratedLabel}
                  </span>
                )}
              </span>
              {film.watchedDate && (
                <span className="font-mono-tech text-[10px] text-[#F2ECE1]/50">
                  · {extra.watchedOnLabel} {formatDateShort(film.watchedDate)}
                </span>
              )}
              {film.rewatch && (
                <span className="font-mono-tech rounded-[2px] border border-[#40BCF4]/40 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#40BCF4]">
                  {extra.tagRewatch}
                </span>
              )}
              {film.liked && (
                <span className="font-mono-tech rounded-[2px] border border-[#FF8000]/45 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#FF8000]">
                  {extra.tagLiked}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Full Review Body */}
        <div className="scroll-area scroll-dark min-h-0 flex-1 px-4 py-4 sm:px-5 sm:py-5">
          {reviewText ? (
            <p className="font-review whitespace-pre-line text-sm leading-relaxed text-[#F2ECE1]/92 sm:text-[15px]">
              “{reviewText}”
            </p>
          ) : (
            <p className="py-4 text-center text-xs text-[#F2ECE1]/45">
              {extra.noReviewText}
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface DrilldownSelection {
  code: string;
  accent: string;
  title: string;
  subtitle: string;
  photoUrl?: string | null;
  countryName?: string;
  films: FilmEntry[];
}

/**
 * 35mm Film Archive Dossier modal showing all films matching a clicked
 * chart row/bar (rating, month, genre, country, director, or cast member).
 */
function PlateDrilldownModal({
  selection,
  onClose,
  onSelectFilm,
  unratedLabel,
  isWideScript,
  lockEscape,
}: {
  selection: DrilldownSelection;
  onClose: () => void;
  onSelectFilm: (film: FilmEntry) => void;
  unratedLabel: string;
  isWideScript: boolean;
  lockEscape: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !lockEscape) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, lockEscape]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-3 sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[86dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border border-[#F2ECE1]/20 bg-[#111216] shadow-[0_32px_100px_rgba(0,0,0,0.9)]"
      >
        {/* Top 35mm sprocket accent */}
        <div className="sprocket-rail-x mx-4 mt-2.5 shrink-0 opacity-40" aria-hidden="true" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#F2ECE1]/12 bg-[#0B0C0F]/65 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {selection.photoUrl !== undefined && (
              <PersonAvatar
                name={selection.title}
                photoUrl={selection.photoUrl}
                size="h-10 w-10"
              />
            )}
            {selection.countryName && (
              <CountryFlag
                country={selection.countryName}
                className="h-6 w-9 shrink-0 rounded-[2px] border border-[#F2ECE1]/15"
              />
            )}
            <div className="min-w-0">
              <p
                className="font-mono-tech text-[9px] font-bold tracking-[0.2em] uppercase"
                style={{ color: selection.accent }}
              >
                {selection.code}
              </p>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h3
                  className={`font-display truncate text-[#F2ECE1] ${
                    isWideScript ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
                  }`}
                >
                  {selection.title}
                </h3>
                <span className="font-mono-tech shrink-0 text-[11px] font-semibold text-[#F2ECE1]/60">
                  {selection.subtitle}
                </span>
              </div>
            </div>
          </div>

          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.92 }}
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#F2ECE1]/18 text-[#F2ECE1]/70 transition-colors hover:border-[#FF8000] hover:text-[#FF8000]"
          >
            <X className="h-4 w-4" />
          </motion.button>
        </div>

        {/* Film Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {selection.films.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#F2ECE1]/45">—</p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {selection.films.map((film, idx) => {
                const hasReview = Boolean(cleanReviewText(film.review));
                return (
                  <motion.button
                    key={`${film.id}-${film.watchedDate ?? idx}`}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(idx * 0.02, 0.24),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onSelectFilm(film)}
                    className="group flex items-center gap-3 rounded-[5px] border border-[#F2ECE1]/12 bg-[#0B0C0F]/80 p-2.5 text-left transition-colors hover:border-[#FF8000]/55 hover:bg-[#16181F]"
                  >
                    <div className="w-11 shrink-0 sm:w-12">
                      <PosterThumb
                        title={film.title}
                        year={film.year}
                        posterUrl={film.posterUrl}
                        className="border-[#F2ECE1]/18"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#FF8000]">
                        {film.title}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        {film.year && (
                          <span className="font-mono-tech text-[#F2ECE1]/45">
                            {film.year}
                          </span>
                        )}
                        {film.runtime && film.runtime > 0 ? (
                          <span className="font-mono-tech text-[#40BCF4]/85">
                            {film.runtime}m
                          </span>
                        ) : null}
                        {film.rating !== null ? (
                          <span className="font-bold text-[#00E054]">
                            {formatStars(film.rating)}
                          </span>
                        ) : (
                          <span className="font-mono-tech text-[10px] text-[#F2ECE1]/35">
                            {unratedLabel}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        {film.watchedDate && (
                          <span className="font-mono-tech text-[10px] text-[#F2ECE1]/45">
                            {formatDateShort(film.watchedDate)}
                          </span>
                        )}
                        {hasReview && (
                          <span className="font-mono-tech inline-flex items-center gap-1 rounded-[2px] bg-[#FFD859]/12 px-1.5 py-0.5 text-[9px] font-bold text-[#FFD859]">
                            <Quote className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#F2ECE1]/25 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF8000]" />
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function DashboardView({
  payload,
  entries,
  stats,
  scope,
  onChangeScope,
  availableYears = [],
  onChangeYear,
  allTimeProgress,
  onReplayStory,
  onOpenExport,
  onReset,
}: DashboardViewProps) {
  const { t: en, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const localizedPersona = CRITIC_PERSONAS[locale][getPersonaKey(stats.avgRating)];
  const shortMonths = SHORT_MONTHS[locale];
  const extra = useMemo(() => {
    const base = DASHBOARD_EXTRA_COPY[locale];
    if (payload.year === 2026) return base;
    const yr = String(payload.year);
    return {
      ...base,
      watchedYearTitle: base.watchedYearTitle.replace(/2026/g, yr),
      tabAllWatched: base.tabAllWatched.replace(/2026/g, yr),
      tabTheatrical: base.tabTheatrical.replace(/2026/g, yr),
    };
  }, [locale, payload.year]);

  const numericScopeYear = Number.parseInt(stats.scopeLabel, 10);
  const localizedOwner = !Number.isNaN(numericScopeYear)
    ? formatIntroOwner(locale, payload.profile.displayName, numericScopeYear)
    : null;

  const [selectedLogYear, setSelectedLogYear] = useState<string>("all");
  const [onlyReviewed, setOnlyReviewed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "rating" | "title">("date");
  const [highlightPage, setHighlightPage] = useState(0);
  const [galleryPage, setGalleryPage] = useState(0);
  const [galleryDir, setGalleryDir] = useState(1);
  const [yearGalleryTab, setYearGalleryTab] = useState<"all" | "theatrical">("all");
  const [logPage, setLogPage] = useState(0);
  const [selectedFilm, setSelectedFilm] = useState<FilmEntry | null>(null);
  const [drilldown, setDrilldown] = useState<DrilldownSelection | null>(null);
  const [isDesktop, setIsDesktop] = useState(true);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const yearMenuRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!yearMenuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (yearMenuRef.current && !yearMenuRef.current.contains(e.target as Node)) {
        setYearMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setYearMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [yearMenuOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const galleryPageSize = isDesktop ? 12 : 6;
  const logPageSize = 10;

  // All unique films across the current scope for All-Time Poster Gallery
  const allTimeUniqueFilms = useMemo(() => {
    const seen = new Set<string>();
    return [...entries]
      .sort((a, b) => {
        const rDiff = (b.rating ?? -1) - (a.rating ?? -1);
        if (rDiff !== 0) return rDiff;
        const pDiff = (b.posterUrl ? 1 : 0) - (a.posterUrl ? 1 : 0);
        if (pDiff !== 0) return pDiff;
        return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
      })
      .filter((f) => {
        const k = `${f.title.toLowerCase()}__${f.year ?? ""}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  }, [entries]);

  const maxRatingCount = Math.max(1, ...stats.ratingBuckets.map((b) => b.count));
  const maxMonthCount = Math.max(1, ...stats.monthlyBuckets.map((m) => m.count));

  // Year-over-Year comparison (when the archive has logs from the previous year)
  const prevYear = payload.year - 1;
  const yoyComparison = useMemo(() => {
    if (scope !== "year") return null;
    const prevEntries = payload.entries.filter((e) =>
      e.watchedDate?.startsWith(`${prevYear}-`)
    );
    if (prevEntries.length === 0) return null;
    const prevRated = prevEntries.filter((e) => e.rating !== null);
    const prevAvg =
      prevRated.length > 0
        ? prevRated.reduce((s, e) => s + (e.rating ?? 0), 0) / prevRated.length
        : null;
    const prevRewatches = prevEntries.filter((e) => e.rewatch).length;
    return {
      prevCount: prevEntries.length,
      countDelta: stats.totalFilms - prevEntries.length,
      prevAvg,
      avgDelta:
        stats.avgRating !== null && prevAvg !== null
          ? stats.avgRating - prevAvg
          : null,
      prevRewatches,
      rewatchDelta: stats.rewatches - prevRewatches,
    };
  }, [payload.entries, prevYear, scope, stats.totalFilms, stats.avgRating, stats.rewatches]);

  // Available watch-year buckets for All Time filtering
  const watchYearTabs = useMemo(() => {
    if (scope !== "all") return [];
    const counts = new Map<string, number>();
    for (const f of entries) {
      const y = f.watchedDate ? f.watchedDate.slice(0, 4) : "undated";
      counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    const years = Array.from(counts.entries())
      .filter(([k]) => k !== "undated")
      .sort((a, b) => b[0].localeCompare(a[0]));
    const undated = counts.get("undated") ?? 0;
    const result = years.map(([key, count]) => ({ key, label: key, count }));
    if (undated > 0) {
      result.push({ key: "undated", label: extra.undated, count: undated });
    }
    return result;
  }, [entries, scope, extra.undated]);

  // Standout 8-film 35mm contact strip for visual energy near the top
  const highlightStrip = useMemo(() => {
    const seen = new Set<string>();
    return [...entries]
      .sort((a, b) => {
        const pDiff = (b.posterUrl ? 1 : 0) - (a.posterUrl ? 1 : 0);
        if (pDiff !== 0) return pDiff;
        const rDiff = (b.rating ?? -1) - (a.rating ?? -1);
        if (rDiff !== 0) return rDiff;
        const lDiff = (b.liked ? 1 : 0) - (a.liked ? 1 : 0);
        if (lDiff !== 0) return lDiff;
        return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
      })
      .filter((f) => {
        const k = `${f.title.toLowerCase()}__${f.year ?? ""}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 20);
  }, [entries]);

  const highlightPageSize = 4;
  const totalHighlightPages = Math.max(
    1,
    Math.ceil(highlightStrip.length / highlightPageSize)
  );
  const safeHighlightPage = Math.min(highlightPage, totalHighlightPages - 1);
  const visibleHighlights = highlightStrip.slice(
    safeHighlightPage * highlightPageSize,
    safeHighlightPage * highlightPageSize + highlightPageSize
  );

  const reviewedCount = useMemo(
    () => entries.filter((f) => Boolean(cleanReviewText(f.review))).length,
    [entries]
  );

  const filteredFilms = useMemo(() => {
    let list = entries;

    if (onlyReviewed) {
      list = list.filter((f) => Boolean(cleanReviewText(f.review)));
    }

    if (scope === "all" && selectedLogYear !== "all") {
      if (selectedLogYear === "undated") {
        list = list.filter((f) => !f.watchedDate);
      } else {
        list = list.filter((f) => f.watchedDate?.startsWith(`${selectedLogYear}-`));
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          (f.director && f.director.toLowerCase().includes(q)) ||
          (f.genres && f.genres.some((g) => g.toLowerCase().includes(q)))
      );
    }

    return [...list].sort((a, b) => {
      if (sortBy === "rating") return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === "title") return a.title.localeCompare(b.title);
      return (b.watchedDate ?? "").localeCompare(a.watchedDate ?? "");
    });
  }, [entries, onlyReviewed, selectedLogYear, scope, searchQuery, sortBy]);

  const totalLogPages = Math.max(1, Math.ceil(filteredFilms.length / logPageSize));
  const safeLogPage = Math.min(logPage, totalLogPages - 1);
  const visibleFilms = filteredFilms.slice(
    safeLogPage * logPageSize,
    safeLogPage * logPageSize + logPageSize
  );

  const plateClass = "rounded-[6px] border border-[#F2ECE1]/14 bg-[#111216] p-5 sm:p-6";

  const openDrilldown = (
    item: DrilldownSelection,
    dateOrder: "asc" | "desc" = "desc"
  ) => {
    const sorted = [...item.films].sort((a, b) => {
      const dateA = a.watchedDate ?? (dateOrder === "asc" ? "9999-99-99" : "");
      const dateB = b.watchedDate ?? (dateOrder === "asc" ? "9999-99-99" : "");
      const dateCmp =
        dateOrder === "asc" ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
      if (dateCmp !== 0) return dateCmp;
      return (b.rating ?? -1) - (a.rating ?? -1);
    });
    setDrilldown({ ...item, films: sorted });
  };

  const handleScopeSwitch = (next: "year" | "all") => {
    onChangeScope(next);
    setDrilldown(null);
    setSelectedLogYear("all");
    setYearGalleryTab("all");
    setHighlightPage(0);
    setGalleryPage(0);
    setLogPage(0);
  };

  return (
    <div className="relative min-h-screen bg-[#0E0F12] px-4 py-6 sm:px-6 sm:py-8 md:px-10">
      {/* Subtle warm top projector wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-0 h-56 opacity-60"
        style={{
          background:
            "radial-gradient(ellipse 70% 100% at 50% 0%, rgba(255,128,0,0.09) 0%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Top 35mm archival sprocket rail */}
        <div className="sprocket-rail-x mb-5 opacity-45" aria-hidden="true" />

        {/* ================= DOSSIER HEADER (z-40 so LanguageSwitcher never gets clipped) ================= */}
        <header className="relative z-40 flex flex-col justify-between gap-5 border-b border-[#F2ECE1]/16 pb-6 lg:flex-row lg:items-end">
          <div className="flex min-w-0 flex-1 items-start gap-4">
            {/* Clean Member Avatar */}
            <div className="hidden shrink-0 sm:block">
              <PersonAvatar
                name={payload.profile.displayName}
                photoUrl={payload.profile.avatarUrl}
                size="h-14 w-14"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-tech truncate text-[10px] font-bold tracking-[0.24em] text-[#FF8000] uppercase">
                  {en.dashboard.overviewEyebrow} · @{payload.profile.username.toUpperCase()}
                </p>
                <div className="shrink-0 lg:hidden">
                  <LanguageSwitcher />
                </div>
              </div>
              <h1
                className={`font-display mt-1 text-[#F2ECE1] ${
                  isWideScript
                    ? "text-3xl leading-snug sm:text-5xl"
                    : "text-4xl leading-none sm:text-6xl"
                }`}
              >
                {localizedOwner ? (
                  localizedOwner.accentFirst && localizedOwner.prefix ? (
                    <>
                      <span className={`text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}>
                        {localizedOwner.prefix}
                      </span>{" "}
                      {localizedOwner.main}
                    </>
                  ) : (
                    <>
                      {localizedOwner.main}
                      <span className={`text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}>
                        {localizedOwner.accent}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    {payload.profile.displayName}
                    <span className={`text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}>
                      {" "}· {scope === "all" ? en.dashboard.scopeAll : stats.scopeLabel}
                    </span>
                  </>
                )}
              </h1>
              {payload.profile.bio && (
                <p className="font-review mt-1.5 max-w-xl text-xs leading-relaxed text-[#F2ECE1]/60 sm:text-sm">
                  {payload.profile.bio}
                </p>
              )}
            </div>
          </div>

          {/* Crisp Architectural Controls Bar */}
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0 lg:flex-nowrap">
            <div className="hidden lg:block">
              <LanguageSwitcher />
            </div>

            {payload.hasFullArchive && (
              <div className="col-span-2 flex flex-wrap items-center gap-2 sm:inline-flex sm:w-auto">
                {availableYears.length > 1 && onChangeYear && (
                  <div ref={yearMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setYearMenuOpen((o) => !o)}
                      aria-expanded={yearMenuOpen}
                      aria-label={`Select recap year (${payload.year})`}
                      className={`font-mono-tech inline-flex h-[34px] items-center gap-1.5 rounded-[4px] border px-3 text-xs font-bold tracking-[0.08em] transition-colors ${
                        yearMenuOpen
                          ? "border-[#FF8000] bg-[#FF8000]/16 text-[#FF8000]"
                          : "border-[#FF8000]/45 bg-[#111216] text-[#FF8000] hover:border-[#FF8000]"
                      }`}
                    >
                      <span>{payload.year}</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                          yearMenuOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence>
                      {yearMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.96 }}
                          transition={{ duration: 0.16 }}
                          className="scroll-area scroll-dark absolute left-0 z-50 mt-1.5 grid max-h-52 min-w-[132px] grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-[#F2ECE1]/18 bg-[#14161c] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)]"
                        >
                          {availableYears.map((yr) => {
                            const active = yr === payload.year;
                            return (
                              <button
                                key={yr}
                                type="button"
                                onClick={() => {
                                  setYearMenuOpen(false);
                                  if (yr !== payload.year) {
                                    setDrilldown(null);
                                    setSelectedLogYear("all");
                                    setYearGalleryTab("all");
                                    setHighlightPage(0);
                                    setGalleryPage(0);
                                    onChangeYear(yr);
                                  }
                                }}
                                className={`font-mono-tech rounded-lg px-2 py-1.5 text-center text-[11px] font-bold tracking-[0.08em] transition-colors ${
                                  active
                                    ? "bg-[#FF8000] text-[#0E0F12]"
                                    : "text-[#F2ECE1]/78 hover:bg-[#F2ECE1]/10 hover:text-[#F2ECE1]"
                                }`}
                              >
                                {yr}
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <div className="relative grid flex-1 grid-cols-2 rounded-[4px] border border-[#F2ECE1]/18 bg-[#111216] p-0.5 sm:inline-flex sm:flex-none">
                  {(
                    [
                      { id: "year", label: en.dashboard.scope2026 },
                      { id: "all", label: en.dashboard.scopeAll },
                    ] as const
                  ).map((item) => {
                    const active = scope === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleScopeSwitch(item.id)}
                        className={`relative z-10 rounded-[3px] px-3 py-2 text-xs font-bold transition-colors sm:py-1.5 ${
                          active
                            ? "text-[#141414]"
                            : "text-[#F2ECE1]/58 hover:text-[#F2ECE1]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="dashboard-scope-pill"
                            transition={{ type: "spring", stiffness: 360, damping: 30 }}
                            className="absolute inset-0 -z-10 rounded-[3px] bg-[#F2ECE1]"
                          />
                        )}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onReplayStory}
              className="inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#F2ECE1]/20 bg-[#111216] px-3.5 py-2.5 text-xs font-semibold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] sm:py-2"
            >
              <Play className="h-3.5 w-3.5" />
              {en.dashboard.replayStory}
            </button>
            <button
              type="button"
              onClick={onOpenExport}
              className="inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#FF8000] px-3.5 py-2.5 text-xs font-bold text-[#0E0F12] transition-colors hover:bg-[#ff9933] sm:py-2"
            >
              <Share2 className="h-3.5 w-3.5" />
              {en.dashboard.exportCard}
            </button>
            <button
              type="button"
              onClick={onReset}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#F2ECE1]/15 px-3 py-2 text-xs text-[#F2ECE1]/65 transition-colors hover:border-[#F2ECE1]/35 hover:text-[#F2ECE1] sm:col-span-1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {en.dashboard.newReel}
            </button>
          </div>
        </header>

        {/* Live All-Time TMDB Enrichment Progress Banner */}
        {allTimeProgress && (
          <div className="mt-4 flex items-center justify-between gap-3 border-l-2 border-[#40BCF4] bg-[#111216] px-4 py-2.5 text-xs text-[#F2ECE1]/80">
            <span className="inline-flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#40BCF4]" />
              {extra.enrichingAllTime}…
            </span>
            <span className="font-mono-tech text-[10px] font-bold text-[#40BCF4]">
              {allTimeProgress.done} / {allTimeProgress.total}
            </span>
          </div>
        )}

        {/* Warnings */}
        {payload.warnings.length > 0 && (
          <div className="mt-4 flex items-start gap-3 border-l-2 border-[#FF8000] bg-[#111216] px-4 py-3 text-xs leading-relaxed text-[#ffd2a6]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8000]" />
            <div className="space-y-1">
              {payload.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={scope}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* ================= BOX-OFFICE LEDGER ROW (TicketCard stamp header fixed!) ================= */}
        <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.16 }}
            onClick={() =>
              openDrilldown({
                code: `BOX OFFICE · ${scope === "all" ? "ALL TIME" : payload.year}`,
                accent: "#FF8000",
                title: en.dashboard.statsFilms,
                subtitle: `${stats.totalFilms} ${
                  stats.totalFilms === 1 ? en.story.units.film : en.story.units.films
                }`,
                films: entries,
              })
            }
            className="text-left focus:outline-none lg:col-span-3"
          >
            <TicketCard
              className="h-full"
              headerLeft="BOX OFFICE · TOTAL"
              stampText={scope === "all" ? "ALL TIME" : String(payload.year)}
              showBarcode
              year={payload.year}
            >
              <div className="px-5 py-4">
                <p className="font-mono-tech text-[9.5px] font-bold tracking-[0.18em] text-[#57524A] uppercase">
                  {en.dashboard.statsFilms}
                </p>
                <p className="font-display mt-1 text-6xl leading-none text-[#141414]">
                  {stats.totalFilms}
                </p>
                <p className="font-mono-tech mt-1.5 text-[10.5px] font-semibold text-[#57524A]">
                  ~{stats.avgPerWeek} {en.story.units.perWeek}
                </p>
              </div>
            </TicketCard>
          </motion.button>

          {/* Unified 4-Column Archival Film Stock Ledger */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[#F2ECE1]/12 rounded-[6px] border border-[#F2ECE1]/15 bg-[#111216] sm:grid-cols-4 sm:divide-y-0 lg:col-span-9">
            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => {
                const rated = entries
                  .filter((f) => f.rating !== null)
                  .sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
                setDrilldown({
                  code: "LEDGER 01 · RATINGS",
                  accent: "#FF8000",
                  title: en.dashboard.statsAvgRating,
                  subtitle:
                    stats.avgRating !== null
                      ? `${stats.avgRating.toFixed(2)}★ · ${rated.length} ${en.story.units.films}`
                      : `${rated.length} ${en.story.units.films}`,
                  films: rated,
                });
              }}
              className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#F2ECE1]/[0.04] focus:outline-none sm:p-5"
            >
              <div className="flex w-full items-center justify-between">
                <p className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#F2ECE1]/50 uppercase transition-colors group-hover:text-[#FF8000]">
                  {en.dashboard.statsAvgRating}
                </p>
                <span className="font-mono-tech text-[8.5px] text-[#F2ECE1]/25">01</span>
              </div>
              <p className="font-display mt-2 text-5xl leading-none text-[#FF8000] sm:text-[3.4rem]">
                {stats.avgRating !== null ? stats.avgRating.toFixed(2) : "—"}
              </p>
              <div className="mt-2">
                <p className="truncate text-xs font-bold text-[#F2ECE1]/85">
                  {localizedPersona.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-[#F2ECE1]/48">
                  {localizedPersona.subtitle}
                </p>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() =>
                openDrilldown({
                  code: "LEDGER 02 · REVIEWS",
                  accent: "#FFD859",
                  title: en.story.units.reviews,
                  subtitle: `${stats.reviewCount} ${
                    stats.reviewCount === 1 ? en.story.units.film : en.story.units.films
                  }`,
                  films: entries.filter((f) => Boolean(cleanReviewText(f.review))),
                })
              }
              className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#F2ECE1]/[0.04] focus:outline-none sm:p-5"
            >
              <div className="flex w-full items-center justify-between">
                <p className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#F2ECE1]/50 uppercase transition-colors group-hover:text-[#FFD859]">
                  {en.story.units.reviews}
                </p>
                <span className="font-mono-tech text-[8.5px] text-[#F2ECE1]/25">02</span>
              </div>
              <p className="font-display mt-2 text-5xl leading-none text-[#FFD859] sm:text-[3.4rem]">
                {stats.reviewCount}
              </p>
              <p className="mt-2 truncate text-xs text-[#F2ECE1]/60">
                {stats.totalFilms > 0
                  ? `${Math.round((stats.reviewCount / stats.totalFilms) * 100)}% ${en.story.units.ofDiary}`
                  : "—"}
              </p>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() =>
                openDrilldown({
                  code: "LEDGER 03 · REWATCHES",
                  accent: "#00E054",
                  title: en.dashboard.statsRewatches,
                  subtitle: `${stats.rewatches} ${
                    stats.rewatches === 1 ? en.story.units.film : en.story.units.films
                  }`,
                  films: entries.filter((f) => f.rewatch),
                })
              }
              className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#F2ECE1]/[0.04] focus:outline-none sm:p-5"
            >
              <div className="flex w-full items-center justify-between">
                <p className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#F2ECE1]/50 uppercase transition-colors group-hover:text-[#00E054]">
                  {en.dashboard.statsRewatches}
                </p>
                <span className="font-mono-tech text-[8.5px] text-[#F2ECE1]/25">03</span>
              </div>
              <p className="font-display mt-2 text-5xl leading-none text-[#00E054] sm:text-[3.4rem]">
                {stats.rewatches}
              </p>
              <p className="mt-2 truncate text-xs text-[#F2ECE1]/60">
                {stats.uniqueFilms} {en.story.units.films}
              </p>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => {
                const byRuntime = entries
                  .filter((f) => Boolean(f.runtime && f.runtime > 0))
                  .sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0));
                setDrilldown({
                  code: "LEDGER 04 · RUNTIME",
                  accent: "#40BCF4",
                  title: en.dashboard.statsRuntime,
                  subtitle:
                    stats.totalHours > 0
                      ? `${stats.totalHours}h · ${stats.totalDays} ${en.story.units.days}`
                      : `${byRuntime.length} ${en.story.units.films}`,
                  films: byRuntime,
                });
              }}
              className="group flex flex-col justify-between p-4 text-left transition-colors hover:bg-[#F2ECE1]/[0.04] focus:outline-none sm:p-5"
            >
              <div className="flex w-full items-center justify-between">
                <p className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#F2ECE1]/50 uppercase transition-colors group-hover:text-[#40BCF4]">
                  {en.dashboard.statsRuntime}
                </p>
                <span className="font-mono-tech text-[8.5px] text-[#F2ECE1]/25">04</span>
              </div>
              <p className="font-display mt-2 text-5xl leading-none text-[#40BCF4] sm:text-[3.4rem]">
                {stats.totalHours > 0 ? `${stats.totalHours}h` : "—"}
              </p>
              <p className="mt-2 truncate text-xs text-[#F2ECE1]/60">
                {stats.totalMinutes > 0
                  ? `${stats.totalMinutes.toLocaleString()}m · ${stats.totalDays} ${en.story.units.days}`
                  : "—"}
              </p>
            </motion.button>
          </div>
        </section>

        {/* ================= YEAR-OVER-YEAR COMPARISON STRIP (2026 vs 2025) ================= */}
        {yoyComparison && (
          <section className="mt-4 overflow-hidden rounded-[6px] border border-[#F2ECE1]/14 bg-[#111216]">
            <div className="flex items-center justify-between border-b border-[#F2ECE1]/10 px-4 py-2">
              <span className="font-mono-tech text-[9px] font-bold tracking-[0.2em] text-[#40BCF4] uppercase">
                {extra.yoyEyebrow} · {payload.year} {extra.yoyVs} {prevYear}
              </span>
              <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#F2ECE1]/45">
                {prevYear}: {yoyComparison.prevCount} {en.story.units.films}
              </span>
            </div>
            <div className="grid grid-cols-3 divide-x divide-[#F2ECE1]/10 px-2 py-2.5 text-center sm:px-4">
              <div className="px-2">
                <p className="font-mono-tech text-[8.5px] tracking-[0.14em] text-[#F2ECE1]/48 uppercase">
                  {en.dashboard.statsFilms}
                </p>
                <p
                  className={`font-display mt-0.5 text-2xl leading-none sm:text-3xl ${
                    yoyComparison.countDelta >= 0 ? "text-[#00E054]" : "text-[#FF8000]"
                  }`}
                >
                  {yoyComparison.countDelta >= 0
                    ? `+${yoyComparison.countDelta}`
                    : yoyComparison.countDelta}
                </p>
              </div>
              <div className="px-2">
                <p className="font-mono-tech text-[8.5px] tracking-[0.14em] text-[#F2ECE1]/48 uppercase">
                  {en.dashboard.statsAvgRating}
                </p>
                <p
                  className={`font-display mt-0.5 text-2xl leading-none sm:text-3xl ${
                    (yoyComparison.avgDelta ?? 0) >= 0 ? "text-[#00E054]" : "text-[#FF8000]"
                  }`}
                >
                  {yoyComparison.avgDelta !== null
                    ? `${yoyComparison.avgDelta >= 0 ? "+" : ""}${yoyComparison.avgDelta.toFixed(2)}★`
                    : "—"}
                </p>
              </div>
              <div className="px-2">
                <p className="font-mono-tech text-[8.5px] tracking-[0.14em] text-[#F2ECE1]/48 uppercase">
                  {en.dashboard.statsRewatches}
                </p>
                <p
                  className={`font-display mt-0.5 text-2xl leading-none sm:text-3xl ${
                    yoyComparison.rewatchDelta >= 0 ? "text-[#40BCF4]" : "text-[#FF8000]"
                  }`}
                >
                  {yoyComparison.rewatchDelta >= 0
                    ? `+${yoyComparison.rewatchDelta}`
                    : yoyComparison.rewatchDelta}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ================= TOP SHOWCASE: CURRENT TOP 4 (LEFT) + TOP RATED 4-FILM CAROUSEL (RIGHT) ================= */}
        {(payload.profile.favorites.length > 0 || highlightStrip.length > 0) && (
          <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {payload.profile.favorites.length > 0 && (
              <div
                className={`${plateClass} ${
                  highlightStrip.length > 0 ? "lg:col-span-6" : "lg:col-span-12"
                }`}
              >
                <PlateHeader
                  code="CORE FOUR · PROFILE"
                  title={en.dashboard.favoritesTitle}
                  sub={en.dashboard.favoritesSub}
                  isWideScript={isWideScript}
                />
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {payload.profile.favorites.map((fav, i) => {
                    const matchedEntry = entries.find(
                      (e) =>
                        e.title.toLowerCase() === fav.title.toLowerCase() &&
                        (!fav.year || !e.year || e.year === fav.year)
                    );
                    const favFilm: FilmEntry = matchedEntry ?? {
                      id: `fav-${i}-${fav.title}`,
                      title: fav.title,
                      year: fav.year,
                      watchedDate: null,
                      rating: null,
                      rewatch: false,
                      liked: true,
                      review: null,
                      posterUrl: fav.posterUrl ?? null,
                    };
                    const hasReview = Boolean(cleanReviewText(favFilm.review));
                    return (
                      <button
                        key={`${fav.title}-${i}`}
                        type="button"
                        onClick={() => setSelectedFilm(favFilm)}
                        className="group min-w-0 text-left focus:outline-none"
                      >
                        <div className="relative transition-transform duration-200 group-hover:-translate-y-0.5">
                          <PosterThumb
                            title={fav.title}
                            year={fav.year}
                            posterUrl={fav.posterUrl}
                            index={i}
                            className="group-hover:border-[#FF8000]"
                          />
                          {hasReview && <ReviewCornerBadge label={extra.reviewBadge} />}
                        </div>
                        <p className="mt-1.5 truncate text-xs font-semibold text-[#F2ECE1] group-hover:text-[#FF8000]">
                          {fav.title}
                        </p>
                        {fav.year && (
                          <p className="font-mono-tech text-[10px] text-[#F2ECE1]/45">
                            {fav.year}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {highlightStrip.length > 0 && (
              <div
                className={`${plateClass} ${
                  payload.profile.favorites.length > 0 ? "lg:col-span-6" : "lg:col-span-12"
                }`}
              >
                <PlateHeader
                  code={`KODAK 5219 · ${scope === "all" ? "ARCHIVE" : payload.year}`}
                  icon={<Star className="h-3 w-3 fill-[#FF8000] text-[#FF8000]" />}
                  title={extra.highlightReel}
                  sub={`${highlightStrip.length} ${en.story.units.films}`}
                  isWideScript={isWideScript}
                  right={
                    totalHighlightPages > 1 ? (
                      <div className="inline-flex items-center gap-1 rounded-[4px] border border-[#F2ECE1]/16 bg-[#0B0C0F] p-0.5">
                        <button
                          type="button"
                          disabled={safeHighlightPage === 0}
                          onClick={() => setHighlightPage((p) => Math.max(0, p - 1))}
                          aria-label="Previous top rated"
                          className="flex h-7 w-7 items-center justify-center rounded-[3px] text-[#F2ECE1] transition-colors hover:bg-[#F2ECE1]/10 hover:text-[#FF8000] disabled:opacity-25"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-tech min-w-[42px] text-center text-[10px] font-bold text-[#F2ECE1]/80 tabular-nums">
                          {safeHighlightPage + 1} / {totalHighlightPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeHighlightPage >= totalHighlightPages - 1}
                          onClick={() =>
                            setHighlightPage((p) => Math.min(totalHighlightPages - 1, p + 1))
                          }
                          aria-label="Next top rated"
                          className="flex h-7 w-7 items-center justify-center rounded-[3px] text-[#F2ECE1] transition-colors hover:bg-[#F2ECE1]/10 hover:text-[#FF8000] disabled:opacity-25"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : undefined
                  }
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={safeHighlightPage}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-4 gap-2 sm:gap-3"
                  >
                    {visibleHighlights.map((film, i) => {
                      const hasReview = Boolean(cleanReviewText(film.review));
                      const frameNum = safeHighlightPage * highlightPageSize + i + 1;
                      return (
                        <button
                          key={`strip-${film.id}-${frameNum}`}
                          type="button"
                          onClick={() => setSelectedFilm(film)}
                          className="group min-w-0 text-left focus:outline-none"
                        >
                          <div className="relative transition-transform duration-200 group-hover:-translate-y-0.5">
                            <PosterThumb
                              title={film.title}
                              year={film.year}
                              posterUrl={film.posterUrl}
                              index={i}
                              className="border-[#F2ECE1]/18 group-hover:border-[#FF8000]"
                            />
                            {hasReview && <ReviewCornerBadge label={extra.reviewBadge} />}
                          </div>
                          <p className="mt-1.5 truncate text-xs font-semibold text-[#F2ECE1] group-hover:text-[#FF8000]">
                            {film.title}
                          </p>
                          <p className="font-mono-tech text-[9px] text-[#FF8000]">
                            {String(frameNum).padStart(2, "0")}A{" "}
                            <span className="text-[#00E054]">{formatStars(film.rating)}</span>
                          </p>
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </section>
        )}

        {/* ================= PLATE 01 & 02: RATINGS BALLOT + MONTHLY EXPOSURE ================= */}
        <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className={`${plateClass} lg:col-span-7`}>
            <PlateHeader
              code="PLATE 01 · RATINGS"
              icon={<Star className="h-3 w-3 fill-[#FF8000] text-[#FF8000]" />}
              title={en.dashboard.ratingsTitle}
              sub={en.dashboard.ratingsSub}
              isWideScript={isWideScript}
            />

            <div className="space-y-1.5">
              {stats.ratingBuckets.map((bucket) => {
                const widthPct = (bucket.count / maxRatingCount) * 100;
                const isPeak = stats.modeRating?.key === bucket.key && bucket.count > 0;
                return (
                  <motion.button
                    key={bucket.key}
                    type="button"
                    whileHover={bucket.count > 0 ? { x: 3 } : undefined}
                    whileTap={bucket.count > 0 ? { scale: 0.985 } : undefined}
                    transition={{ duration: 0.16 }}
                    disabled={bucket.count === 0}
                    onClick={() => {
                      if (bucket.count > 0) {
                        openDrilldown({
                          code: "PLATE 01 · RATINGS",
                          accent: "#FF8000",
                          title: bucket.label,
                          subtitle: `${bucket.count} ${
                            bucket.count === 1 ? en.story.units.film : en.story.units.films
                          } · ${bucket.percentage}%`,
                          films: bucket.films,
                        });
                      }
                    }}
                    className="group flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left transition-colors hover:bg-[#F2ECE1]/6 disabled:cursor-default disabled:opacity-65 sm:gap-3 sm:px-2.5"
                  >
                    <span
                      className={`font-mono-tech w-14 shrink-0 truncate text-[11px] font-bold sm:w-16 sm:text-xs ${
                        isPeak ? "text-[#FF8000]" : "text-[#F2ECE1]/80"
                      }`}
                    >
                      {bucket.label}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-[2px] bg-[#F2ECE1]/8 sm:h-3.5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${bucket.count > 0 ? Math.max(1.5, widthPct) : 0}%`,
                        }}
                        transition={{ duration: 0.45 }}
                        className={`h-full rounded-[2px] ${
                          isPeak
                            ? "bg-[#FF8000]/85 group-hover:bg-[#FF8000]"
                            : bucket.value === null
                            ? "bg-[#F2ECE1]/30"
                            : "bg-[#00E054]/75 group-hover:bg-[#00E054]"
                        }`}
                      />
                    </div>
                    <span className="font-mono-tech w-[68px] shrink-0 text-right text-[10.5px] text-[#F2ECE1]/70 sm:w-20 sm:text-[11px]">
                      <strong className="text-[#F2ECE1]">{bucket.count}</strong> ({bucket.percentage}%)
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <div className={`${plateClass} flex flex-col justify-between lg:col-span-5`}>
            <PlateHeader
              code="PLATE 02 · RHYTHM"
              title={en.dashboard.monthlyTitle}
              sub={
                stats.peakMonths.length > 0
                  ? `${en.story.slides.peakMonthPrefix} ${stats.peakMonths
                      .map((m) => shortMonths[m.monthIndex])
                      .join(" & ")} (${stats.peakMonths[0].count})`
                  : undefined
              }
              isWideScript={isWideScript}
            />
            <div className="mt-3 flex h-44 items-end justify-between gap-1 sm:mt-4 sm:h-56 sm:gap-1.5">
              {stats.monthlyBuckets.map((m) => {
                const pct = (m.count / maxMonthCount) * 100;
                const isPeak =
                  stats.peakMonths.some((p) => p.monthIndex === m.monthIndex) && m.count > 0;
                const clickable = m.count > 0;
                return (
                  <motion.button
                    key={m.shortLabel}
                    type="button"
                    disabled={!clickable}
                    whileHover={clickable ? { y: -3 } : undefined}
                    whileTap={clickable ? { scale: 0.94 } : undefined}
                    transition={{ duration: 0.16 }}
                    onClick={() => {
                      if (!clickable) return;
                      openDrilldown(
                        {
                          code: "PLATE 02 · RHYTHM",
                          accent: isPeak ? "#FF8000" : "#F2ECE1",
                          title: shortMonths[m.monthIndex],
                          subtitle: `${m.count} ${
                            m.count === 1 ? en.story.units.film : en.story.units.films
                          }`,
                          films: m.films,
                        },
                        "asc"
                      );
                    }}
                    className={`group flex h-full flex-1 flex-col items-center justify-end gap-1 rounded-[3px] px-0.5 transition-colors sm:gap-1.5 ${
                      clickable
                        ? "cursor-pointer hover:bg-[#F2ECE1]/6"
                        : "cursor-default"
                    }`}
                    title={`${shortMonths[m.monthIndex]}: ${m.count} ${en.story.units.films}`}
                  >
                    <span className="font-mono-tech text-[8.5px] text-[#F2ECE1]/60 transition-colors group-hover:text-[#F2ECE1] sm:text-[9px]">
                      {m.count > 0 ? m.count : ""}
                    </span>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.4, delay: m.monthIndex * 0.025 }}
                      style={{
                        height: `${Math.max(m.count > 0 ? 8 : 2, pct)}%`,
                        transformOrigin: "bottom",
                      }}
                      className={`w-full rounded-t-[2px] transition-colors ${
                        isPeak
                          ? "bg-[#FF8000] group-hover:bg-[#FF9526]"
                          : m.count > 0
                          ? "bg-[#F2ECE1]/70 group-hover:bg-[#40BCF4]"
                          : "bg-[#F2ECE1]/10"
                      }`}
                    />
                    <span className="font-mono-tech text-[7.5px] text-[#F2ECE1]/45 transition-colors group-hover:text-[#F2ECE1] sm:text-[9px]">
                      {shortMonths[m.monthIndex]}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ================= PLATE 03: GENRES, COUNTRIES & DIRECTORS ================= */}
        {stats.topGenres.length > 0 || stats.topCountries.length > 0 ? (
          <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {stats.topGenres.length > 0 && (
              <div className={plateClass}>
                <PlateHeader
                  code="INDEX 01 · GENRES"
                  icon={<Clapperboard className="h-3 w-3 text-[#FF8000]" />}
                  title={en.dashboard.genresTitle}
                  isWideScript={isWideScript}
                />
                <div className="space-y-1.5">
                  {stats.topGenres.map((g, i) => (
                    <motion.button
                      key={g.name}
                      type="button"
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.16 }}
                      onClick={() =>
                        openDrilldown({
                          code: "INDEX 01 · GENRES",
                          accent: i === 0 ? "#FF8000" : "#40BCF4",
                          title: g.name,
                          subtitle: `${g.count} ${
                            g.count === 1 ? en.story.units.film : en.story.units.films
                          } · ${g.percentage}%`,
                          films: entries.filter((f) => f.genres?.includes(g.name)),
                        })
                      }
                      className="group block w-full space-y-1 rounded-[4px] px-2 py-1.5 text-left transition-colors hover:bg-[#F2ECE1]/6"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#FF8000]">
                          {g.name}
                        </span>
                        <span className="font-mono-tech inline-flex items-center gap-1 text-[#F2ECE1]/60">
                          {g.count} · {g.percentage}%
                          <ChevronRight className="h-3 w-3 opacity-35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF8000] group-hover:opacity-100" />
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-[2px] bg-[#F2ECE1]/10">
                        <div
                          style={{
                            width: `${Math.max(2, (g.count / stats.topGenres[0].count) * 100)}%`,
                          }}
                          className={`h-full rounded-[2px] ${
                            i === 0 ? "bg-[#FF8000]" : "bg-[#40BCF4]"
                          }`}
                        />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {stats.topCountries.length > 0 && (
              <div className={plateClass}>
                <PlateHeader
                  code="INDEX 02 · PASSPORT"
                  icon={<Globe className="h-3 w-3 text-[#40BCF4]" />}
                  title={en.dashboard.countriesTitle}
                  isWideScript={isWideScript}
                />
                <div className="space-y-1.5">
                  {stats.topCountries.map((c, i) => (
                    <motion.button
                      key={c.name}
                      type="button"
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.16 }}
                      onClick={() =>
                        openDrilldown({
                          code: "INDEX 02 · PASSPORT",
                          accent: "#40BCF4",
                          title: c.name,
                          subtitle: `${c.count} ${
                            c.count === 1 ? en.story.units.film : en.story.units.films
                          } · ${c.percentage}%`,
                          countryName: c.name,
                          films: entries.filter((f) => f.countries?.includes(c.name)),
                        })
                      }
                      className="group block w-full space-y-1 rounded-[4px] px-2 py-1.5 text-left transition-colors hover:bg-[#F2ECE1]/6"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#40BCF4]">
                          <CountryFlag country={c.name} className="h-4 w-6 rounded-[2px]" />
                          {c.name}
                        </span>
                        <span className="font-mono-tech inline-flex items-center gap-1 text-[#F2ECE1]/60">
                          {c.count} · {c.percentage}%
                          <ChevronRight className="h-3 w-3 opacity-35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#40BCF4] group-hover:opacity-100" />
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-[2px] bg-[#F2ECE1]/10">
                        <div
                          style={{
                            width: `${Math.max(2, (c.count / stats.topCountries[0].count) * 100)}%`,
                            background: getCountryBarBackground(c.name, i),
                          }}
                          className="h-full rounded-[2px]"
                        />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {stats.topDirectors.length > 0 && (
              <div className={plateClass}>
                <PlateHeader
                  code="INDEX 03 · AUTEURS"
                  icon={<Video className="h-3 w-3 text-[#00E054]" />}
                  title={en.dashboard.directorsTitle}
                  isWideScript={isWideScript}
                />
                <ol className="divide-y divide-[#F2ECE1]/10">
                  {stats.topDirectors.map((d, i) => (
                    <li key={d.name}>
                      <motion.button
                        type="button"
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.16 }}
                        onClick={() =>
                          openDrilldown(
                            {
                              code: "INDEX 03 · AUTEURS",
                              accent: "#00E054",
                              title: d.name,
                              subtitle: `${d.count} ${
                                d.count === 1 ? en.story.units.film : en.story.units.films
                              }`,
                              photoUrl: d.photoUrl ?? null,
                              films: entries.filter((f) => f.director === d.name),
                            },
                            "asc"
                          )
                        }
                        className="group flex w-full items-center justify-between rounded-[4px] px-2 py-2 text-left text-sm transition-colors hover:bg-[#F2ECE1]/6"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono-tech w-5 shrink-0 text-[11px] font-bold text-[#FF8000]">
                            0{i + 1}
                          </span>
                          <PersonAvatar name={d.name} photoUrl={d.photoUrl} size="h-7 w-7" />
                          <span className="truncate font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#00E054]">
                            {d.name}
                          </span>
                        </span>
                        <span className="font-mono-tech ml-2 inline-flex shrink-0 items-center gap-1 text-xs text-[#F2ECE1]/60">
                          {d.count} {d.count === 1 ? en.story.units.film : en.story.units.films}
                          <ChevronRight className="h-3 w-3 opacity-35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#00E054] group-hover:opacity-100" />
                        </span>
                      </motion.button>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        ) : (
          <div className="mt-5 flex items-center gap-2.5 rounded-[6px] border border-[#F2ECE1]/14 bg-[#111216] px-4 py-3 text-xs text-[#F2ECE1]/60">
            <Info className="h-4 w-4 shrink-0 text-[#40BCF4]" />
            <span>{en.dashboard.tmdbHint}</span>
          </div>
        )}

        {/* ================= PLATE 04: CAST CALL SHEET ================= */}
        {(stats.topActors.length > 0 || stats.topActresses.length > 0) && (
          <section className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {stats.topActors.length > 0 && (
              <div className={plateClass}>
                <PlateHeader
                  code="CALL SHEET · ACTORS"
                  icon={<Users className="h-3 w-3 text-[#40BCF4]" />}
                  title={en.dashboard.actorsTitle}
                  isWideScript={isWideScript}
                />
                <ol className="divide-y divide-[#F2ECE1]/10">
                  {stats.topActors.map((actor, i) => (
                    <li key={actor.name}>
                      <motion.button
                        type="button"
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.16 }}
                        onClick={() =>
                          openDrilldown(
                            {
                              code: "CALL SHEET · ACTORS",
                              accent: "#40BCF4",
                              title: actor.name,
                              subtitle: `${actor.count} ${
                                actor.count === 1 ? en.story.units.film : en.story.units.films
                              }`,
                              photoUrl: actor.photoUrl ?? null,
                              films: entries.filter((f) =>
                                f.actors?.some((a) => a.name === actor.name)
                              ),
                            },
                            "asc"
                          )
                        }
                        className="group flex w-full items-center justify-between rounded-[4px] px-2 py-2 text-left text-sm transition-colors hover:bg-[#F2ECE1]/6"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono-tech w-5 shrink-0 text-[11px] font-bold text-[#40BCF4]">
                            0{i + 1}
                          </span>
                          <PersonAvatar name={actor.name} photoUrl={actor.photoUrl} />
                          <span className="truncate font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#40BCF4]">
                            {actor.name}
                          </span>
                        </span>
                        <span className="font-mono-tech ml-2 inline-flex shrink-0 items-center gap-1 text-xs text-[#F2ECE1]/60">
                          {actor.count}{" "}
                          {actor.count === 1 ? en.story.units.film : en.story.units.films}
                          <ChevronRight className="h-3 w-3 opacity-35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#40BCF4] group-hover:opacity-100" />
                        </span>
                      </motion.button>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {stats.topActresses.length > 0 && (
              <div className={plateClass}>
                <PlateHeader
                  code="CALL SHEET · ACTRESSES"
                  icon={<Users className="h-3 w-3 text-[#FF8000]" />}
                  title={en.dashboard.actressesTitle}
                  isWideScript={isWideScript}
                />
                <ol className="divide-y divide-[#F2ECE1]/10">
                  {stats.topActresses.map((actress, i) => (
                    <li key={actress.name}>
                      <motion.button
                        type="button"
                        whileHover={{ x: 3 }}
                        whileTap={{ scale: 0.985 }}
                        transition={{ duration: 0.16 }}
                        onClick={() =>
                          openDrilldown(
                            {
                              code: "CALL SHEET · ACTRESSES",
                              accent: "#FF8000",
                              title: actress.name,
                              subtitle: `${actress.count} ${
                                actress.count === 1 ? en.story.units.film : en.story.units.films
                              }`,
                              photoUrl: actress.photoUrl ?? null,
                              films: entries.filter((f) =>
                                f.actresses?.some((a) => a.name === actress.name)
                              ),
                            },
                            "asc"
                          )
                        }
                        className="group flex w-full items-center justify-between rounded-[4px] px-2 py-2 text-left text-sm transition-colors hover:bg-[#F2ECE1]/6"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="font-mono-tech w-5 shrink-0 text-[11px] font-bold text-[#FF8000]">
                            0{i + 1}
                          </span>
                          <PersonAvatar name={actress.name} photoUrl={actress.photoUrl} />
                          <span className="truncate font-semibold text-[#F2ECE1] transition-colors group-hover:text-[#FF8000]">
                            {actress.name}
                          </span>
                        </span>
                        <span className="font-mono-tech ml-2 inline-flex shrink-0 items-center gap-1 text-xs text-[#F2ECE1]/60">
                          {actress.count}{" "}
                          {actress.count === 1 ? en.story.units.film : en.story.units.films}
                          <ChevronRight className="h-3 w-3 opacity-35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#FF8000] group-hover:opacity-100" />
                        </span>
                      </motion.button>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

        {/* ================= PLATE 05: WATCHED IN 2026 (+ 2026 THEATRICAL FILTER) OR ALL-TIME GALLERY ================= */}
        {(() => {
          const isAllTimeGallery = scope === "all";
          const hasTheaterTags = !isAllTimeGallery && stats.theaterFilms.length > 0;
          const theatricalSubset = hasTheaterTags
            ? stats.theaterFilms
            : stats.currentYearReleases;
          const canToggleTheatrical = !isAllTimeGallery && theatricalSubset.length > 0;
          const showingTheatricalOnly = canToggleTheatrical && yearGalleryTab === "theatrical";

          const films = showingTheatricalOnly ? theatricalSubset : allTimeUniqueFilms;
          if (films.length === 0) return null;

          const totalPages = Math.max(1, Math.ceil(films.length / galleryPageSize));
          const safePage = Math.min(galleryPage, totalPages - 1);
          const pageFilms = films.slice(
            safePage * galleryPageSize,
            safePage * galleryPageSize + galleryPageSize
          );

          const goPage = (next: number) => {
            const clamped = Math.max(0, Math.min(totalPages - 1, next));
            if (clamped === safePage) return;
            setGalleryDir(clamped > safePage ? 1 : -1);
            setGalleryPage(clamped);
          };

          const title = isAllTimeGallery
            ? extra.allTimeGalleryTitle
            : showingTheatricalOnly
              ? hasTheaterTags
                ? en.dashboard.theatersTitle
                : en.dashboard.releasesTitle
              : extra.watchedYearTitle;

          return (
            <section className={`mt-5 ${plateClass}`}>
              <PlateHeader
                code={
                  isAllTimeGallery
                    ? "PLATE 05 · ALL-TIME ARCHIVE"
                    : showingTheatricalOnly
                      ? "PLATE 05 · MARQUEE"
                      : `PLATE 05 · ${payload.year} GALLERY`
                }
                icon={<Ticket className="h-3 w-3 text-[#FF8000]" />}
                title={title}
                isWideScript={isWideScript}
                right={
                  <div className="flex flex-wrap items-center gap-2">
                    {canToggleTheatrical && (
                      <div className="inline-flex rounded-[4px] border border-[#F2ECE1]/16 bg-[#0B0C0F] p-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setYearGalleryTab("all");
                            setGalleryPage(0);
                          }}
                          className={`rounded-[3px] px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                            yearGalleryTab === "all"
                              ? "bg-[#F2ECE1] text-[#141414]"
                              : "text-[#F2ECE1]/58 hover:text-[#F2ECE1]"
                          }`}
                        >
                          {extra.tabAllWatched} ({allTimeUniqueFilms.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setYearGalleryTab("theatrical");
                            setGalleryPage(0);
                          }}
                          className={`rounded-[3px] px-2.5 py-1 text-[10.5px] font-bold transition-colors ${
                            yearGalleryTab === "theatrical"
                              ? "bg-[#FF8000] text-[#0E0F12]"
                              : "text-[#F2ECE1]/58 hover:text-[#F2ECE1]"
                          }`}
                        >
                          {hasTheaterTags ? en.dashboard.theatersTitle : extra.tabTheatrical} (
                          {theatricalSubset.length})
                        </button>
                      </div>
                    )}
                    {!canToggleTheatrical && (
                      <span className="font-mono-tech text-xs font-bold text-[#FF8000]">
                        {films.length}{" "}
                        {films.length === 1 ? en.story.units.film : en.story.units.films}
                      </span>
                    )}
                    {totalPages > 1 && (
                      <div className="inline-flex items-center gap-1 rounded-[4px] border border-[#F2ECE1]/16 bg-[#0B0C0F] p-0.5">
                        <button
                          type="button"
                          disabled={safePage === 0}
                          onClick={() => goPage(safePage - 1)}
                          aria-label="Previous page"
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#F2ECE1] transition-colors hover:bg-[#F2ECE1]/10 hover:text-[#FF8000] disabled:opacity-25"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <span className="font-mono-tech min-w-[46px] text-center text-[10px] font-bold text-[#F2ECE1]/80 tabular-nums">
                          {safePage + 1} / {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages - 1}
                          onClick={() => goPage(safePage + 1)}
                          aria-label="Next page"
                          className="flex h-6 w-6 items-center justify-center rounded-[3px] text-[#F2ECE1] transition-colors hover:bg-[#F2ECE1]/10 hover:text-[#FF8000] disabled:opacity-25"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                }
              />

              {/* Swipeable 2-row paged poster stage */}
              <div
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  swipeStartRef.current = { x: t.clientX, y: t.clientY };
                }}
                onTouchEnd={(e) => {
                  const start = swipeStartRef.current;
                  swipeStartRef.current = null;
                  if (!start || totalPages <= 1) return;
                  const t = e.changedTouches[0];
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    if (dx < 0 && safePage < totalPages - 1) goPage(safePage + 1);
                    if (dx > 0 && safePage > 0) goPage(safePage - 1);
                  }
                }}
                className="overflow-hidden"
              >
                <AnimatePresence mode="wait" initial={false} custom={galleryDir}>
                  <motion.div
                    key={`${scope}-${yearGalleryTab}-gallery-p-${safePage}`}
                    custom={galleryDir}
                    initial={{ opacity: 0, x: galleryDir >= 0 ? 28 : -28 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: galleryDir >= 0 ? -28 : 28 }}
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-3.5"
                  >
                    {pageFilms.map((film, i) => {
                      const hasReview = Boolean(cleanReviewText(film.review));
                      return (
                        <button
                          key={`${film.id}-${i}`}
                          type="button"
                          onClick={() => setSelectedFilm(film)}
                          className="group min-w-0 text-left focus:outline-none"
                        >
                          <div className="relative transition-transform duration-200 group-hover:-translate-y-0.5">
                            <PosterThumb
                              title={film.title}
                              year={film.year}
                              posterUrl={film.posterUrl}
                              index={safePage * galleryPageSize + i}
                              className="group-hover:border-[#FF8000]"
                            />
                            {hasReview && <ReviewCornerBadge label={extra.reviewBadge} />}
                          </div>
                          <p className="mt-1.5 truncate text-xs font-semibold text-[#F2ECE1] group-hover:text-[#FF8000]">
                            {film.title}
                          </p>
                          <p className="font-mono-tech flex items-center justify-between gap-1 text-[10px]">
                            <span className="text-[#00E054]">{formatStars(film.rating)}</span>
                            {film.year ? (
                              <span className="text-[#F2ECE1]/40">{film.year}</span>
                            ) : null}
                          </p>
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {showingTheatricalOnly && !hasTheaterTags && (
                <p className="font-mono-tech mt-3 text-[10px] text-[#F2ECE1]/45">
                  {en.story.slides.releasesSub}
                </p>
              )}
            </section>
          );
        })()}

        {/* ================= PLATE 06: REPLAYS + FULL SCREENING LOG ARCHIVE ================= */}
        <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {stats.mostRewatched.length > 0 && (
            <div className={`${plateClass} lg:col-span-5`}>
              <PlateHeader
                code="PLATE 06 · REPLAYS"
                icon={<Repeat className="h-3 w-3 text-[#40BCF4]" />}
                title={en.dashboard.rewatchesTitle}
                isWideScript={isWideScript}
                right={
                  <span className="font-mono-tech text-xs font-bold text-[#40BCF4]">
                    {stats.mostRewatched.length}{" "}
                    {stats.mostRewatched.length === 1 ? en.story.units.film : en.story.units.films}
                  </span>
                }
              />
              <ol className="divide-y divide-[#F2ECE1]/10">
                {stats.mostRewatched.slice(0, 8).map((item, i) => {
                  const hasReview = Boolean(cleanReviewText(item.film.review));
                  return (
                    <li key={item.film.id} className="first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setSelectedFilm(item.film)}
                        className="flex w-full items-center justify-between gap-3 py-2 text-left text-sm transition-colors hover:bg-[#F2ECE1]/[0.03]"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="font-mono-tech w-5 shrink-0 text-[11px] font-bold text-[#40BCF4]">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-[#F2ECE1]">
                              {item.film.title}
                            </p>
                            <p className="font-mono-tech flex items-center gap-1.5 text-[10px] text-[#F2ECE1]/50">
                              <span>{item.film.year ?? "—"}</span>
                              <span>·</span>
                              <span className="text-[#00E054]">
                                {formatStars(item.film.rating)}
                              </span>
                              {hasReview && (
                                <span className="inline-flex items-center gap-0.5 text-[#FFD859]">
                                  · <Quote className="h-2.5 w-2.5" /> {extra.reviewBadge}
                                </span>
                              )}
                            </p>
                          </div>
                        </span>
                        <span
                          className={`font-mono-tech shrink-0 rounded-[3px] px-2 py-0.5 text-[10px] font-bold ${
                            item.watchCount >= 2
                              ? "bg-[#40BCF4] text-[#0E0F12]"
                              : "border border-[#40BCF4]/40 text-[#40BCF4]"
                          }`}
                        >
                          {item.watchCount >= 2 ? `×${item.watchCount}` : extra.tagRewatch}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* FULL SCREENING LOG ARCHIVE (placed cleanly in the old Top 4 / Replays row) */}
          <div
            className={`${plateClass} ${
              stats.mostRewatched.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
            }`}
          >
          <div className="mb-4 flex flex-col justify-between gap-3 border-b border-[#F2ECE1]/12 pb-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono-tech mb-1 text-[8.5px] font-bold tracking-[0.2em] text-[#F2ECE1]/42 uppercase">
                ARCHIVE LEDGER · {scope === "all" ? "ALL TIME" : payload.year}
              </p>
              <h2
                className={`font-display text-[#F2ECE1] ${
                  isWideScript ? "text-2xl leading-snug" : "text-3xl leading-none"
                }`}
              >
                {en.dashboard.filmLogTitle}
              </h2>
              <p className="font-mono-tech mt-1 text-[11px] text-[#F2ECE1]/50">
                {en.dashboard.showingPrefix}{" "}
                {filteredFilms.length === 0
                  ? "0"
                  : `${safeLogPage * logPageSize + 1}–${Math.min(
                      (safeLogPage + 1) * logPageSize,
                      filteredFilms.length
                    )}`}{" "}
                {en.dashboard.of} {filteredFilms.length}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {reviewedCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setOnlyReviewed((v) => !v);
                    setLogPage(0);
                  }}
                  className={`font-mono-tech inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-2 text-xs font-bold transition-colors ${
                    onlyReviewed
                      ? "border-[#FFD859] bg-[#FFD859] text-[#0E0F12]"
                      : "border-[#F2ECE1]/18 bg-[#0B0C0F] text-[#FFD859] hover:border-[#FFD859]"
                  }`}
                >
                  <Quote className="h-3 w-3" />
                  {extra.withReviewOnly} ({reviewedCount})
                </button>
              )}
              <div className="relative flex-1 sm:flex-none">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#F2ECE1]/40" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setLogPage(0);
                  }}
                  placeholder={en.dashboard.searchPlaceholder}
                  className="w-full rounded-[4px] border border-[#F2ECE1]/18 bg-[#0B0C0F] py-2 pr-3 pl-8 text-xs text-[#F2ECE1] placeholder:text-[#F2ECE1]/35 focus:border-[#FF8000] focus:outline-none sm:w-52"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "date" | "rating" | "title")}
                className="rounded-[4px] border border-[#F2ECE1]/18 bg-[#0B0C0F] px-3 py-2 text-xs text-[#F2ECE1] focus:border-[#FF8000] focus:outline-none"
              >
                <option value="date">{en.dashboard.sortDate}</option>
                <option value="rating">{en.dashboard.sortRating}</option>
                <option value="title">{en.dashboard.sortTitle}</option>
              </select>
            </div>
          </div>

          {/* All Time Watch-Year Filter Bar (so you can immediately jump to 2025, 2024, Undated, etc.) */}
          {scope === "all" && watchYearTabs.length > 1 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedLogYear("all");
                  setLogPage(0);
                }}
                className={`font-mono-tech rounded-[3px] border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                  selectedLogYear === "all"
                    ? "border-[#FF8000] bg-[#FF8000] text-[#0E0F12]"
                    : "border-[#F2ECE1]/16 bg-[#0B0C0F] text-[#F2ECE1]/65 hover:border-[#F2ECE1]/35 hover:text-[#F2ECE1]"
                }`}
              >
                {extra.allYears} ({entries.length})
              </button>
              {watchYearTabs.map((yt) => {
                const active = selectedLogYear === yt.key;
                return (
                  <button
                    key={yt.key}
                    type="button"
                    onClick={() => {
                      setSelectedLogYear(yt.key);
                      setLogPage(0);
                    }}
                    className={`font-mono-tech rounded-[3px] border px-2.5 py-1 text-[10px] font-bold transition-colors ${
                      active
                        ? "border-[#F2ECE1] bg-[#F2ECE1] text-[#141414]"
                        : "border-[#F2ECE1]/14 bg-[#0B0C0F] text-[#F2ECE1]/60 hover:border-[#F2ECE1]/35 hover:text-[#F2ECE1]"
                    }`}
                  >
                    {yt.label} ({yt.count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Card List (Zero Horizontal Scroll!) */}
          <div className="divide-y divide-[#F2ECE1]/10 md:hidden">
            {visibleFilms.map((film, idx) => {
              const hasReview = Boolean(cleanReviewText(film.review));
              return (
                <div
                  key={`m-${film.id}-${idx}`}
                  onClick={() => setSelectedFilm(film)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedFilm(film);
                    }
                  }}
                  className="flex cursor-pointer items-start gap-3 py-3 transition-colors active:bg-[#F2ECE1]/[0.04]"
                >
                  <div className="w-10 shrink-0">
                    <PosterThumb
                      title={film.title}
                      year={film.year}
                      posterUrl={film.posterUrl}
                      index={idx}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold leading-snug text-[#F2ECE1]">
                        {film.title}
                        {film.year ? (
                          <span className="font-mono-tech ml-1.5 text-[10px] font-normal text-[#F2ECE1]/45">
                            ({film.year})
                          </span>
                        ) : null}
                      </p>
                      <span className="shrink-0 text-xs font-bold text-[#00E054]">
                        {film.rating !== null ? formatStars(film.rating) : "—"}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-tech text-[10px] text-[#F2ECE1]/45">
                        {film.watchedDate ? formatDateShort(film.watchedDate) : extra.undated}
                      </span>
                      {hasReview && (
                        <span className="font-mono-tech inline-flex items-center gap-1 rounded-[2px] border border-[#FFD859]/50 bg-[#FFD859]/10 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#FFD859]">
                          <Quote className="h-2.5 w-2.5" />
                          {extra.reviewBadge}
                        </span>
                      )}
                      {film.rewatch && (
                        <span className="font-mono-tech rounded-[2px] border border-[#40BCF4]/40 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#40BCF4]">
                          {extra.tagRewatch}
                        </span>
                      )}
                      {film.liked && (
                        <span className="font-mono-tech rounded-[2px] border border-[#FF8000]/45 px-1.5 py-0.5 text-[8.5px] font-semibold text-[#FF8000]">
                          {extra.tagLiked}
                        </span>
                      )}
                    </div>
                    {film.review && (
                      <p className="font-review mt-1 line-clamp-2 text-xs text-[#F2ECE1]/55">
                        “{cleanReviewText(film.review)}”
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Editorial Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F2ECE1]/14 font-mono-tech text-[10px] tracking-[0.16em] text-[#F2ECE1]/45 uppercase">
                  <th className="py-2.5 pr-4">{extra.colDate}</th>
                  <th className="py-2.5 pr-4">{extra.colTitle}</th>
                  <th className="py-2.5 pr-4">{extra.colYear}</th>
                  <th className="py-2.5 pr-4">{extra.colRating}</th>
                  <th className="py-2.5">{extra.colTags}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE1]/8">
                {visibleFilms.map((film, idx) => {
                  const hasReview = Boolean(cleanReviewText(film.review));
                  return (
                    <tr
                      key={`d-${film.id}-${idx}`}
                      onClick={() => setSelectedFilm(film)}
                      className="cursor-pointer transition-colors hover:bg-[#F2ECE1]/[0.04]"
                    >
                      <td className="font-mono-tech whitespace-nowrap py-2.5 pr-4 text-[11px] text-[#F2ECE1]/55">
                        {film.watchedDate ? formatDateShort(film.watchedDate) : "—"}
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-7 shrink-0">
                            <PosterThumb
                              title={film.title}
                              year={film.year}
                              posterUrl={film.posterUrl}
                              index={idx}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#F2ECE1]">{film.title}</p>
                            {film.review && (
                              <p className="font-review mt-0.5 line-clamp-1 max-w-md text-xs text-[#F2ECE1]/50">
                                “{cleanReviewText(film.review)}”
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="font-mono-tech py-2.5 pr-4 text-xs text-[#F2ECE1]/55">
                        {film.year ?? "—"}
                      </td>
                      <td className="whitespace-nowrap py-2.5 pr-4 text-xs font-bold text-[#00E054]">
                        {film.rating !== null ? (
                          formatStars(film.rating)
                        ) : (
                          <span className="text-[#F2ECE1]/35">{en.dashboard.unrated}</span>
                        )}
                      </td>
                      <td className="py-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {hasReview && (
                            <span className="font-mono-tech inline-flex items-center gap-1 rounded-[2px] border border-[#FFD859]/50 bg-[#FFD859]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#FFD859]">
                              <Quote className="h-2.5 w-2.5" />
                              {extra.reviewBadge}
                            </span>
                          )}
                          {film.rewatch && (
                            <span className="font-mono-tech rounded-[2px] border border-[#40BCF4]/40 px-1.5 py-0.5 text-[9px] font-semibold text-[#40BCF4]">
                              {extra.tagRewatch}
                            </span>
                          )}
                          {film.liked && (
                            <span className="font-mono-tech rounded-[2px] border border-[#FF8000]/45 px-1.5 py-0.5 text-[9px] font-semibold text-[#FF8000]">
                              {extra.tagLiked}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredFilms.length === 0 && (
            <p className="py-10 text-center text-sm text-[#F2ECE1]/45">{extra.noMatch}</p>
          )}

          {/* Compact Page Controls — keeps Dashboard height sleek even with 500+ All-Time films */}
          {totalLogPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-[#F2ECE1]/12 pt-4">
              <button
                type="button"
                disabled={safeLogPage === 0}
                onClick={() => setLogPage((p) => Math.max(0, p - 1))}
                className="font-mono-tech inline-flex items-center gap-1 rounded-[4px] border border-[#F2ECE1]/18 bg-[#0B0C0F] px-3.5 py-1.5 text-xs font-bold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] disabled:opacity-30"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                PREV
              </button>

              <span className="font-mono-tech text-[11px] font-bold tracking-[0.14em] text-[#F2ECE1]/65 tabular-nums">
                {extra.pageLabel} {safeLogPage + 1} / {totalLogPages}
              </span>

              <button
                type="button"
                disabled={safeLogPage >= totalLogPages - 1}
                onClick={() => setLogPage((p) => Math.min(totalLogPages - 1, p + 1))}
                className="font-mono-tech inline-flex items-center gap-1 rounded-[4px] border border-[#F2ECE1]/18 bg-[#0B0C0F] px-3.5 py-1.5 text-xs font-bold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] disabled:opacity-30"
              >
                NEXT
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          </div>
        </section>
          </motion.div>
        </AnimatePresence>

        <AttributionFooter variant="full" />
      </div>

      {/* Plate Drilldown Modal (Ratings / Monthly / Genres / Countries / Directors / Cast) */}
      <AnimatePresence>
        {drilldown && (
          <PlateDrilldownModal
            selection={drilldown}
            onClose={() => setDrilldown(null)}
            onSelectFilm={(film) => setSelectedFilm(film)}
            unratedLabel={en.dashboard.unrated}
            isWideScript={isWideScript}
            lockEscape={Boolean(selectedFilm)}
          />
        )}
      </AnimatePresence>

      {/* Film Review Reader Modal */}
      <AnimatePresence>
        {selectedFilm && (
          <FilmReviewModal
            film={selectedFilm}
            onClose={() => setSelectedFilm(null)}
            extra={extra}
            unratedLabel={en.dashboard.unrated}
            isWideScript={isWideScript}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
