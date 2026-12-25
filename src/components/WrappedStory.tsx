"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { downloadPngDataUrl, exportNodeToPng } from "@/lib/export-png";
import {
  Download,
  LayoutGrid,
  Pause,
  Play,
  RotateCcw,
  Star,
  Globe,
  Clapperboard,
  Quote,
  Users,
  Video,
  Ticket,
  Repeat,
  Check,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Clock,
} from "lucide-react";
import type { BreakdownItem, ComputedStats, FilmEntry, RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/types";
import {
  CRITIC_PERSONAS,
  HABITS_COPY,
  MONTHLY_COPY,
  RATINGS_META_COPY,
  REWATCH_COPY,
  SHORT_MONTHS,
  TIME_MACHINE_COPY,
  TIMELINE_EDGE_LABELS,
  formatDaySpan,
  formatIntroOwner,
  formatReviewSpotlightReason,
  getPersonaKey,
} from "@/lib/i18n/recap-copy";
import { cleanReviewText, formatDateShort, formatStars } from "@/lib/stats";
import { proxyImg } from "@/lib/image-proxy";
import { TicketCard } from "./TicketCard";
import { PosterThumb } from "./PosterThumb";
import { StoryCutscene } from "./StoryCutscene";
import {
  CountryFlag,
  CountrySilhouetteWatermark,
  getCountryIso3,
} from "./CountryPassportArt";

/* ------------------------------------------------------------------ */
/* Timing (slightly unhurried so every frame is comfortable to read)   */
/* ------------------------------------------------------------------ */
const CUTSCENE_MS = 2900;
const SLIDE_MS = 6500;
const HOLD_DELAY_MS = 200;
const TAP_TOLERANCE_PX = 10;
const SCROLL_PAUSE_MS = 1600;
const BACK_ZONE = 0.33; // left third = back, rest = next

interface WrappedStoryProps {
  payload: RecapPayload;
  stats: ComputedStats;
  onOpenDashboard: () => void;
  onOpenExport: () => void;
  onReset: () => void;
}

type SlideId =
  | "intro"
  | "big-number"
  | "first-last"
  | "monthly"
  | "theaters"
  | "time-machine"
  | "genres"
  | "countries"
  | "directors"
  | "cast"
  | "rewatches"
  | "ratings"
  | "five-star"
  | "reviews"
  | "top4"
  | "final";

type Phase = "cutscene" | "slide";
type CutsceneKey = keyof Dictionary["story"]["cutscenes"];

// Subtle per-slide projector room ambience — keeps every scene distinct yet unified
const SLIDE_AMBIENCE: Record<
  SlideId,
  { glow: string; watermark: string }
> = {
  intro: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.16) 0%, transparent 70%)",
    watermark: "PREMIERE",
  },
  "big-number": {
    glow: "radial-gradient(circle, rgba(255,128,0,0.14) 0%, transparent 70%)",
    watermark: "BOX OFFICE",
  },
  "first-last": {
    glow: "radial-gradient(circle, rgba(242,236,225,0.08) 0%, transparent 72%)",
    watermark: "BOOKENDS",
  },
  monthly: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.15) 0%, transparent 70%)",
    watermark: "CALENDAR",
  },
  theaters: {
    glow: "radial-gradient(circle, rgba(255,148,54,0.15) 0%, transparent 72%)",
    watermark: "MARQUEE",
  },
  "time-machine": {
    glow: "radial-gradient(circle, rgba(255,128,0,0.14) 0%, transparent 72%)",
    watermark: "DECADES",
  },
  genres: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.13) 0%, transparent 72%)",
    watermark: "GENRES",
  },
  countries: {
    glow: "radial-gradient(circle, rgba(242,236,225,0.08) 0%, transparent 72%)",
    watermark: "PASSPORT",
  },
  directors: {
    glow: "radial-gradient(circle, rgba(242,236,225,0.08) 0%, transparent 72%)",
    watermark: "AUTEURS",
  },
  cast: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.11) 0%, transparent 72%)",
    watermark: "STARRING",
  },
  rewatches: {
    glow: "radial-gradient(circle, rgba(242,236,225,0.08) 0%, transparent 72%)",
    watermark: "REPLAY",
  },
  ratings: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.14) 0%, transparent 72%)",
    watermark: "VERDICT",
  },
  "five-star": {
    glow: "radial-gradient(circle, rgba(255,128,0,0.16) 0%, transparent 70%)",
    watermark: "5.0 STARS",
  },
  reviews: {
    glow: "radial-gradient(circle, rgba(255,216,89,0.11) 0%, transparent 72%)",
    watermark: "SUBTITLES",
  },
  top4: {
    glow: "radial-gradient(circle, rgba(217,56,41,0.14) 0%, transparent 72%)",
    watermark: "CORE FOUR",
  },
  final: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.18) 0%, transparent 74%)",
    watermark: "FIN",
  },
};

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const duration = 1350;
    const startTime = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);
  return <span>{display.toLocaleString()}</span>;
}

const MINUTES_IN_SEAT_LABEL: Record<string, string> = {
  en: "minutes in front of the screen",
  th: "นาทีที่อยู่หน้าจอ",
  zh: "分钟沉浸在银幕前",
  ja: "分、スクリーンの前で",
  ko: "분 동안 스크린과 함께",
  es: "minutos frente a la pantalla",
  fr: "minutes devant l’écran",
  ru: "минут перед экраном",
  pt: "minutos em frente à tela",
};

function SlideHeading({
  eyebrow,
  title,
  sub,
  icon,
  color = "text-[#FF8000]",
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  color?: string;
}) {
  const { locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const isExtendedLatin =
    locale === "ru" || locale === "es" || locale === "fr" || locale === "pt";

  return (
    <div className="shrink-0 text-center">
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`font-mono-tech mb-1 inline-flex items-center gap-1.5 text-[10px] tracking-[0.26em] sm:text-xs ${color}`}
      >
        {icon}
        {eyebrow}
      </motion.p>
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className={`font-display text-[#F2ECE1] ${
          isWideScript
            ? "text-[1.48rem] leading-[1.28] sm:text-[2.25rem] sm:leading-[1.22]"
            : isExtendedLatin
              ? "text-[1.72rem] leading-[1.1] sm:text-[2.65rem] sm:leading-[1.06]"
              : "text-[2rem] leading-[1.02] sm:text-5xl"
        }`}
      >
        {title}
      </motion.h2>
      {sub && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.22 }}
          className="font-mono-tech mt-1 text-[10px] tracking-[0.14em] text-[#F2ECE1]/60 sm:text-xs"
        >
          {sub}
        </motion.div>
      )}
    </div>
  );
}

function CastBillingColumn({
  label,
  people,
  accent,
  unitFilm,
  unitFilms,
}: {
  label: string;
  people: BreakdownItem[];
  accent: string;
  unitFilm: string;
  unitFilms: string;
}) {
  const lead = people[0];
  const rest = people.slice(1, 5);
  const leadTopFilm = lead?.sampleFilms?.[0] ?? null;

  return (
    <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#F2ECE1]/14 bg-[#12141a] px-3 pt-2.5 pb-2.5 sm:px-4 sm:pt-3.5 sm:pb-3">
      <div className="mb-2 flex shrink-0 items-baseline justify-between border-b border-[#F2ECE1]/12 pb-1.5 sm:mb-2.5 sm:pb-2">
        <p className="font-mono-tech text-[9px] font-bold tracking-[0.2em] text-[#F2ECE1]/80 uppercase sm:text-[10px]">
          {label}
        </p>
        <span className="font-mono-tech text-[8.5px] font-semibold tracking-[0.14em] text-[#F2ECE1]/45 sm:text-[9px]">
          PLAYBILL
        </span>
      </div>

      {!lead ? (
        <p className="py-4 text-xs text-[#F2ECE1]/45">No data yet.</p>
      ) : (
        <div className="min-h-0 overflow-hidden text-left">
          {/* Top-billed #1 Spotlight — clean editorial portrait (no corner brackets) */}
          <div className="border-b border-[#F2ECE1]/12 pb-2.5 sm:pb-3">
            <div className="flex items-center gap-3 sm:gap-3.5">
              {lead.photoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={proxyImg(lead.photoUrl) ?? lead.photoUrl}
                  alt={lead.name}
                  draggable={false}
                  className="h-14 w-11 shrink-0 rounded-[4px] border border-[#F2ECE1]/18 object-cover sm:h-[68px] sm:w-[54px]"
                />
              ) : (
                <div className="font-display flex h-14 w-11 shrink-0 items-center justify-center rounded-[4px] border border-[#F2ECE1]/18 bg-[#0E0F12] text-lg text-[#F2ECE1] sm:h-[68px] sm:w-[54px] sm:text-xl">
                  {lead.name.charAt(0)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className="font-mono-tech text-[8px] font-bold tracking-[0.2em] uppercase"
                    style={{ color: accent }}
                  >
                    01 · TOP BILLED
                  </span>
                  <span className="font-mono-tech shrink-0 text-[9px] font-semibold text-[#F2ECE1]/80 sm:text-[10px]">
                    {lead.count} {lead.count === 1 ? unitFilm : unitFilms}
                    {lead.avgRating ? (
                      <span className="ml-1 font-bold text-[#FF8000]">· {lead.avgRating.toFixed(1)}★</span>
                    ) : null}
                  </span>
                </div>
                <p className="font-display mt-0.5 truncate text-xl leading-tight text-[#F2ECE1] italic sm:text-2xl">
                  {lead.name}
                </p>
                {leadTopFilm && (
                  <p className="mt-0.5 truncate text-[10px] text-[#F2ECE1]/60 sm:text-[11px]">
                    <span className="font-mono-tech mr-1 text-[8.5px] tracking-[0.14em] text-[#F2ECE1]/40 uppercase">
                      IN
                    </span>
                    <span className="font-medium text-[#F2ECE1]/80">{leadTopFilm.title}</span>
                    {leadTopFilm.rating ? (
                      <span className="font-mono-tech ml-1.5 text-[9px] text-[#FF8000]">
                        {formatStars(leadTopFilm.rating)}
                      </span>
                    ) : null}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Supporting #2-#5: crisp Playbill typography (no tinted pills) */}
          <div className="grid grid-cols-2 gap-2 pt-2.5 sm:block sm:divide-y sm:divide-[#F2ECE1]/10 sm:pt-0">
            {rest.map((person, i) => {
              const topCredit = person.sampleFilms?.[0]?.title;
              return (
                <motion.div
                  key={person.name}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2, delay: 0.06 + i * 0.03 }}
                  className="flex items-center gap-2 rounded-md bg-[#F2ECE1]/[0.025] px-2 py-1.5 sm:gap-2.5 sm:rounded-none sm:bg-transparent sm:px-0 sm:py-2.5"
                >
                  <span className="font-mono-tech hidden w-4 shrink-0 text-[9px] text-[#F2ECE1]/40 sm:inline">
                    0{i + 2}
                  </span>
                  {person.photoUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={proxyImg(person.photoUrl) ?? person.photoUrl}
                      alt={person.name}
                      draggable={false}
                      className="h-8 w-8 shrink-0 rounded-[3px] border border-[#F2ECE1]/16 object-cover sm:h-9 sm:w-9"
                    />
                  ) : (
                    <div className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-[#F2ECE1]/16 bg-[#0E0F12] text-xs text-[#F2ECE1] sm:h-9 sm:w-9">
                      {person.name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10.5px] font-semibold text-[#F2ECE1] sm:text-xs">
                      {person.name}
                    </p>
                    {topCredit ? (
                      <p className="truncate text-[9px] text-[#F2ECE1]/45">
                        {topCredit}
                      </p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono-tech text-[9.5px] font-semibold text-[#F2ECE1]/85 sm:text-[10.5px]">
                      {person.count}
                      <span className="hidden sm:inline">
                        {" "}
                        {person.count === 1 ? unitFilm : unitFilms}
                      </span>
                    </p>
                    {person.avgRating ? (
                      <p className="font-mono-tech mt-0.5 hidden text-[8.5px] font-semibold text-[#FF8000] sm:block">
                        {person.avgRating.toFixed(1)}★
                      </p>
                    ) : null}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Swipeable 2-row auto-fit poster gallery (Option A animations)      */
/*   - theaters: Program Booklet 3D Page Flip + paper-fold shadow     */
/*   - contact-sheet: 35mm Film Strip Advance + lightbox click flash  */
/* ------------------------------------------------------------------ */

function InlineStubPager({
  theme,
  page,
  totalPages,
  totalFilms,
  onSelect,
}: {
  theme: "paper" | "dark";
  page: number;
  totalPages: number;
  totalFilms: number;
  onSelect: (nextPage: number, dir: number) => void;
}) {
  const isPaper = theme === "paper";
  const hasPrev = page > 0;
  const hasNext = page < totalPages - 1;

  if (totalPages <= 1) {
    return isPaper ? (
      <span className="font-mono-tech shrink-0 whitespace-nowrap text-[9px] font-semibold tracking-[0.16em] text-[#57524A] sm:text-[10px]">
        NO. 02026-35MM
      </span>
    ) : (
      <div className="flex h-6 shrink-0 items-center justify-between px-3 sm:px-5">
        <span className="font-mono-tech text-[8.5px] tracking-[0.18em] text-[#F2ECE1]/35 uppercase">
          35MM LIGHTBOX
        </span>
        <span className="font-mono-tech text-[8.5px] tracking-[0.16em] text-[#F2ECE1]/45 uppercase">
          ALL {totalFilms} {totalFilms === 1 ? "FILM" : "FILMS"}
        </span>
      </div>
    );
  }

  if (isPaper) {
    return (
      <div
        data-no-nav
        className="flex shrink-0 items-center gap-1.5 sm:gap-2"
      >
        <span
          data-export-ignore="true"
          className="font-mono-tech hidden text-[8px] tracking-[0.16em] text-[#57524A]/70 uppercase sm:inline"
        >
          SWIPE
        </span>
        <button
          data-export-ignore="true"
          type="button"
          disabled={!hasPrev}
          onClick={() => hasPrev && onSelect(page - 1, -1)}
          aria-label="Previous page"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#141414]/20 bg-[#141414]/[0.04] text-[#141414] transition-colors hover:border-[#D93829] hover:text-[#D93829] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5 px-0.5">
          <span className="font-mono-tech whitespace-nowrap text-[9.5px] font-bold tracking-[0.14em] text-[#141414] sm:text-[10px]">
            {page + 1} / {totalPages}
          </span>
          {totalPages <= 6 && (
            <div data-export-ignore="true" className="hidden items-center gap-1 sm:flex">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const active = idx === page;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => idx !== page && onSelect(idx, idx > page ? 1 : -1)}
                    aria-label={`Page ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      active
                        ? "w-3 bg-[#D93829]"
                        : "w-1.5 bg-[#141414]/20 hover:bg-[#141414]/45"
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <button
          data-export-ignore="true"
          type="button"
          disabled={!hasNext}
          onClick={() => hasNext && onSelect(page + 1, 1)}
          aria-label="Next page"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#141414]/20 bg-[#141414]/[0.04] text-[#141414] transition-colors hover:border-[#D93829] hover:text-[#D93829] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      data-no-nav
      className="flex h-6 shrink-0 items-center justify-between gap-2 px-3 sm:px-5"
    >
      <span
        data-export-ignore="true"
        className="font-mono-tech text-[8.5px] tracking-[0.18em] text-[#F2ECE1]/45 uppercase"
      >
        ← SWIPE FILM →
      </span>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          data-export-ignore="true"
          type="button"
          disabled={!hasPrev}
          onClick={() => hasPrev && onSelect(page - 1, -1)}
          aria-label="Previous sheet"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#F2ECE1]/18 bg-[#16181d] text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5">
          <span className="font-mono-tech whitespace-nowrap text-[9.5px] font-bold tracking-[0.16em] text-[#FF8000]">
            SHEET {page + 1} / {totalPages}
          </span>
          {totalPages <= 6 && (
            <div data-export-ignore="true" className="hidden items-center gap-1 sm:flex">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const active = idx === page;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => idx !== page && onSelect(idx, idx > page ? 1 : -1)}
                    aria-label={`Sheet ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      active
                        ? "w-3 bg-[#FF8000]"
                        : "w-1.5 bg-[#F2ECE1]/25 hover:bg-[#F2ECE1]/55"
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <button
          data-export-ignore="true"
          type="button"
          disabled={!hasNext}
          onClick={() => hasNext && onSelect(page + 1, 1)}
          aria-label="Next sheet"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-[#F2ECE1]/18 bg-[#16181d] text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] disabled:cursor-not-allowed disabled:opacity-25"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const BOOK_PAGE_VARIANTS = {
  enter: (d: number) => ({
    rotateY: d >= 0 ? 24 : -24,
    x: d >= 0 ? 32 : -32,
    opacity: 0,
    transformOrigin: d >= 0 ? "100% 50%" : "0% 50%",
  }),
  center: {
    rotateY: 0,
    x: 0,
    opacity: 1,
    transformOrigin: "50% 50%",
  },
  exit: (d: number) => ({
    rotateY: d >= 0 ? -24 : 24,
    x: d >= 0 ? -32 : 32,
    opacity: 0,
    transformOrigin: d >= 0 ? "0% 50%" : "100% 50%",
  }),
};

const FILM_STRIP_VARIANTS = {
  enter: (d: number) => ({
    x: d >= 0 ? "38%" : "-38%",
    opacity: 0.15,
  }),
  center: {
    x: "0%",
    opacity: 1,
  },
  exit: (d: number) => ({
    x: d >= 0 ? "-38%" : "38%",
    opacity: 0.15,
  }),
};

function PaginatedPosterGrid({
  films,
  variant,
  keyPrefix = "",
  page,
  pageDir,
  onSwipePage,
  onSwipeStart,
  onTotalPagesChange,
}: {
  films: FilmEntry[];
  variant: "theaters" | "contact-sheet";
  keyPrefix?: string;
  page: number;
  pageDir: number;
  onSwipePage: (nextPage: number, dir: number) => void;
  onSwipeStart?: () => void;
  onTotalPagesChange?: (totalPages: number) => void;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const [layout, setLayout] = useState<{
    cols: number;
    rows: number;
    maxCardW: number | undefined;
    padX: number;
    padY: number;
    colGap: number;
    rowGap: number;
    compact: boolean;
  }>({
    cols: 6,
    rows: 2,
    maxCardW: undefined,
    padX: 18,
    padY: 12,
    colGap: 12,
    rowGap: 12,
    compact: false,
  });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const compute = (force = false) => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (W <= 0 || H <= 0) return;
      if (
        !force &&
        Math.abs(W - lastSizeRef.current.w) < 2 &&
        Math.abs(H - lastSizeRef.current.h) < 2
      ) {
        return;
      }
      lastSizeRef.current = { w: W, h: H };

      const isMobile = W < 540;
      const padX = isMobile ? 12 : 18;
      const padY = isMobile ? 10 : 12;
      const colGap = isMobile ? 8 : 12;
      const rowGap = isMobile ? 10 : 12;
      const innerW = Math.max(160, W - padX * 2);

      // Reserve exact vertical caption space so row 2's poster + title (+ stars)
      // NEVER get cut off on any laptop or mobile viewport height.
      const captionH =
        variant === "theaters"
          ? isMobile
            ? 32
            : 36
          : isMobile
          ? 20
          : 22;

      // Desktop: always 2 rows × 6 columns (12 per page).
      // Mobile: adapts cleanly between 3 and 4 columns × 2 rows based on exact phone size.
      const minCols = isMobile ? 3 : 6;
      const maxCols = isMobile ? 4 : 6;
      const rows = films.length <= minCols ? 1 : 2;

      const availRowH = rows === 1 ? H - padY * 2 : (H - padY * 2 - rowGap) / 2;
      const maxPosterH = Math.max(60, availRowH - captionH);
      const maxPosterW = Math.floor(maxPosterH * (2 / 3));

      let cols = maxCols;
      for (let c = minCols; c <= maxCols; c++) {
        const cellW = (innerW - (c - 1) * colGap) / c;
        if (cellW <= maxPosterW + 2) {
          cols = c;
          break;
        }
      }

      const cellW = (innerW - (cols - 1) * colGap) / cols;
      const maxCardW =
        cellW > maxPosterW ? Math.max(46, Math.floor(maxPosterW / 2) * 2) : undefined;
      const compact = (maxCardW ?? cellW) < 82;

      setLayout((prev) => {
        if (
          prev.cols === cols &&
          prev.rows === rows &&
          prev.maxCardW === maxCardW &&
          prev.padX === padX &&
          prev.padY === padY &&
          prev.colGap === colGap &&
          prev.rowGap === rowGap &&
          prev.compact === compact
        ) {
          return prev;
        }
        return { cols, rows, maxCardW, padX, padY, colGap, rowGap, compact };
      });
    };

    compute(true);
    const ro = new ResizeObserver(() => compute(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [films.length, variant]);

  const perPage = Math.max(1, layout.cols * layout.rows);
  const totalPages = Math.max(1, Math.ceil(films.length / perPage));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    onTotalPagesChange?.(totalPages);
  }, [totalPages, onTotalPagesChange]);

  const startIndex = safePage * perPage;
  const pageFilms = films.slice(startIndex, startIndex + perPage);
  const isTheaters = variant === "theaters";
  const canSwipe = totalPages > 1;

  return (
    <div
      ref={viewportRef}
      style={isTheaters ? { perspective: 1200 } : undefined}
      className={`relative flex min-h-0 flex-1 flex-col justify-center overflow-hidden text-left ${
        canSwipe ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      {/* Paper crease shadow sweep on Program Booklet page flip */}
      {isTheaters && canSwipe && (
        <motion.div
          key={`fold-${safePage}-${pageDir}`}
          data-export-ignore="true"
          initial={{ opacity: 0.24, x: pageDir >= 0 ? "55%" : "-55%" }}
          animate={{ opacity: 0, x: pageDir >= 0 ? "-55%" : "55%" }}
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-1/2"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(20,16,10,0.22) 50%, transparent 100%)",
          }}
        />
      )}

      {/* Subtle warm tungsten lightbox click flash on 35mm Film Strip advance */}
      {!isTheaters && canSwipe && (
        <motion.div
          key={`flash-${keyPrefix}${safePage}`}
          data-export-ignore="true"
          initial={{ opacity: 0.14 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.34, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-20 bg-[#FF8000]"
        />
      )}

      <AnimatePresence mode="wait" custom={pageDir} initial={false}>
        <motion.div
          key={`${keyPrefix}p-${safePage}`}
          custom={pageDir}
          variants={isTheaters ? BOOK_PAGE_VARIANTS : FILM_STRIP_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            duration: isTheaters ? 0.36 : 0.32,
            ease: [0.22, 1, 0.36, 1],
          }}
          drag={canSwipe ? "x" : false}
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.22}
          onDragStart={() => onSwipeStart?.()}
          onDragEnd={(_, info) => {
            if (!canSwipe) return;
            const swipedLeft = info.offset.x < -42 || info.velocity.x < -300;
            const swipedRight = info.offset.x > 42 || info.velocity.x > 300;
            if (swipedLeft && safePage < totalPages - 1) {
              onSwipePage(safePage + 1, 1);
            } else if (swipedRight && safePage > 0) {
              onSwipePage(safePage - 1, -1);
            }
          }}
          className="export-flat-3d grid w-full content-start items-start justify-items-center"
          style={{
            gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`,
            columnGap: `${layout.colGap}px`,
            rowGap: `${layout.rowGap}px`,
            padding: `${layout.padY}px ${layout.padX}px`,
            touchAction: canSwipe ? "pan-y" : undefined,
          }}
        >
          {pageFilms.map((film, i) => {
            const globalIndex = startIndex + i;
            return (
              <motion.div
                key={`${keyPrefix}${film.id}-${globalIndex}`}
                initial={
                  isTheaters
                    ? { opacity: 0, scale: 0.95, y: 8 }
                    : { opacity: 0, scale: 0.96, y: 8 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{
                  delay: Math.min(i, 12) * 0.025,
                  duration: 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`w-full min-w-0 ${isTheaters ? "" : "export-clear-filter"}`}
                style={layout.maxCardW ? { maxWidth: `${layout.maxCardW}px` } : undefined}
              >
                <PosterThumb
                  title={film.title}
                  year={film.year}
                  posterUrl={film.posterUrl}
                  index={globalIndex}
                  className={isTheaters ? "border-[#141414]/20 shadow-md" : ""}
                />
                {isTheaters ? (
                  <>
                    <p
                      className={`mt-1 truncate leading-tight font-bold text-[#141414] ${
                        layout.compact ? "text-[10px]" : "text-[11px] sm:text-xs"
                      }`}
                    >
                      {film.title}
                    </p>
                    <p
                      className={`font-mono-tech leading-tight font-semibold text-[#d46900] ${
                        layout.compact ? "text-[8.5px]" : "text-[9.5px] sm:text-[10px]"
                      }`}
                    >
                      {formatStars(film.rating)}
                    </p>
                  </>
                ) : (
                  <p
                    className={`font-mono-tech mt-1 truncate leading-tight text-[#FF8000]/80 ${
                      layout.compact ? "text-[8.5px]" : "text-[9px] sm:text-[10px]"
                    }`}
                  >
                    {String(globalIndex + 1).padStart(2, "0")}A{" "}
                    <span className="text-[#F2ECE1]/65">· {film.title}</span>
                  </p>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main story player                                                   */
/* ------------------------------------------------------------------ */

export function WrappedStory({
  payload,
  stats,
  onOpenDashboard,
  onOpenExport,
  onReset,
}: WrappedStoryProps) {
  const { t: en, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const localizedPersona = CRITIC_PERSONAS[locale][getPersonaKey(stats.avgRating)];
  const slides = useMemo<SlideId[]>(() => {
    const list: SlideId[] = ["intro", "big-number"];
    if (stats.firstFilm || stats.lastFilm) list.push("first-last");
    if (stats.monthlyBuckets.some((m) => m.count > 0)) list.push("monthly");
    if (stats.decades.length > 0 || stats.oldestFilm) list.push("time-machine");
    if (stats.topCountries.length > 0) list.push("countries");
    if (stats.topGenres.length > 0) list.push("genres");
    if (stats.mostRewatched.length > 0) list.push("rewatches");
    if (stats.topDirectors.length > 0) list.push("directors");
    if (stats.topActors.length > 0 || stats.topActresses.length > 0) list.push("cast");
    if (stats.theaterFilms.length > 0 || stats.currentYearReleases.length > 0) list.push("theaters");
    list.push("ratings");
    if (stats.ratingBuckets.some((b) => ["5.0", "4.5", "4.0"].includes(b.key) && b.count > 0))
      list.push("five-star");
    if (stats.featuredReview) list.push("reviews");
    list.push("final");
    return list;
  }, [stats]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("slide");
  const [direction, setDirection] = useState(1);
  const [restartKey, setRestartKey] = useState(0);
  const [progressResetKey, setProgressResetKey] = useState(0);
  const [held, setHeld] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [scrollPaused, setScrollPaused] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [theatersPage, setTheatersPage] = useState({ page: 0, dir: 1, total: 1 });
  const [contactPage, setContactPage] = useState({ page: 0, dir: 1, total: 1 });
  const [tierKey, setTierKey] = useState<"5.0" | "4.5" | "4.0">(() => {
    const first = (["5.0", "4.5", "4.0"] as const).find(
      (k) => (stats.ratingBuckets.find((b) => b.key === k)?.count ?? 0) > 0
    );
    return first ?? "5.0";
  });

  const paused =
    held || manualPaused || scrollPaused || docHidden || saveState === "saving";
  const isPartial = Boolean(payload.isPartial);
  const currentSlide = slides[index] ?? "intro";
  const isLast = index === slides.length - 1;
  const ambience = SLIDE_AMBIENCE[currentSlide];

  const rootRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<{
    x: number;
    y: number;
    holdTimer: number | null;
    holding: boolean;
    moved: boolean;
  } | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const cutsceneFor = useCallback(
    (id: SlideId) => {
      if (id === "time-machine") {
        const tm = TIME_MACHINE_COPY[locale];
        return { lead: tm.cutsceneLead, punch: tm.cutscenePunch };
      }
      return (en.story.cutscenes as Record<string, { lead: string; punch: string }>)[id as CutsceneKey];
    },
    [en.story.cutscenes, locale]
  );

  /* ---------------- navigation ---------------- */
  const goNext = useCallback(() => {
    if (phase === "cutscene") {
      setPhase("slide");
      return;
    }
    if (index >= slides.length - 1) return;
    const nextId = slides[index + 1];
    setDirection(1);
    setIndex(index + 1);
    setPhase(cutsceneFor(nextId) ? "cutscene" : "slide");
  }, [phase, index, slides, cutsceneFor]);

  const goPrev = useCallback(() => {
    setDirection(-1);
    if (phase === "cutscene") {
      setIndex(Math.max(0, index - 1));
      setPhase("slide");
      return;
    }
    if (index === 0) {
      setRestartKey((k) => k + 1);
      return;
    }
    setIndex(index - 1);
    setPhase("slide");
  }, [phase, index]);

  /* ---------------- keyboard ---------------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === " ") {
        e.preventDefault();
        setManualPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev]);

  /* ---------------- tab visibility ---------------- */
  useEffect(() => {
    const onVis = () => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  /* ---------------- tap / hold gestures ---------------- */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("[data-no-nav]")) {
      pressRef.current = null;
      return;
    }
    const holdTimer = window.setTimeout(() => {
      if (pressRef.current) {
        pressRef.current.holding = true;
        setHeld(true);
      }
    }, HOLD_DELAY_MS);
    pressRef.current = { x: e.clientX, y: e.clientY, holdTimer, holding: false, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = pressRef.current;
    if (!p) return;
    if (Math.abs(e.clientX - p.x) > TAP_TOLERANCE_PX || Math.abs(e.clientY - p.y) > TAP_TOLERANCE_PX) {
      p.moved = true;
    }
  };

  const endPress = (e: React.PointerEvent, cancelled = false) => {
    const p = pressRef.current;
    if (!p) return;
    pressRef.current = null;
    if (p.holdTimer) window.clearTimeout(p.holdTimer);
    if (p.holding) {
      setHeld(false);
      return;
    }
    if (cancelled || p.moved) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < BACK_ZONE) goPrev();
    else goNext();
  };

  const onScrollCapture = () => {
    setScrollPaused(true);
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => setScrollPaused(false), SCROLL_PAUSE_MS);
  };

  // When user flips pages inside Theatrical Releases or Contact Sheet,
  // restart the top story progress bar and grant a comfortable reading pause.
  const bumpGalleryTimer = useCallback(() => {
    setProgressResetKey((k) => k + 1);
    setScrollPaused(true);
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => setScrollPaused(false), 2600);
  }, []);

  const handleTheatersTotal = useCallback((total: number) => {
    setTheatersPage((prev) =>
      prev.total === total && prev.page < total
        ? prev
        : { ...prev, total, page: Math.min(prev.page, Math.max(0, total - 1)) }
    );
  }, []);

  const handleContactTotal = useCallback((total: number) => {
    setContactPage((prev) =>
      prev.total === total && prev.page < total
        ? prev
        : { ...prev, total, page: Math.min(prev.page, Math.max(0, total - 1)) }
    );
  }, []);

  /* ---------------- save current slide as real PNG ---------------- */
  const handleSaveCurrentSlide = async () => {
    if (!rootRef.current || saveState === "saving") return;
    setSaveState("saving");
    try {
      const dataUrl = await exportNodeToPng(rootRef.current, {
        pixelRatio: 2,
        backgroundColor: "#0E0F12",
        resetRootPosition: true,
      });
      const slideNum = String(index + 1).padStart(2, "0");
      const filename = `reel-${payload.year}-${payload.profile.username}-${slideNum}-${currentSlide}.png`;
      downloadPngDataUrl(dataUrl, filename);

      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 1800);
    } catch {
      setSaveState("idle");
    }
  };

  /* ---------------- derived data ---------------- */
  const tierFilms = useMemo(() => {
    const bucket = stats.ratingBuckets.find((b) => b.key === tierKey);
    const seen = new Set<string>();
    return (bucket?.films ?? []).filter((f) => {
      const k = `${f.title.toLowerCase()}__${f.year ?? ""}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [stats.ratingBuckets, tierKey]);

  const ratedOnlyBuckets = stats.ratingBuckets.filter((b) => b.value !== null);
  const maxRatingCount = Math.max(1, ...ratedOnlyBuckets.map((b) => b.count));
  const maxMonthCount = Math.max(1, ...stats.monthlyBuckets.map((m) => m.count));

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 32 : -32, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? -32 : 32, opacity: 0 }),
  };

  const wrap = "flex h-full w-full flex-col items-center justify-center gap-3.5 sm:gap-5";

  /* ---------------- bespoke cinema slide renderer ---------------- */
  const renderSlide = (id: SlideId) => {
    switch (id) {
      /* 1. INTRO — Festival Premiere Billing Program */
      case "intro": {
        const introOwner = formatIntroOwner(locale, payload.profile.displayName, payload.year);
        return (
          <motion.div
            initial={{ clipPath: "inset(36% 0% 36% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
            className={`${wrap} export-clear-filter max-w-xl text-center`}
          >
            <div className="font-mono-tech flex items-center gap-3 text-[10px] tracking-[0.28em] text-[#F2ECE1]/55">
              <span>OFFICIAL SELECTION</span>
              <span className="text-[#FF8000]">·</span>
              <span>{payload.year}</span>
            </div>

            {/* Member avatar / monogram — clean editorial frame */}
            <div className="relative my-2 flex items-center justify-center">
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.45 }}
              >
                {payload.profile.avatarUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={proxyImg(payload.profile.avatarUrl) ?? payload.profile.avatarUrl}
                    alt={payload.profile.displayName}
                    draggable={false}
                    className="h-20 w-20 rounded-full border border-[#F2ECE1]/30 object-cover"
                  />
                ) : (
                  <div className="font-display flex h-20 w-20 items-center justify-center rounded-full border border-[#F2ECE1]/25 bg-[#16181d] text-4xl text-[#F2ECE1]">
                    {payload.profile.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
              </motion.div>
            </div>

            <h2
              className={`font-display text-[#F2ECE1] ${
                isWideScript
                  ? "text-4xl leading-[1.24] sm:text-6xl"
                  : "text-5xl leading-[1.06] sm:text-8xl"
              }`}
            >
              <span className="block overflow-hidden px-1 pt-[0.18em] pb-[0.18em]">
                <motion.span
                  initial={{ y: "108%" }}
                  animate={{ y: "0%" }}
                  transition={{ delay: 0.28, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                  className="block"
                >
                  {introOwner.accentFirst && introOwner.prefix ? (
                    <>
                      <span className={`text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}>
                        {introOwner.prefix}
                      </span>{" "}
                      <span>{introOwner.main}</span>
                    </>
                  ) : (
                    <>
                      <span>{introOwner.main}</span>
                      <span
                        className={`pr-1 text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}
                      >
                        {introOwner.accent}
                      </span>
                    </>
                  )}
                </motion.span>
              </span>
            </h2>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.46, duration: 0.45 }}
              className="max-w-md text-sm text-[#F2ECE1]/65 sm:text-base"
            >
              {en.story.slides.introSubtitle}
            </motion.p>

            {/* Classic movie poster credit block */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.62 }}
              className="font-mono-tech mt-2 w-full max-w-sm border-y border-[#F2ECE1]/12 py-2.5 text-[9px] tracking-[0.22em] text-[#F2ECE1]/45 uppercase"
            >
              REEL YEAR · {payload.year} EDITION · @{payload.profile.username}
            </motion.div>
          </motion.div>
        );
      }

      /* 2. BIG NUMBER — Authentic Vintage Box-Office Season Ticket with Double Border & Ruled Ledger */
      case "big-number": {
        const weeklyDots = Math.min(7, Math.max(1, Math.round(stats.avgPerWeek)));
        const hasMinutes = stats.totalMinutes > 0;
        const heroCount = hasMinutes ? stats.totalMinutes : stats.totalFilms;
        return (
          <div className={`${wrap} max-w-md`}>
            <SlideHeading
              eyebrow={en.story.slides.bigNumberEyebrow}
              title={
                <>
                  {en.story.slides.bigNumberHeadlineA}{" "}
                  <span className="italic text-[#00E054]">{en.story.slides.bigNumberHeadlineB}</span>
                </>
              }
              color="text-[#00E054]"
            />
            <motion.div
              initial={{ scale: 0.92, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="ticket-float-3d w-full"
            >
              <TicketCard
                headerLeft={`@${payload.profile.username} · SEASON ${payload.year}`}
                stampText={`${payload.year} REEL`}
                animateStamp
                shimmer
                showBarcode
                className="w-full"
              >
                <div className="p-3.5 sm:p-4">
                  {/* Vintage double-line ticket border */}
                  <div className="relative rounded-lg border border-[#141414]/25 px-4 py-4 text-center sm:px-5 sm:py-5">
                    <div className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-[#141414]/12" />

                    {/* Auditorium / Row / Seat micro-meta */}
                    <div className="font-mono-tech flex items-center justify-between border-b border-[#141414]/12 pb-2 text-[8px] font-semibold tracking-[0.2em] text-[#57524A] uppercase sm:text-[9px]">
                      <span>SCREEN 01</span>
                      <span className="text-[#D93829]">★ ADMIT ONE ★</span>
                      <span>SEAT {String(stats.totalFilms).padStart(3, "0")}</span>
                    </div>

                    {/* Hero Number (Total Minutes counting up first for dramatic impact) */}
                    <div className="relative my-3 flex items-center justify-center gap-3">
                      <span className="hidden h-px flex-1 bg-[#141414]/15 sm:block" />
                      <p
                        className={`font-display leading-[0.88] text-[#141414] tabular-nums ${
                          heroCount >= 10000
                            ? "text-[4.15rem] sm:text-[5.25rem]"
                            : "text-[5.2rem] sm:text-[6.4rem]"
                        }`}
                      >
                        <AnimatedCounter value={heroCount} />
                      </p>
                      <span className="hidden h-px flex-1 bg-[#141414]/15 sm:block" />
                    </div>

                    <p
                      className={`font-display leading-tight text-[#141414] ${
                        isWideScript
                          ? "text-xl font-semibold sm:text-2xl"
                          : "text-2xl italic sm:text-3xl"
                      }`}
                    >
                      {hasMinutes
                        ? `${MINUTES_IN_SEAT_LABEL[locale] ?? MINUTES_IN_SEAT_LABEL.en} · ${payload.year}`
                        : isPartial
                        ? `recent logs from ${payload.year}`
                        : `${en.story.slides.bigNumberTitle} ${payload.year}`}
                    </p>

                    {/* Weekly pace indicator */}
                    <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-[#141414]/15 bg-[#141414]/[0.04] px-3 py-1">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {Array.from({ length: 7 }).map((_, dotIdx) => (
                          <span
                            key={dotIdx}
                            className={`h-1.5 w-1.5 rounded-full ${
                              dotIdx < weeklyDots ? "bg-[#D93829]" : "bg-[#141414]/15"
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-mono-tech text-[9px] font-semibold tracking-[0.1em] text-[#57524A]">
                        ~{stats.avgPerWeek} / WEEK
                      </span>
                    </div>

                    {/* Delayed 2-Column Follow-up Reveal: Films Watched + Equivalent Full Days */}
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.85, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      className="mt-4 grid grid-cols-2 divide-x divide-[#141414]/15 border-t border-[#141414]/15 pt-3.5"
                    >
                      <div className="px-2">
                        <p className="font-display text-3xl leading-none text-[#D93829] sm:text-4xl">
                          {stats.totalFilms}
                        </p>
                        <p className="font-mono-tech mt-1 text-[8.5px] font-semibold tracking-[0.14em] text-[#57524A] uppercase">
                          {stats.totalFilms === 1 ? en.story.units.film : en.story.units.films}
                        </p>
                      </div>
                      <div className="px-2">
                        <p className="font-display text-3xl leading-none text-[#008c34] sm:text-4xl">
                          {stats.totalDays > 0 ? stats.totalDays : "—"}
                        </p>
                        <p className="font-mono-tech mt-1 text-[8.5px] font-semibold tracking-[0.14em] text-[#57524A] uppercase">
                          {en.story.units.days}
                          {stats.totalHours > 0 ? ` · ${stats.totalHours}h` : ""}
                        </p>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </TicketCard>
            </motion.div>
          </div>
        );
      }

      /* 3. FIRST & LAST — Two angled tickets joined by a glowing 35mm timeline bar + day-span pill */
      case "first-last": {
        const edgeLabels = TIMELINE_EDGE_LABELS[locale];
        let daySpan: number | null = null;
        if (stats.firstFilm?.watchedDate && stats.lastFilm?.watchedDate) {
          const t0 = new Date(stats.firstFilm.watchedDate).getTime();
          const t1 = new Date(stats.lastFilm.watchedDate).getTime();
          if (!Number.isNaN(t0) && !Number.isNaN(t1) && t1 >= t0) {
            daySpan = Math.round((t1 - t0) / 86400000);
          }
        }
        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              eyebrow={en.story.slides.firstLastEyebrow}
              title={en.story.slides.firstLastTitle}
              color="text-[#40BCF4]"
            />

            {/* Animated film timeline bar linking Opening → Closing with day-span badge */}
            <div className="flex w-full max-w-md shrink-0 items-center gap-3 px-2">
              <span className="font-mono-tech shrink-0 text-[9px] font-bold tracking-[0.16em] text-[#00E054]">
                {edgeLabels.opening}
              </span>
              <div className="relative flex flex-1 items-center justify-center">
                <div className="relative h-px w-full bg-[#F2ECE1]/20">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: "0% 50%" }}
                    className="absolute inset-0 bg-gradient-to-r from-[#00E054] via-[#40BCF4] to-[#FF8000]"
                  />
                  <motion.span
                    initial={{ left: "0%" }}
                    animate={{ left: "100%" }}
                    transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF8000] shadow-[0_0_12px_#FF8000]"
                  />
                </div>
                {daySpan !== null && daySpan > 0 && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.55, duration: 0.35 }}
                    className="font-mono-tech absolute rounded-full border border-[#40BCF4]/40 bg-[#0E0F12] px-2.5 py-0.5 text-[8.5px] font-bold tracking-[0.14em] text-[#40BCF4] shadow-sm"
                  >
                    {formatDaySpan(locale, daySpan)}
                  </motion.span>
                )}
              </div>
              <span className="font-mono-tech shrink-0 text-[9px] font-bold tracking-[0.16em] text-[#FF8000]">
                {edgeLabels.closing}
              </span>
            </div>

            <div className="grid w-full grid-cols-1 items-stretch gap-2.5 sm:grid-cols-2 sm:gap-5">
              {[
                {
                  label: isPartial ? "EARLIEST IN FEED" : en.story.slides.firstLabel,
                  film: stats.firstFilm,
                  fromX: -54,
                  tone: "text-[#008c34]",
                  stamp: "OPENING",
                  reelCode: "LOG #001 · OPENING",
                },
                {
                  label: isPartial ? "LATEST LOG" : en.story.slides.lastLabel,
                  film: stats.lastFilm,
                  fromX: 54,
                  tone: "text-[#d46900]",
                  stamp: "FINALE",
                  reelCode: `LOG #${String(stats.totalFilms).padStart(3, "0")} · FINALE`,
                },
              ].map(({ label, film, fromX, tone, stamp, reelCode }, idx) => {
                if (!film) return null;
                const metaParts: string[] = [];
                if (film.year) metaParts.push(String(film.year));
                if (film.runtime) metaParts.push(`${film.runtime}m`);
                if (film.genres?.[0]) metaParts.push(film.genres[0]);
                return (
                  <motion.div
                    key={label}
                    initial={{ x: fromX, opacity: 0, rotate: idx === 0 ? -4 : 4 }}
                    animate={{ x: 0, opacity: 1, rotate: idx === 0 ? -1.5 : 1.5 }}
                    transition={{ type: "spring", stiffness: 170, damping: 18, delay: 0.12 + idx * 0.18 }}
                    className="h-full"
                  >
                    <TicketCard
                      fill
                      headerLeft={label}
                      stampText={stamp}
                      animateStamp
                      className="h-full text-left"
                      showBarcode
                      barcodeRight={
                        <span className="font-mono-tech shrink-0 whitespace-nowrap text-[9px] font-bold tracking-[0.14em] text-[#57524A] sm:text-[9.5px]">
                          {reelCode}
                        </span>
                      }
                    >
                      <div className="flex flex-1 gap-3.5 p-3.5 sm:gap-4 sm:p-5">
                        <div className="w-[72px] shrink-0 sm:w-[88px]">
                          <PosterThumb
                            title={film.title}
                            year={film.year}
                            posterUrl={film.posterUrl}
                            index={idx}
                            className="border-[#141414]/20 shadow-sm"
                          />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                          <div>
                            <p className="font-mono-tech text-[9.5px] font-bold tracking-[0.12em] text-[#57524A] uppercase">
                              {formatDateShort(film.watchedDate)}
                            </p>
                            <h3 className="font-display mt-1 line-clamp-2 text-2xl leading-[1.1] text-[#141414] sm:text-[1.65rem]">
                              {film.title}
                            </h3>
                            {metaParts.length > 0 && (
                              <p className="font-mono-tech mt-1.5 truncate text-[9.5px] text-[#57524A]/85">
                                {metaParts.join(" · ")}
                              </p>
                            )}
                            {film.director && (
                              <p className="mt-0.5 truncate text-[10.5px] text-[#57524A]/75 italic">
                                Dir. {film.director}
                              </p>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-dashed border-[#141414]/15 pt-2">
                            <p className={`text-sm font-bold tracking-tight ${tone}`}>
                              {formatStars(film.rating)}
                            </p>
                            <div className="flex items-center gap-1.5">
                              {film.liked && (
                                <span className="font-mono-tech text-[10px] font-bold text-[#C83223]">
                                  ♥
                                </span>
                              )}
                              {film.rewatch && (
                                <span className="font-mono-tech rounded border border-[#C83223]/50 px-1.5 py-0.5 text-[7.5px] font-bold tracking-[0.1em] text-[#C83223]">
                                  REWATCH
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </TicketCard>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      }

      /* 4. MONTHLY RHYTHM — Analog Exposure Sheet, Peak Reference Line & Cinema Habits Strip */
      case "monthly": {
        const mCopy = MONTHLY_COPY[locale];
        const hCopy = HABITS_COPY[locale];
        const shortMonths = SHORT_MONTHS[locale];
        const peakSet = new Set(stats.peakMonths.map((m) => m.monthIndex));
        const peakLabel =
          stats.peakMonths.length === 1
            ? `${en.story.slides.peakMonthPrefix} ${shortMonths[stats.peakMonths[0].monthIndex]} (${stats.peakMonths[0].count} ${en.story.units.films})`
            : stats.peakMonths.length > 1
            ? `${mCopy.peakTiePrefix} ${stats.peakMonths
                .map((m) => shortMonths[m.monthIndex])
                .join(" & ")} (${stats.peakMonths[0].count} ${en.story.units.films} · ${mCopy.eachSuffix})`
            : null;
        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              eyebrow={en.story.slides.monthlyEyebrow}
              title={en.story.slides.monthlyTitle}
              sub={
                peakLabel ? (
                  <span className="text-[#FF8000]">{peakLabel}</span>
                ) : undefined
              }
            />
            <div className="relative w-full overflow-hidden rounded-xl border border-[#F2ECE1]/14 bg-[#12141a] p-4 sm:p-6">
              {/* Technical Exposure Sheet Header */}
              <div className="font-mono-tech mb-3.5 flex items-center justify-between border-b border-[#F2ECE1]/10 pb-2 text-[9px] tracking-[0.2em] text-[#F2ECE1]/45">
                <span>EXPOSURE SHEET · {payload.year}</span>
                <span>MAX: {maxMonthCount} {en.story.units.films}</span>
              </div>

              <div className="relative">
                {/* Dashed reference line across peak height */}
                <div className="pointer-events-none absolute inset-x-0 top-5 flex items-center">
                  <div className="h-px w-full border-t border-dashed border-[#FF8000]/35" />
                </div>
                <div className="pointer-events-none absolute inset-x-0 top-1/2 flex items-center">
                  <div className="h-px w-full border-t border-dashed border-[#F2ECE1]/10" />
                </div>

                <div className="relative z-10 flex h-40 items-end justify-between gap-1.5 pt-5 sm:h-48 sm:gap-2.5">
                  {stats.monthlyBuckets.map((m, i) => {
                    const pct = (m.count / maxMonthCount) * 100;
                    const isPeak = peakSet.has(m.monthIndex) && m.count > 0;
                    return (
                      <div
                        key={m.shortLabel}
                        className="relative flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                      >
                        <motion.span
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.3 + i * 0.03 }}
                          className={`font-mono-tech text-[9px] sm:text-[10px] ${
                            isPeak ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/55"
                          }`}
                        >
                          {m.count > 0 ? m.count : ""}
                        </motion.span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(m.count > 0 ? 6 : 2, pct)}%` }}
                          transition={{ duration: 0.8, delay: 0.12 + i * 0.055, ease: [0.22, 1, 0.36, 1] }}
                          className={`w-full rounded-t-[3px] ${
                            isPeak
                              ? "bg-[#FF8000]"
                              : m.count > 0
                              ? "bg-[#F2ECE1]/70"
                              : "bg-[#F2ECE1]/12"
                          }`}
                        />
                        <span
                          className={`font-mono-tech text-[8px] sm:text-[10px] ${
                            isPeak ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/45"
                          }`}
                        >
                          {shortMonths[m.monthIndex]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cinema Habits 3-cell strip: Streak · Marathon Day · Favorite Weekday */}
              <div className="mt-3.5 grid grid-cols-3 divide-x divide-[#F2ECE1]/10 border-t border-[#F2ECE1]/10 pt-3 text-center">
                <div className="px-1.5">
                  <p className="font-mono-tech truncate text-[8px] tracking-[0.14em] text-[#F2ECE1]/45 uppercase">
                    {hCopy.streakLabel}
                  </p>
                  <p className="font-display mt-0.5 truncate text-lg leading-tight text-[#FF8000] sm:text-xl">
                    {stats.longestStreak > 0
                      ? `${stats.longestStreak} ${hCopy.streakUnit}`
                      : "—"}
                  </p>
                </div>
                <div className="px-1.5">
                  <p className="font-mono-tech truncate text-[8px] tracking-[0.14em] text-[#F2ECE1]/45 uppercase">
                    {hCopy.marathonLabel}
                  </p>
                  <p className="font-display mt-0.5 truncate text-lg leading-tight text-[#00E054] sm:text-xl">
                    {stats.biggestDay
                      ? `${stats.biggestDay.count} ${stats.biggestDay.count === 1 ? en.story.units.film : en.story.units.films}`
                      : "—"}
                  </p>
                  {stats.biggestDay ? (
                    <p className="font-mono-tech mt-0.5 truncate text-[8px] text-[#F2ECE1]/40">
                      {formatDateShort(stats.biggestDay.date)}
                    </p>
                  ) : null}
                </div>
                <div className="px-1.5">
                  <p className="font-mono-tech truncate text-[8px] tracking-[0.14em] text-[#F2ECE1]/45 uppercase">
                    {hCopy.peakDayLabel}
                  </p>
                  <p className="font-display mt-0.5 truncate text-lg leading-tight text-[#40BCF4] sm:text-xl">
                    {stats.favoriteWeekday
                      ? hCopy.weekdays[stats.favoriteWeekday.dayIndex]
                      : "—"}
                  </p>
                  {stats.favoriteWeekday ? (
                    <p className="font-mono-tech mt-0.5 truncate text-[8px] text-[#F2ECE1]/40">
                      {stats.favoriteWeekday.count}{" "}
                      {stats.favoriteWeekday.count === 1
                        ? en.story.units.film
                        : en.story.units.films}
                    </p>
                  ) : null}
                </div>
              </div>

              <div
                className="sprocket-run mt-3 h-2 text-[#F2ECE1]/18"
                style={{ animationPlayState: paused ? "paused" : "running" }}
              />
            </div>
          </div>
        );
      }

      /* 5. THEATERS / 2026 THEATRICAL RELEASES — Lit Marquee Bulb Ticket Card */
      case "theaters": {
        const hasTheaterTags = stats.theaterFilms.length > 0;
        const films = hasTheaterTags ? stats.theaterFilms : stats.currentYearReleases;
        const tmCopy = TIME_MACHINE_COPY[locale];
        return (
          <div className="flex h-full w-full max-w-3xl flex-col items-center justify-center gap-2 sm:gap-3">
            <SlideHeading
              icon={<Ticket className="h-3.5 w-3.5" />}
              eyebrow={hasTheaterTags ? en.story.slides.theatersEyebrow : en.story.slides.releasesEyebrow}
              title={hasTheaterTags ? en.story.slides.theatersTitle : en.story.slides.releasesTitle}
              sub={
                <span className="text-[#00E054]">
                  {hasTheaterTags
                    ? `${films.length} ${films.length === 1 ? en.story.units.film : en.story.units.films} · BOX OFFICE`
                    : `${films.length} ${tmCopy.releasesSubPrefix} ${payload.year}`}
                </span>
              }
            />

            {/* Cinema Marquee Light Bulb Rail */}
            <div className="flex w-full max-w-xl shrink-0 items-center justify-between px-4">
              {Array.from({ length: 13 }).map((_, idx) => (
                <span
                  key={idx}
                  className="cinema-bulb h-1.5 w-1.5 rounded-full bg-[#FFD859] shadow-[0_0_8px_#FF8000]"
                  style={{ animationDelay: `${(idx % 3) * 0.45}s` }}
                />
              ))}
            </div>

            <TicketCard
              fill
              className="w-full flex-1 max-h-[520px]"
              headerLeft={
                hasTheaterTags
                  ? `${films.length} BIG-SCREEN LOGS`
                  : `${films.length} RELEASES · ${payload.year}`
              }
              stampText={hasTheaterTags ? "BOX OFFICE" : `${payload.year} NEW`}
              animateStamp
              showBarcode
              barcodeRight={
                <InlineStubPager
                  theme="paper"
                  page={theatersPage.page}
                  totalPages={theatersPage.total}
                  totalFilms={films.length}
                  onSelect={(nextPage, dir) => {
                    setTheatersPage((prev) => ({ ...prev, page: nextPage, dir }));
                    bumpGalleryTimer();
                  }}
                />
              }
            >
              <PaginatedPosterGrid
                films={films}
                variant="theaters"
                page={theatersPage.page}
                pageDir={theatersPage.dir}
                onSwipeStart={bumpGalleryTimer}
                onSwipePage={(nextPage, dir) => {
                  setTheatersPage((prev) => ({ ...prev, page: nextPage, dir }));
                  bumpGalleryTimer();
                }}
                onTotalPagesChange={handleTheatersTotal}
              />
            </TicketCard>
          </div>
        );
      }

      /* 6. TIME MACHINE — Decades Era Spectrum + Year Span + Enlarged Oldest / Longest / Shortest Films */
      case "time-machine": {
        const tmCopy = TIME_MACHINE_COPY[locale];
        const topDecade = stats.decades[0];
        const decadeSlice = stats.decades.slice(0, 5);
        const decadeTotal = Math.max(
          1,
          decadeSlice.reduce((s, d) => s + d.count, 0)
        );
        const spectrumSwatches = [
          "#FF8000",
          "#00E054",
          "#40BCF4",
          "#E2B959",
          "#7A7F8A",
        ];
        const validYears = payload.entries
          .map((e) => e.year)
          .filter((y): y is number => typeof y === "number" && y >= 1888 && y <= payload.year + 1);
        const minFilmYear =
          validYears.length > 0 ? Math.min(...validYears) : stats.oldestFilm?.year ?? null;
        const maxFilmYear =
          validYears.length > 0 ? Math.max(...validYears) : payload.year;
        const yearSpan =
          minFilmYear !== null && maxFilmYear >= minFilmYear
            ? maxFilmYear - minFilmYear
            : null;
        const formatRuntime = (mins: number) => {
          const h = Math.floor(mins / 60);
          const m = mins % 60;
          if (h > 0 && m > 0) return `${h}h ${m}m · ${mins} ${tmCopy.minUnit}`;
          return `${mins} ${tmCopy.minUnit}`;
        };
        const extremes = [
          stats.oldestFilm
            ? {
                key: "oldest",
                label: tmCopy.oldestLabel,
                metric: String(stats.oldestFilm.year ?? "—"),
                accent: "text-[#FF8000]",
                film: stats.oldestFilm,
              }
            : null,
          stats.longestFilm
            ? {
                key: "longest",
                label: tmCopy.longestLabel,
                metric: formatRuntime(stats.longestFilm.runtime ?? 0),
                accent: "text-[#00E054]",
                film: stats.longestFilm,
              }
            : null,
          stats.shortestFilm
            ? {
                key: "shortest",
                label: tmCopy.shortestLabel,
                metric: `${stats.shortestFilm.runtime ?? 0} ${tmCopy.minUnit}`,
                accent: "text-[#40BCF4]",
                film: stats.shortestFilm,
              }
            : null,
        ].filter((x): x is NonNullable<typeof x> => x !== null);

        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Clock className="h-3.5 w-3.5" />}
              eyebrow={tmCopy.eyebrow}
              title={tmCopy.title}
              sub={
                topDecade ? (
                  <span className="text-[#FF8000]">
                    {topDecade.label} · {topDecade.count}{" "}
                    {topDecade.count === 1 ? en.story.units.film : en.story.units.films} (
                    {topDecade.percentage}%)
                    {minFilmYear && yearSpan !== null && yearSpan > 0
                      ? ` · ${minFilmYear}–${maxFilmYear} (${yearSpan}Y)`
                      : ""}
                  </span>
                ) : undefined
              }
            />

            <div className="w-full overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#12141a] text-left shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
              {/* Top Era Spectrum Bar + Color-Matched Legend Dots */}
              <div className="border-b border-[#F2ECE1]/12 px-4 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-5">
                <div className="font-mono-tech mb-2 flex items-center justify-between text-[8.5px] tracking-[0.2em] text-[#F2ECE1]/48 uppercase">
                  <span>{tmCopy.decadesLabel}</span>
                  <span>
                    {minFilmYear && yearSpan !== null && yearSpan > 0
                      ? `TIMELINE · ${minFilmYear} — ${maxFilmYear}`
                      : `ERA SPECTRUM · ${payload.year}`}
                  </span>
                </div>
                {decadeSlice.length > 0 && (
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE1]/[0.06]">
                    {decadeSlice.map((d, i) => (
                      <motion.div
                        key={d.label}
                        initial={{ width: 0 }}
                        animate={{ width: `${(d.count / decadeTotal) * 100}%` }}
                        transition={{
                          duration: 0.75,
                          delay: 0.1 + i * 0.06,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{
                          backgroundColor: spectrumSwatches[i % spectrumSwatches.length],
                        }}
                        className="h-full border-r border-[#0E0F12] last:border-r-0"
                        title={`${d.label}: ${d.count}`}
                      />
                    ))}
                  </div>
                )}

                {/* Editorial Decade Ledger Tiles with Color-Matched Legend Dots */}
                {decadeSlice.length > 0 && (
                  <div
                    className={`mt-3.5 grid gap-2 sm:gap-2.5 ${
                      decadeSlice.length <= 3
                        ? "grid-cols-3"
                        : decadeSlice.length === 4
                        ? "grid-cols-2 sm:grid-cols-4"
                        : "grid-cols-3 sm:grid-cols-5"
                    }`}
                  >
                    {decadeSlice.map((d, i) => {
                      const isTop = i === 0;
                      const dotColor = spectrumSwatches[i % spectrumSwatches.length];
                      return (
                        <motion.div
                          key={d.label}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: 0.14 + i * 0.05 }}
                          className={`rounded-lg border px-2.5 py-2.5 sm:px-3 sm:py-3 ${
                            isTop
                              ? "border-[#F2ECE1]/18 bg-[#F2ECE1]/[0.035]"
                              : "border-[#F2ECE1]/10 bg-[#0E0F12]/70"
                          }`}
                        >
                          <div className="font-mono-tech flex items-center justify-between text-[8.5px]">
                            <span className="flex items-center gap-1.5">
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: dotColor }}
                              />
                              <span
                                className={
                                  isTop ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/45"
                                }
                              >
                                0{i + 1}
                              </span>
                            </span>
                            <span
                              className={
                                isTop ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/60"
                              }
                            >
                              {d.percentage}%
                            </span>
                          </div>
                          <p
                            className={`font-display mt-1 text-2xl leading-tight sm:text-[1.7rem] ${
                              isTop ? "text-[#F2ECE1] italic" : "text-[#F2ECE1]/85"
                            }`}
                          >
                            {d.label}
                          </p>
                          <p className="font-mono-tech mt-0.5 text-[9.5px] text-[#F2ECE1]/55">
                            {d.count} {d.count === 1 ? en.story.units.film : en.story.units.films}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom 3 Extreme Film Cards: Prominent Poster Showcase (no star ratings) */}
              {extremes.length > 0 && (
                <div className="grid grid-cols-1 divide-y divide-[#F2ECE1]/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {extremes.map((item, idx) => (
                    <motion.div
                      key={item.key}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45, delay: 0.34 + idx * 0.08 }}
                      className="flex items-center gap-3.5 px-4 py-3 sm:flex-col sm:items-center sm:gap-2.5 sm:px-4 sm:py-4 sm:text-center"
                    >
                      <p
                        className={`font-mono-tech hidden text-[9px] font-bold tracking-[0.18em] uppercase sm:block ${item.accent}`}
                      >
                        {item.label}
                      </p>

                      <div className="w-14 shrink-0 sm:w-[108px]">
                        <PosterThumb
                          title={item.film.title}
                          year={item.film.year}
                          posterUrl={item.film.posterUrl}
                          index={idx}
                          className="rounded-md border-[#F2ECE1]/20 shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
                        />
                      </div>

                      <div className="min-w-0 flex-1 sm:w-full sm:flex-none">
                        <p
                          className={`font-mono-tech text-[8.5px] font-bold tracking-[0.16em] uppercase sm:hidden ${item.accent}`}
                        >
                          {item.label}
                        </p>
                        <p className="font-display mt-0.5 line-clamp-2 text-lg leading-tight text-[#F2ECE1] sm:mt-0 sm:text-xl">
                          {item.film.title}
                        </p>
                        {item.film.director && (
                          <p className="mt-0.5 truncate text-[10px] text-[#F2ECE1]/45">
                            {item.film.director}
                          </p>
                        )}
                        <p className="font-mono-tech mt-1.5 text-[10.5px] font-bold text-[#F2ECE1]/90 sm:mt-2 sm:border-t sm:border-[#F2ECE1]/10 sm:pt-1.5">
                          {item.metric}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      }

      /* 7. TOP GENRES — Criterion-Style Film Archive Index + #1 Genre Contact-Print Posters & Color-Matched Spectrum Bar */
      case "genres": {
        const topGenre = stats.topGenres[0];
        const restGenres = stats.topGenres.slice(1, 5);
        const top5 = stats.topGenres.slice(0, 5);
        const top5Total = Math.max(1, top5.reduce((sum, g) => sum + g.count, 0));
        const genreColors = ["#FF8000", "#00E054", "#40BCF4", "#E2B959", "#7A7F8A"];
        const topGenrePosters = (topGenre?.sampleFilms ?? []).slice(0, 4);
        const usedGenreTitles = new Set<string>(
          topGenrePosters.map((f) => f.title.toLowerCase())
        );

        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Clapperboard className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.genresEyebrow}
              title={en.story.slides.genresTitle}
            />

            <div className="w-full overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#12141a] text-left shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
              {/* Archive Index Header + Color-Coded Genre Spectrum Bar */}
              <div className="border-b border-[#F2ECE1]/12 px-5 pt-2.5 pb-3">
                <div className="font-mono-tech flex items-center justify-between text-[9px] tracking-[0.22em] text-[#F2ECE1]/50">
                  <span>PROGRAM INDEX · GENRES</span>
                  <span>TASTE SPECTRUM · {payload.year}</span>
                </div>
                <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-[#F2ECE1]/10">
                  {top5.map((g, idx) => (
                    <motion.div
                      key={`spec-${g.name}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${(g.count / top5Total) * 100}%` }}
                      transition={{ duration: 0.75, delay: 0.08 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full border-r border-[#12141a] last:border-r-0"
                      style={{ backgroundColor: genreColors[idx % genreColors.length] }}
                      title={`${g.name}: ${g.count} films`}
                    />
                  ))}
                </div>
              </div>

              {/* #1 Signature Genre Hero with Real Contact-Print Posters */}
              {topGenre && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="border-b border-[#F2ECE1]/15 bg-[#F2ECE1]/[0.03] px-5 py-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-tech text-[9px] font-bold tracking-[0.22em] text-[#FF8000]">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: genreColors[0] }}
                          />
                          01 · SIGNATURE GENRE
                        </span>
                        {topGenre.avgRating ? (
                          <span className="font-mono-tech text-[10px] font-bold text-[#FF8000]">
                            · AVG {topGenre.avgRating.toFixed(1)}★
                          </span>
                        ) : null}
                      </div>
                      <h3 className="font-display mt-1 truncate text-4xl leading-none text-[#F2ECE1] italic sm:text-5xl">
                        {topGenre.name}
                      </h3>
                      <p className="font-mono-tech mt-1.5 text-xs font-bold text-[#FF8000]">
                        {topGenre.count}{" "}
                        {topGenre.count === 1 ? en.story.units.film : en.story.units.films}{" "}
                        <span className="font-normal text-[#F2ECE1]/55">
                          ({topGenre.percentage}%)
                        </span>
                      </p>
                    </div>

                    {/* Enlarged fanned archival contact-print posters from #1 genre (Desktop) */}
                    {topGenrePosters.length > 0 && (
                      <div className="hidden shrink-0 items-center -space-x-2 pr-1 sm:flex">
                        {topGenrePosters.map((f, idx) => (
                          <motion.div
                            key={f.id}
                            initial={{ opacity: 0, y: 12, rotate: -4 + idx * 2.7 }}
                            animate={{ opacity: 1, y: 0, rotate: -4 + idx * 2.7 }}
                            transition={{ delay: 0.16 + idx * 0.07, duration: 0.42 }}
                            className="w-16 shrink-0"
                            title={f.title}
                          >
                            <PosterThumb
                              title={f.title}
                              year={f.year}
                              posterUrl={f.posterUrl}
                              index={idx}
                              className="rounded-md border-[#0E0F12] shadow-lg"
                            />
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Mobile 4-poster contact strip inside #1 Signature Genre (larger posters) */}
                  {topGenrePosters.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 sm:hidden">
                      {topGenrePosters.map((f, idx) => (
                        <motion.div
                          key={`mg-${f.id}`}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.14 + idx * 0.05, duration: 0.35 }}
                          className="w-12 shrink-0"
                          title={f.title}
                        >
                          <PosterThumb
                            title={f.title}
                            year={f.year}
                            posterUrl={f.posterUrl}
                            index={idx}
                            className="rounded-[4px] border-[#0E0F12] shadow-md"
                          />
                        </motion.div>
                      ))}
                      <div className="min-w-0 flex-1 pl-1">
                        <p className="font-mono-tech text-[8px] tracking-[0.16em] text-[#F2ECE1]/45 uppercase">
                          TOP IN {topGenre.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#F2ECE1]/70">
                          {topGenrePosters.map((f) => f.title).join(" · ")}
                        </p>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Editorial 2×2 Genre Cards for #2-#5 (restrained hairline borders, zero neon rainbow) */}
              <div className="grid grid-cols-2 gap-2.5 p-4 sm:gap-3 sm:p-5">
                {restGenres.map((g, i) => {
                  const candidates = g.sampleFilms ?? [];
                  const uniquePick =
                    candidates.find((f) => !usedGenreTitles.has(f.title.toLowerCase())) ??
                    candidates[0];
                  if (uniquePick) usedGenreTitles.add(uniquePick.title.toLowerCase());
                  const topFilm = uniquePick?.title;
                  return (
                    <motion.div
                      key={g.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: 0.12 + i * 0.06 }}
                      className="flex flex-col justify-between rounded-lg border border-[#F2ECE1]/12 bg-[#0E0F12]/70 p-3 sm:p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#F2ECE1]/55">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: genreColors[(i + 1) % genreColors.length] }}
                          />
                          0{i + 2}
                        </span>
                        <span className="font-mono-tech text-[10px] font-semibold text-[#F2ECE1]/70">
                          {g.percentage}%
                          {g.avgRating ? (
                            <span className="ml-1.5 font-bold text-[#FF8000]">
                              · {g.avgRating.toFixed(1)}★
                            </span>
                          ) : null}
                        </span>
                      </div>

                      <p className="font-display mt-1.5 truncate text-2xl leading-tight text-[#F2ECE1] sm:text-[1.7rem]">
                        {g.name}
                      </p>

                      <div className="mt-1.5 flex items-baseline justify-between gap-2 border-t border-[#F2ECE1]/10 pt-1.5">
                        <span className="font-mono-tech shrink-0 text-[10px] font-semibold text-[#F2ECE1]/75">
                          {g.count} {g.count === 1 ? en.story.units.film : en.story.units.films}
                        </span>
                        {topFilm && (
                          <span className="truncate text-[9.5px] text-[#F2ECE1]/45">
                            {topFilm}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      /* 8. COUNTRIES — Authentic Cinema Passport with 2×3 Visa Stamps (1→6 in order, then tactile #1 slam + recoil + ink ring) */
      case "countries": {
        const shownCountries = stats.topCountries.slice(0, 6);
        const mrzName = payload.profile.username
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 16);
        const stampTilts = [-1.4, 1.1, -0.9, 1.3, -1.1, 0.8];
        const topStampDelay = 0.12 + shownCountries.length * 0.08 + 0.16;
        const impactDelay = topStampDelay + 0.13;
        return (
          <div className={`${wrap} max-w-xl`}>
            <SlideHeading
              icon={<Globe className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.countriesEyebrow}
              title={en.story.slides.countriesTitle}
              color="text-[#40BCF4]"
              sub={`${stats.topCountries.length} ${TIME_MACHINE_COPY[locale].countriesSubPrefix} ${payload.year}`}
            />
            <motion.div
              animate={{
                y: [0, 3.5, -1, 0],
                rotate: [0, -0.45, 0.18, 0],
              }}
              transition={{
                delay: impactDelay,
                duration: 0.28,
                times: [0, 0.35, 0.7, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              className="w-full"
            >
              <TicketCard
                className="w-full"
                headerLeft={`PASSPORT HOLDER · @${payload.profile.username}`}
                stampText="PASSPORT"
                animateStamp
                showBarcode
              >
                <div className="relative flex flex-col overflow-hidden">
                  {/* Geographic map silhouette of the user's #1 most-watched country */}
                  <CountrySilhouetteWatermark country={stats.topCountries[0]?.name} />

                  {/* Passport summary strip (#1 label snaps in right on impact) */}
                  <div className="relative z-10 flex shrink-0 items-center justify-between border-b border-[#141414]/12 bg-[#141414]/[0.03] px-5 py-1.5 text-[9px] sm:px-6">
                    <span className="font-mono-tech font-semibold tracking-[0.16em] text-[#57524A]">
                      ISSUED: DEC {payload.year}
                    </span>
                    <motion.span
                      initial={{ opacity: 0, scale: 1.18 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: impactDelay, duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="font-mono-tech font-bold tracking-[0.16em] text-[#C83223]"
                    >
                      ★ #1: {stats.topCountries[0]?.name.toUpperCase() ?? "—"}
                    </motion.span>
                  </div>

                  {/* 2×3 Authentic Visa Stamps Grid — 1→6 appear in reading order, then #1 slams down with recoil + ink shockwave */}
                  <div className="relative z-10 grid grid-cols-2 gap-2.5 p-3.5 text-left sm:grid-cols-3 sm:gap-3 sm:p-5">
                    {shownCountries.map((c, i) => {
                      const isTop = i === 0;
                      const iso3 = getCountryIso3(c.name) ?? c.name.slice(0, 3).toUpperCase();
                      const tilt = stampTilts[i % stampTilts.length];
                      return (
                        <motion.div
                          key={c.name}
                          initial={{ opacity: 0, scale: 0.94, rotate: tilt - 1.5 }}
                          animate={{ opacity: 1, scale: 1, rotate: tilt }}
                          transition={{
                            duration: 0.28,
                            delay: 0.08 + i * 0.08,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="relative"
                        >
                          <motion.div
                            animate={
                              isTop
                                ? {
                                    scale: [1, 0.955, 1.02, 1],
                                    y: [0, 2.5, -0.5, 0],
                                  }
                                : undefined
                            }
                            transition={
                              isTop
                                ? {
                                    delay: impactDelay,
                                    duration: 0.26,
                                    times: [0, 0.35, 0.7, 1],
                                    ease: [0.22, 1, 0.36, 1],
                                  }
                                : undefined
                            }
                            className="relative flex h-full flex-col justify-between rounded-[6px] border-2 border-dashed border-[#141414]/28 bg-[#F2ECE1]/70 p-2.5 sm:p-3"
                          >
                            {/* Vermilion #1 border, ink shockwave & heavy rubber stamp slam */}
                            {isTop && (
                              <>
                                <motion.div
                                  aria-hidden="true"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: impactDelay, duration: 0.14 }}
                                  className="pointer-events-none absolute -inset-[2px] rounded-[6px] border-2 border-dashed border-[#C83223]/85 bg-[#C83223]/[0.065]"
                                />
                                {/* Ink shockwave expanding outward on impact */}
                                <motion.span
                                  aria-hidden="true"
                                  initial={{ opacity: 0, scale: 0.7 }}
                                  animate={{
                                    opacity: [0, 0.65, 0],
                                    scale: [0.75, 1.55, 1.9],
                                  }}
                                  transition={{
                                    delay: impactDelay,
                                    duration: 0.42,
                                    times: [0, 0.22, 1],
                                    ease: "easeOut",
                                  }}
                                  className="pointer-events-none absolute -top-2.5 left-1/2 z-10 h-5 w-12 -translate-x-1/2 rounded-[4px] border-2 border-[#C83223]/75"
                                />
                                <motion.span
                                  initial={{ opacity: 0, scale: 2.9, y: -24, rotate: -24 }}
                                  animate={{
                                    opacity: [0, 1, 1, 1],
                                    scale: [2.9, 0.9, 1.05, 1],
                                    y: [-24, 2, -0.5, 0],
                                    rotate: [-24, -4.5, -8, -7],
                                  }}
                                  transition={{
                                    delay: topStampDelay,
                                    duration: 0.32,
                                    times: [0, 0.42, 0.74, 1],
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className="font-mono-tech pointer-events-none absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 rounded-[3px] border-[1.5px] border-[#C83223] bg-[#F2ECE1] px-1.5 py-0.5 text-[7.5px] font-extrabold tracking-[0.14em] text-[#C83223] shadow-xs"
                                >
                                  ★ #1
                                </motion.span>
                              </>
                            )}
                            <div className="flex items-center justify-between gap-1.5">
                              <CountryFlag
                                country={c.name}
                                className="!h-[14px] !w-[21px] shrink-0 rounded-[2px] shadow-xs"
                              />
                              <span className="font-mono-tech text-[9px] font-bold tracking-[0.16em] text-[#57524A]">
                                0{i + 1} · {iso3}
                              </span>
                            </div>

                            <p className="font-display mt-2 truncate text-xl leading-none text-[#141414] sm:text-[1.35rem]">
                              {c.name}
                            </p>

                            <div
                              className={`mt-2 flex items-baseline justify-between border-t border-dashed pt-1.5 ${
                                isTop ? "border-[#C83223]/30" : "border-[#141414]/15"
                              }`}
                            >
                              {isTop ? (
                                <motion.span
                                  initial={{ color: "#141414" }}
                                  animate={{ color: "#C83223" }}
                                  transition={{ delay: impactDelay, duration: 0.14 }}
                                  className="font-mono-tech text-xs font-extrabold"
                                >
                                  {c.count}{" "}
                                  <span className="text-[9px] font-semibold opacity-75">
                                    {c.count === 1 ? en.story.units.film : en.story.units.films}
                                  </span>
                                </motion.span>
                              ) : (
                                <span className="font-mono-tech text-xs font-extrabold text-[#141414]">
                                  {c.count}{" "}
                                  <span className="text-[9px] font-semibold opacity-75">
                                    {c.count === 1 ? en.story.units.film : en.story.units.films}
                                  </span>
                                </span>
                              )}
                              <span className="font-mono-tech text-[9.5px] font-semibold text-[#57524A]">
                                {c.percentage}%
                              </span>
                            </div>
                          </motion.div>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Classic Passport Machine-Readable Zone (MRZ) */}
                  <div className="font-mono-tech relative z-10 shrink-0 border-t border-[#141414]/12 bg-[#141414]/[0.045] px-5 py-1.5 text-[8px] leading-tight tracking-[0.2em] text-[#57524A]/80 select-none sm:px-6">
                    <p className="truncate">
                      P&lt;REEL{payload.year}&lt;&lt;{mrzName}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                    </p>
                    <p className="truncate">
                      35MM00{payload.year}&lt;CINEMA&lt;PASSPORT&lt;{stats.topCountries.length}STAMPS&lt;&lt;&lt;&lt;&lt;
                    </p>
                  </div>
                </div>
              </TicketCard>
            </motion.div>
          </div>
        );
      }

      /* 8. DIRECTORS — Director's 35mm Viewfinder & Studio Call Sheet with Real Filmography Strip */
      case "directors": {
        const leadDir = stats.topDirectors[0];
        const restDirs = stats.topDirectors.slice(1, 5);
        const leadDirFilms = (leadDir?.sampleFilms ?? []).slice(0, 4);

        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Video className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.directorsEyebrow}
              title={en.story.slides.directorsTitle}
              color="text-[#00E054]"
            />

            <div className="w-full overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#12141a] text-left shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
              {/* Clapper slate header */}
              <div className="font-mono-tech grid grid-cols-3 border-b border-[#F2ECE1]/12 px-5 py-2.5 text-[9px] tracking-[0.2em] text-[#F2ECE1]/48">
                <span>CALL SHEET</span>
                <span className="text-center text-[#00E054]/85">DIRECTED BY</span>
                <span className="text-right">PROD. {payload.year}</span>
              </div>

              {/* #1 Lead Director Spotlight — Clean Editorial Portrait + Filmography Strip */}
              {leadDir && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="border-b border-[#F2ECE1]/15 bg-[#F2ECE1]/[0.03] px-5 py-4"
                >
                  <div className="flex items-center gap-4">
                    {/* Clean Archival Portrait (no corner brackets) */}
                    {leadDir.photoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={proxyImg(leadDir.photoUrl) ?? leadDir.photoUrl}
                        alt={leadDir.name}
                        draggable={false}
                        className="h-[82px] w-[66px] shrink-0 rounded-[4px] border border-[#F2ECE1]/20 object-cover sm:h-[98px] sm:w-[78px]"
                      />
                    ) : (
                      <div className="font-display flex h-[82px] w-[66px] shrink-0 items-center justify-center rounded-[4px] border border-[#F2ECE1]/20 bg-[#0E0F12] text-3xl text-[#F2ECE1] sm:h-[98px] sm:w-[78px]">
                        {leadDir.name.charAt(0)}
                      </div>
                    )}

                    {/* Director details + Filmography mini-posters */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tech text-[9px] font-bold tracking-[0.2em] text-[#00E054]">
                          01 · LEAD AUTEUR
                        </span>
                        <div className="flex items-center gap-2">
                          {leadDir.avgRating ? (
                            <span className="font-mono-tech text-[10px] font-bold text-[#FF8000]">
                              AVG {leadDir.avgRating.toFixed(1)}★
                            </span>
                          ) : null}
                          <span className="font-mono-tech text-xs font-bold text-[#F2ECE1]">
                            {leadDir.count}{" "}
                            {leadDir.count === 1 ? en.story.units.film : en.story.units.films}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-display mt-0.5 truncate text-3xl leading-tight text-[#F2ECE1] italic sm:text-4xl">
                        {leadDir.name}
                      </h3>

                      {/* Real 2026 Filmography Strip */}
                      {leadDirFilms.length > 0 && (
                        <div className="mt-2.5 flex items-center gap-2">
                          <div className="flex shrink-0 items-center gap-1.5">
                            {leadDirFilms.map((f, idx) => (
                              <motion.div
                                key={f.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.18 + idx * 0.06, duration: 0.35 }}
                                className="w-8 shrink-0 sm:w-9"
                                title={f.title}
                              >
                                <PosterThumb
                                  title={f.title}
                                  year={f.year}
                                  posterUrl={f.posterUrl}
                                  index={idx}
                                  className="rounded-[3px] border-[#F2ECE1]/20 shadow-md"
                                />
                              </motion.div>
                            ))}
                          </div>
                          <div className="hidden min-w-0 flex-1 pl-1 sm:block">
                            <p className="font-mono-tech text-[8px] tracking-[0.16em] text-[#F2ECE1]/42 uppercase">
                              WATCHED THIS YEAR
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#F2ECE1]/70">
                              {leadDirFilms.map((f) => f.title).join(" · ")}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Portrait Festival Lineup Cards #2-#5 (zero horizontal bar clutter) */}
              <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-4 sm:gap-3 sm:p-5">
                {restDirs.map((d, i) => {
                  const topFilm = d.sampleFilms?.[0]?.title;
                  return (
                    <motion.div
                      key={d.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: 0.12 + i * 0.06 }}
                      className="flex flex-col items-center rounded-lg border border-[#F2ECE1]/12 bg-[#0E0F12]/70 p-2.5 text-center sm:p-3"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-mono-tech text-[9px] font-bold text-[#F2ECE1]/42">
                          0{i + 2}
                        </span>
                        <span className="font-mono-tech text-[9.5px] font-semibold text-[#F2ECE1]/80">
                          {d.count} {d.count === 1 ? en.story.units.film : en.story.units.films}
                        </span>
                      </div>

                      <div className="mt-2">
                        {d.photoUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={proxyImg(d.photoUrl) ?? d.photoUrl}
                            alt={d.name}
                            draggable={false}
                            className="h-14 w-12 rounded-[4px] border border-[#F2ECE1]/20 object-cover sm:h-16 sm:w-14"
                          />
                        ) : (
                          <div className="font-display flex h-14 w-12 items-center justify-center rounded-[4px] border border-[#F2ECE1]/20 bg-[#14161d] text-xl text-[#F2ECE1] sm:h-16 sm:w-14">
                            {d.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      <p className="mt-2 w-full truncate text-xs font-bold text-[#F2ECE1]">
                        {d.name}
                      </p>
                      {topFilm && (
                        <p className="mt-0.5 w-full truncate text-[9.5px] text-[#F2ECE1]/48">
                          {topFilm}
                        </p>
                      )}
                      {d.avgRating ? (
                        <p className="font-mono-tech mt-1 text-[9px] font-semibold text-[#FF8000]/85">
                          AVG {d.avgRating.toFixed(1)}★
                        </p>
                      ) : null}
                    </motion.div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      /* 9. CAST — Single-Page Dual Playbill (Stacked cleanly on mobile, Side-by-side on desktop) */
      case "cast":
        return (
          <div className="flex h-full w-full max-w-3xl flex-col items-center justify-center gap-2.5 sm:gap-4">
            <SlideHeading
              icon={<Users className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.castEyebrow}
              title={en.story.slides.castTitle}
            />
            <div className="grid min-h-0 w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-5">
              <CastBillingColumn
                label={en.story.slides.actorsLabel}
                people={stats.topActors}
                accent="#40BCF4"
                unitFilm={en.story.units.film}
                unitFilms={en.story.units.films}
              />
              <CastBillingColumn
                label={en.story.slides.actressesLabel}
                people={stats.topActresses}
                accent="#FF8000"
                unitFilm={en.story.units.film}
                unitFilms={en.story.units.films}
              />
            </div>
          </div>
        );

      /* 10. COMFORT REWATCHES — Vintage Video-Store Return Slip: Top 3 Poster Shelf + #4-5 Text Ledger */
      case "rewatches": {
        const rwCopy = REWATCH_COPY[locale];
        const topThree = stats.mostRewatched.slice(0, 3);
        const moreRewatches = stats.mostRewatched.slice(3, 5);
        return (
          <div className={`${wrap} max-w-xl`}>
            <SlideHeading
              icon={<Repeat className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.rewatchesEyebrow}
              title={en.story.slides.rewatchesTitle}
              color="text-[#40BCF4]"
              sub={`${stats.mostRewatched.length} ${
                stats.mostRewatched.length === 1 ? rwCopy.comfortFilm : rwCopy.comfortFilms
              }${stats.rewatches > 0 ? ` · ${stats.rewatches} ${rwCopy.rewatchLogs}` : ""}`}
            />

            <TicketCard
              className="w-full"
              headerLeft="VIDEO RENTAL · RETURN SLIP"
              stampText="REWATCHED"
              animateStamp
              showBarcode
            >
              {/* Top 3 Poster Showcase Shelf — cleanly separated columns with centered rank + count */}
              <div className="px-2 pt-3.5 pb-3.5 sm:px-3 sm:pt-4 sm:pb-4">
                <div
                  className={`grid divide-x divide-[#141414]/12 ${
                    topThree.length === 1
                      ? "mx-auto max-w-[200px] grid-cols-1 divide-x-0"
                      : topThree.length === 2
                      ? "mx-auto max-w-sm grid-cols-2"
                      : "grid-cols-3"
                  }`}
                >
                  {topThree.map((item, i) => (
                    <motion.div
                      key={item.film.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.36, delay: 0.08 + i * 0.08 }}
                      className="flex flex-col items-center px-2 text-center sm:px-3"
                    >
                      {/* Unified centered rank + rewatch count badge directly over its poster */}
                      <div className="mb-2 flex items-center justify-center gap-1.5">
                        <span
                          className={`font-mono-tech text-[9.5px] font-extrabold tracking-[0.12em] ${
                            i === 0 ? "text-[#C83223]" : "text-[#57524A]"
                          }`}
                        >
                          #{i + 1}
                        </span>
                        <span className="text-[9px] text-[#141414]/25">·</span>
                        <span
                          className={`font-mono-tech text-[9px] font-bold tracking-[0.06em] ${
                            item.watchCount >= 2 ? "text-[#C83223]" : "text-[#57524A]"
                          }`}
                        >
                          {item.watchCount >= 2
                            ? rwCopy.timesLabel(item.watchCount)
                            : rwCopy.returnedLabel}
                        </span>
                      </div>

                      <div className="w-[74px] sm:w-[106px]">
                        <PosterThumb
                          title={item.film.title}
                          year={item.film.year}
                          posterUrl={item.film.posterUrl}
                          index={i}
                          className="rounded-[5px] border-[#141414]/22 shadow-[0_10px_22px_rgba(20,20,20,0.22)]"
                        />
                      </div>

                      <p className="font-display mt-2 line-clamp-2 text-[15px] leading-tight text-[#141414] sm:text-lg">
                        {item.film.title}
                      </p>
                      <p className="font-mono-tech mt-0.5 text-[9px] text-[#57524A] sm:text-[9.5px]">
                        {item.film.year ?? "—"}
                        {item.film.rating ? (
                          <span className="ml-1 font-bold text-[#d46900]">
                            · {formatStars(item.film.rating)}
                          </span>
                        ) : null}
                        {item.film.liked ? (
                          <span className="ml-1 font-bold text-[#C83223]">♥</span>
                        ) : null}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* #04–#05 Compact Text-Only Return Slip Rows */}
              {moreRewatches.length > 0 && (
                <div className="border-t border-dashed border-[#141414]/20 bg-[#141414]/[0.025] px-4 py-1.5 text-left sm:px-5">
                  <div className="divide-y divide-[#141414]/10">
                    {moreRewatches.map((item, i) => (
                      <motion.div
                        key={item.film.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.34 + i * 0.06 }}
                        className="flex items-center justify-between gap-2.5 py-2"
                      >
                        <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
                          <span className="font-mono-tech shrink-0 text-[9.5px] font-bold tracking-[0.12em] text-[#57524A]/75">
                            #{i + 4}
                          </span>
                          <div className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-2">
                            <p className="font-display truncate text-lg leading-tight text-[#141414] sm:text-xl">
                              {item.film.title}
                            </p>
                            <span className="font-mono-tech block shrink-0 text-[9px] text-[#57524A] sm:inline sm:text-[9.5px]">
                              {item.film.year ?? "—"}
                              {item.film.rating ? (
                                <span className="ml-1.5 font-bold text-[#d46900]">
                                  {formatStars(item.film.rating)}
                                </span>
                              ) : null}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`font-mono-tech shrink-0 rounded border px-2 py-0.5 text-[8.5px] font-bold tracking-[0.08em] ${
                            item.watchCount >= 2
                              ? "border-[#C83223]/65 bg-[#C83223]/[0.07] text-[#C83223]"
                              : "border-[#141414]/25 text-[#57524A]"
                          }`}
                        >
                          {item.watchCount >= 2
                            ? rwCopy.timesLabel(item.watchCount)
                            : rwCopy.returnedLabel}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </TicketCard>
          </div>
        );
      }

      /* 11. RATINGS — Critic's Ballot Scorecard + Localized Critic Personality */
      case "ratings": {
        const ratingsMeta = RATINGS_META_COPY[locale];
        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Star className="h-3.5 w-3.5 fill-current" />}
              eyebrow={en.story.slides.ratingsEyebrow}
              title={en.story.slides.ratingsTitle}
              color="text-[#00E054]"
            />

            <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl border border-[#F2ECE1]/14 bg-[#12141a] text-left">
              {/* Ballot Header: Localized Critic Persona + Tagline + Avg & Mode */}
              <div className="grid shrink-0 grid-cols-12 items-center border-b border-[#F2ECE1]/12 bg-[#F2ECE1]/[0.03] px-4 py-3 sm:px-5">
                <div className="col-span-6 pr-3">
                  <p className="font-mono-tech text-[8px] font-bold tracking-[0.18em] text-[#00E054] uppercase">
                    {ratingsMeta.verdictLabel}
                  </p>
                  <p
                    className={`font-display mt-0.5 truncate leading-snug text-[#F2ECE1] ${
                      isWideScript
                        ? "text-xl font-semibold sm:text-2xl"
                        : "text-2xl italic sm:text-3xl"
                    }`}
                  >
                    {localizedPersona.title}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[#F2ECE1]/60 sm:text-[11px]">
                    {localizedPersona.subtitle}
                  </p>
                </div>
                <div className="col-span-3 border-l border-[#F2ECE1]/12 pl-2.5 text-center sm:pl-3">
                  <p className="font-display text-2xl leading-none text-[#FF8000] sm:text-3xl">
                    {stats.avgRating !== null ? stats.avgRating.toFixed(2) : "—"}
                  </p>
                  <p className="font-mono-tech mt-1 text-[8px] tracking-[0.14em] text-[#F2ECE1]/45 uppercase">
                    {en.story.slides.avgLabel}
                  </p>
                </div>
                <div className="col-span-3 border-l border-[#F2ECE1]/12 pl-2.5 text-center sm:pl-3">
                  <p className="font-display text-2xl leading-none text-[#00E054] sm:text-3xl">
                    {stats.modeRating ? stats.modeRating.label : "—"}
                  </p>
                  <p className="font-mono-tech mt-1 text-[8px] tracking-[0.14em] text-[#F2ECE1]/45 uppercase">
                    {ratingsMeta.modeLabel}
                  </p>
                </div>
              </div>

              {/* Clean ruled star ballot bars */}
              <div className="min-h-0 px-4 py-3 sm:px-5">
                <div className="space-y-1.5">
                  {ratedOnlyBuckets.map((b, i) => {
                    const widthPct = (b.count / maxRatingCount) * 100;
                    const isPeak = stats.modeRating?.key === b.key && b.count > 0;
                    return (
                      <div key={b.key} className="flex items-center gap-3">
                        <span
                          className={`font-mono-tech w-10 text-[11px] font-bold ${
                            isPeak ? "text-[#FF8000]" : "text-[#F2ECE1]/75"
                          }`}
                        >
                          {b.label}
                        </span>
                        <div className="relative h-3 flex-1 overflow-hidden rounded-[2px] bg-[#F2ECE1]/8 sm:h-3.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${b.count > 0 ? Math.max(1.5, widthPct) : 0}%` }}
                            transition={{ duration: 0.78, delay: 0.12 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                            className={`h-full rounded-[2px] ${
                              isPeak ? "bg-[#FF8000]" : "bg-[#00E054]/80"
                            }`}
                          />
                        </div>
                        <span
                          className={`font-mono-tech w-16 text-right text-[10px] ${
                            isPeak ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/65"
                          }`}
                        >
                          {b.count} ({b.percentage}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      }

      /* 12. FIVE-STAR CONTACT SHEET — Running 35mm Lightbox + Spring Sliding Tier Tabs */
      case "five-star":
        return (
          <div className="flex h-full w-full max-w-3xl flex-col items-center justify-center gap-2 sm:gap-3">
            <SlideHeading
              eyebrow={`CONTACT SHEET · ${tierKey}${contactPage.total > 1 ? ` · SHEET ${contactPage.page + 1}/${contactPage.total}` : ""}`}
              title={
                tierKey === "5.0"
                  ? en.story.slides.fiveStarTitle
                  : tierKey === "4.5"
                  ? en.story.slides.fourHalfTitle
                  : en.story.slides.fourStarTitle
              }
            />
            <div data-no-nav className="relative inline-flex shrink-0 rounded-full border border-[#F2ECE1]/15 bg-[#16181d] p-1">
              {(["5.0", "4.5", "4.0"] as const).map((k) => {
                const count = stats.ratingBuckets.find((b) => b.key === k)?.count ?? 0;
                const active = tierKey === k;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setTierKey(k);
                      setContactPage((prev) => ({ ...prev, page: 0, dir: 1 }));
                      bumpGalleryTimer();
                    }}
                    className={`font-mono-tech relative z-10 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      active ? "text-[#0E0F12]" : "text-[#F2ECE1]/65 hover:text-[#F2ECE1]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="story-tier-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-full bg-[#FF8000]"
                      />
                    )}
                    {k.replace(".0", "")}★ · {count}
                  </button>
                );
              })}
            </div>
            <div className="flex min-h-0 max-h-[500px] w-full flex-1 flex-col overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#101116] py-3 shadow-[inset_0_0_60px_rgba(255,128,0,0.06)] sm:py-4">
              <div
                className="sprocket-run mx-3 mb-2 h-2.5 shrink-0 text-[#F2ECE1]/30 sm:mx-5"
                style={{ animationPlayState: paused ? "paused" : "running" }}
              />
              {tierFilms.length === 0 ? (
                <div className="flex flex-1 items-center justify-center">
                  <p className="py-8 text-center text-sm text-[#F2ECE1]/50">No films at this rating yet.</p>
                </div>
              ) : (
                <PaginatedPosterGrid
                  films={tierFilms}
                  variant="contact-sheet"
                  keyPrefix={`${tierKey}-`}
                  page={contactPage.page}
                  pageDir={contactPage.dir}
                  onSwipeStart={bumpGalleryTimer}
                  onSwipePage={(nextPage, dir) => {
                    setContactPage((prev) => ({ ...prev, page: nextPage, dir }));
                    bumpGalleryTimer();
                  }}
                  onTotalPagesChange={handleContactTotal}
                />
              )}
              <InlineStubPager
                theme="dark"
                page={contactPage.page}
                totalPages={contactPage.total}
                totalFilms={tierFilms.length}
                onSelect={(nextPage, dir) => {
                  setContactPage((prev) => ({ ...prev, page: nextPage, dir }));
                  bumpGalleryTimer();
                }}
              />
              <div
                className="sprocket-run mx-3 mt-2 h-2.5 shrink-0 text-[#F2ECE1]/30 sm:mx-5"
                style={{ animationPlayState: paused ? "paused" : "running", animationDirection: "reverse" }}
              />
            </div>
          </div>
        );

      /* 13. REVIEWS — Prominent Reviews Counter Banner + Widescreen 2.39:1 Cinemascope Screen */
      case "reviews": {
        const review = stats.featuredReview;
        if (!review) return null;
        const reviewPct =
          stats.totalFilms > 0
            ? Math.round((stats.reviewCount / stats.totalFilms) * 100)
            : 0;
        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Quote className="h-3.5 w-3.5" />}
              eyebrow={en.story.slides.reviewsEyebrow}
              title={en.story.slides.reviewsTitle}
            />

            {/* Script Supervisor Reviews Counter Strip — bold enlarged "Reviews written" */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full shrink-0 items-center justify-between gap-4 border-y border-[#F2ECE1]/15 py-3 text-left"
            >
              <div className="flex items-baseline gap-3.5">
                <span className="font-display inline-grid text-6xl leading-none text-[#FFD859] tabular-nums sm:text-7xl">
                  <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                    {stats.reviewCount}
                  </span>
                  <span className="col-start-1 row-start-1">
                    <AnimatedCounter value={stats.reviewCount} />
                  </span>
                </span>
                <div>
                  <p className="font-display text-3xl leading-none text-[#F2ECE1] sm:text-4xl">
                    {stats.reviewCount === 1
                      ? en.story.units.reviewWritten
                      : en.story.units.reviewsWritten}
                  </p>
                  <p className="font-mono-tech mt-1 text-[9px] tracking-[0.16em] text-[#F2ECE1]/50 uppercase sm:text-[10px]">
                    SCRIPT NOTES · {stats.totalFilms} LOGS
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-3xl leading-none text-[#FFD859] tabular-nums sm:text-4xl">
                  {reviewPct}%
                </p>
                <p className="font-mono-tech mt-1 text-[8px] tracking-[0.16em] text-[#F2ECE1]/45 uppercase">
                  {en.story.units.ofDiary}
                </p>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-[#F2ECE1]/18 bg-[#050507] shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
            >
              {/* Film Feature Header with real Poster + Spotlight Selection Reason */}
              <div className="flex shrink-0 items-center gap-3 border-b border-[#F2ECE1]/12 bg-black/95 px-4 py-3 text-left sm:gap-4 sm:px-5 sm:py-3.5">
                <div className="w-10 shrink-0 sm:w-12">
                  <PosterThumb
                    title={review.title}
                    year={review.year}
                    posterUrl={review.posterUrl}
                    index={0}
                    className="rounded-md border-[#F2ECE1]/25 shadow-md"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display truncate text-xl leading-tight text-[#F2ECE1] sm:text-2xl">
                      {review.title}
                      {review.year ? (
                        <span className="font-mono-tech ml-1.5 text-[10px] font-normal text-[#F2ECE1]/50 sm:text-xs">
                          ({review.year})
                        </span>
                      ) : null}
                    </p>
                    <span className="font-mono-tech shrink-0 text-xs font-bold text-[#00E054]">
                      {formatStars(review.rating)}
                    </span>
                  </div>
                  {stats.featuredReviewReason && (
                    <p className="mt-1 flex items-start gap-1.5 text-[10.5px] leading-snug text-[#FFD859]/90 sm:text-xs">
                      <span className="font-mono-tech shrink-0 rounded bg-[#FFD859]/15 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.14em] text-[#FFD859] uppercase">
                        {en.story.whyThisPick}
                      </span>
                      <span className="line-clamp-2 text-[#F2ECE1]/75">
                        {formatReviewSpotlightReason(
                          locale,
                          review,
                          stats.reviewCount,
                          stats.featuredReviewReason.toLowerCase().includes("longest"),
                          String(payload.year)
                        )}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Projector-lit film frame with subtle scratches */}
              <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center bg-gradient-to-b from-[#1e1b16] via-[#131317] to-[#0a0a0c] px-5 py-5 text-center sm:px-10 sm:py-7">
                <div className="film-scratch pointer-events-none absolute inset-y-0 left-[22%] w-px bg-white/15" />
                <div className="film-scratch film-scratch-2 pointer-events-none absolute inset-y-0 left-[78%] w-px bg-white/10" />
                <div className="scroll-area scroll-dark relative z-10 min-h-0">
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.24, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    className="font-review text-sm leading-relaxed font-semibold text-[#FFD859] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-lg"
                  >
                    “{cleanReviewText(review.review)}”
                  </motion.p>
                </div>
              </div>

              {/* Bottom cinema letterbox bar */}
              <div className="flex shrink-0 items-center justify-between border-t border-[#F2ECE1]/10 bg-black px-4 py-2 sm:px-5">
                <span className="font-mono-tech text-[9px] tracking-[0.22em] text-[#F2ECE1]/45">
                  FEATURED REVIEW · SUBTITLE TRACK
                </span>
                <span className="font-mono-tech text-[9px] tracking-[0.2em] text-[#F2ECE1]/55">
                  {formatDateShort(review.watchedDate).toUpperCase()}
                </span>
              </div>
            </motion.div>
          </div>
        );
      }

      /* 14. CURRENT TOP 4 — Red-Carpet 3D Poster Fan on Cream Ticket Stub */
      case "top4": {
        const useFavorites = payload.profile.favorites.length > 0;
        const items = useFavorites
          ? payload.profile.favorites.slice(0, 4).map((f, i) => ({
              key: `${f.title}-${i}`,
              title: f.title,
              year: f.year ?? null,
              posterUrl: f.posterUrl ?? null,
              meta: f.year ? String(f.year) : "FAVORITE",
            }))
          : stats.top4OfYear.map((f) => ({
              key: f.id,
              title: f.title,
              year: f.year,
              posterUrl: f.posterUrl ?? null,
              meta: formatStars(f.rating),
            }));
        return (
          <div className="flex h-full w-full max-w-[336px] flex-col items-center justify-center gap-2.5 sm:max-w-2xl sm:gap-4">
            <SlideHeading
              eyebrow={useFavorites ? en.story.slides.top4Eyebrow : en.story.slides.top4FallbackEyebrow}
              title={useFavorites ? en.story.slides.top4Title : en.story.slides.top4FallbackTitle}
              color="text-[#40BCF4]"
            />
            <div className="w-full">
              <TicketCard
                headerLeft={useFavorites ? "LETTERBOXD PROFILE" : `${payload.year} STANDOUTS`}
                stampText="CORE FOUR"
                animateStamp
                shimmer
                showBarcode
                className="w-full"
              >
                <div className="grid grid-cols-2 gap-x-3.5 gap-y-3 px-4 py-3.5 sm:grid-cols-4 sm:gap-4 sm:p-6">
                  {items.map((item, i) => (
                    <motion.div
                      key={item.key}
                      initial={{ opacity: 0, y: 18, rotateY: -16, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
                      transition={{
                        delay: 0.08 + i * 0.09,
                        type: "spring",
                        stiffness: 210,
                        damping: 20,
                      }}
                      style={{ transformPerspective: 800 }}
                      className="export-flat-3d mx-auto w-full max-w-[106px] text-left min-[390px]:max-w-[124px] sm:max-w-none"
                    >
                      <PosterThumb
                        title={item.title}
                        year={item.year}
                        posterUrl={item.posterUrl}
                        index={i}
                        className="border-[#141414]/25 shadow-md"
                      />
                      <p className="mt-1.5 truncate text-[11.5px] font-bold leading-tight text-[#141414] sm:text-xs">
                        <span className="font-mono-tech mr-1 text-[9.5px] font-bold text-[#D93829]">
                          0{i + 1}
                        </span>
                        {item.title}
                      </p>
                      <p className="font-mono-tech mt-0.5 text-[9.5px] font-semibold leading-tight text-[#57524A] sm:text-[10px]">
                        {item.meta}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </TicketCard>
            </div>
          </div>
        );
      }

      /* 15. FINAL CUT — Grand Finale Souvenir Program Ticket with Full 2026 Highlights & Top 4 */
      case "final": {
        const finalTop4 =
          payload.profile.favorites.length > 0
            ? payload.profile.favorites.slice(0, 4).map((f, i) => ({
                key: `final-fav-${i}-${f.title}`,
                title: f.title,
                year: f.year ?? null,
                posterUrl: f.posterUrl ?? null,
              }))
            : stats.top4OfYear.slice(0, 4).map((f) => ({
                key: `final-top-${f.id}`,
                title: f.title,
                year: f.year,
                posterUrl: f.posterUrl ?? null,
              }));

        const peakLabel =
          stats.peakMonths.length > 1
            ? stats.peakMonths.map((m) => m.shortLabel).join(" & ")
            : stats.peakMonth
            ? stats.peakMonth.fullLabel
            : "—";
        const peakCount = stats.peakMonth?.count ?? 0;

        const topCastNames = [stats.topActors[0]?.name, stats.topActresses[0]?.name].filter(
          Boolean
        ) as string[];

        const theatricalCount =
          stats.theaterFilms.length > 0
            ? stats.theaterFilms.length
            : stats.currentYearReleases.length;
        const theatricalLabel =
          stats.theaterFilms.length > 0 ? "IN THEATERS" : `${payload.year} RELEASES`;

        return (
          <div className="flex h-full w-full max-w-2xl flex-col items-center justify-center gap-3 sm:gap-4">
            <SlideHeading
              eyebrow={en.story.slides.finalEyebrow}
              title={en.story.slides.finalTitle}
            />
            <motion.div
              initial={{ scale: 0.94, y: 14, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="ticket-float-3d w-full"
            >
              <TicketCard
                headerLeft={`@${payload.profile.username} · OFFICIAL ${payload.year} PROGRAM`}
                stampText={`RECAP ${payload.year}`}
                animateStamp
                shimmer
                showBarcode
              >
                <div className="flex flex-col gap-3.5 p-4 text-left sm:flex-row sm:items-stretch sm:gap-5 sm:p-6">
                  {/* Left Column: Hero Count, Persona, Box-Office KPIs & Full Signature Ledger */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                    {/* Hero count + Critic Persona */}
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="font-display text-5xl leading-[0.88] text-[#141414] sm:text-[3.75rem]">
                          {stats.totalFilms}{" "}
                          <span className={`text-[#D93829] ${isWideScript ? "text-3xl font-semibold sm:text-4xl" : "italic"}`}>
                            {en.story.units.films}
                          </span>
                        </p>
                        <p className="font-mono-tech mt-1.5 text-[9px] font-semibold tracking-[0.14em] text-[#57524A] uppercase sm:text-[10px]">
                          {localizedPersona.title} · ~{stats.avgPerWeek} {en.story.units.perWeek}
                        </p>
                      </div>
                      {stats.totalDays > 0 && (
                        <div className="hidden shrink-0 rounded-md border border-[#141414]/15 bg-[#141414]/[0.04] px-2.5 py-1 text-right sm:block">
                          <p className="font-display text-xl leading-none text-[#141414]">
                            {stats.totalDays}d
                          </p>
                          <p className="font-mono-tech text-[7.5px] tracking-[0.14em] text-[#57524A]">
                            ON SCREEN
                          </p>
                        </div>
                      )}
                    </div>

                    {/* 4-Column Ruled Box-Office Strip */}
                    <div className="grid grid-cols-4 divide-x divide-[#141414]/14 border-y border-[#141414]/15 py-2.5">
                      {[
                        {
                          l: "AVG RATING",
                          v: stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—",
                          accent: "text-[#141414]",
                        },
                        {
                          l: "5★ LOGS",
                          v: `${stats.fiveStarFilms.length}`,
                          accent: "text-[#d46900]",
                        },
                        {
                          l: "REVIEWS",
                          v: `${stats.reviewCount}`,
                          accent: "text-[#D93829]",
                        },
                        {
                          l: "HOURS",
                          v: stats.totalHours > 0 ? `${stats.totalHours}h` : `${stats.rewatches}`,
                          accent: "text-[#008c34]",
                        },
                      ].map((kpi, idx) => (
                        <div key={kpi.l} className={idx === 0 ? "pr-2" : "px-2"}>
                          <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.14em] text-[#57524A] sm:text-[8px]">
                            {kpi.l}
                          </p>
                          <p
                            className={`font-display mt-0.5 text-xl leading-none sm:text-2xl ${kpi.accent}`}
                          >
                            {kpi.v}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* 2×3 Signature Highlights Ledger */}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          TOP GENRE
                        </p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#141414]">
                          {stats.topGenres[0] ? (
                            <>
                              {stats.topGenres[0].name}
                              <span className="font-mono-tech ml-1 text-[9px] font-normal text-[#57524A]">
                                ({stats.topGenres[0].count})
                              </span>
                            </>
                          ) : (
                            "—"
                          )}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          TOP COUNTRY
                        </p>
                        <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                          {stats.topCountries[0] ? (
                            <>
                              <CountryFlag
                                country={stats.topCountries[0].name}
                                className="!h-[12px] !w-[18px] shrink-0 rounded-[1.5px] shadow-xs"
                              />
                              <span className="truncate text-xs font-bold text-[#141414]">
                                {stats.topCountries[0].name}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-bold text-[#141414]">—</span>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          TOP DIRECTOR
                        </p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#141414]">
                          {stats.topDirectors[0] ? (
                            <>
                              {stats.topDirectors[0].name}
                              <span className="font-mono-tech ml-1 text-[9px] font-normal text-[#57524A]">
                                ({stats.topDirectors[0].count})
                              </span>
                            </>
                          ) : (
                            "—"
                          )}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          PEAK MONTH
                        </p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#141414]">
                          {peakLabel}
                          {peakCount > 0 && (
                            <span className="font-mono-tech ml-1 text-[9px] font-normal text-[#57524A]">
                              ({peakCount})
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          TOP CAST
                        </p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#141414]">
                          {topCastNames.length > 0 ? topCastNames.join(" · ") : "—"}
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.15em] text-[#57524A] sm:text-[8px]">
                          {theatricalLabel}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-bold text-[#141414]">
                          {theatricalCount > 0 ? `${theatricalCount} films` : "—"}
                          {stats.rewatches > 0 && (
                            <span className="font-mono-tech ml-1 text-[9px] font-normal text-[#57524A]">
                              · {stats.rewatches} replay
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Column (Bottom Strip on Mobile): Current Top 4 Posters */}
                  {finalTop4.length > 0 && (
                    <div className="flex flex-col justify-between border-t border-[#141414]/14 pt-3 sm:w-[208px] sm:shrink-0 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] text-[#57524A]">
                          {payload.profile.favorites.length > 0
                            ? "CURRENT TOP 4"
                            : `TOP 4 OF ${payload.year}`}
                        </p>
                        <span className="font-mono-tech text-[8px] tracking-[0.14em] text-[#57524A]/80">
                          SEAT {String(stats.totalFilms).padStart(3, "0")}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-2 sm:gap-2">
                        {finalTop4.map((item, i) => (
                          <motion.div
                            key={item.key}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.18 + i * 0.08, duration: 0.4 }}
                          >
                            <PosterThumb
                              title={item.title}
                              year={item.year}
                              posterUrl={item.posterUrl}
                              index={i}
                              className="rounded-md border-[#141414]/20 shadow-sm"
                            />
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </TicketCard>
            </motion.div>

            <div
              data-no-nav
              data-export-ignore="true"
              className="grid w-full shrink-0 grid-cols-2 gap-2.5 sm:gap-3"
            >
              {/* Left half (same size as original Export Share Card): Save this final slide */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleSaveCurrentSlide}
                disabled={saveState === "saving"}
                className={`flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-xs font-bold transition-colors disabled:opacity-70 sm:px-4 sm:text-sm ${
                  saveState === "saved"
                    ? "bg-[#00E054] text-[#0E0F12]"
                    : "bg-[#FF8000] text-[#0E0F12] hover:bg-[#ff9933]"
                }`}
              >
                {saveState === "saving" ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    <span className="truncate">{en.story.saving}</span>
                  </>
                ) : saveState === "saved" ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" />
                    <span className="truncate">{en.story.saved}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 shrink-0" />
                    <span className="truncate">{en.story.save}</span>
                  </>
                )}
              </motion.button>

              {/* Right half: Export Share Card + Full Dashboard packed neatly side-by-side */}
              <div className="grid grid-cols-2 gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenExport}
                  title={en.story.slides.downloadCard}
                  className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#F2ECE1]/20 bg-[#16181d] px-2 py-3 text-[11px] font-bold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] sm:px-3 sm:text-xs"
                >
                  <Ticket className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{en.story.shareCard}</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenDashboard}
                  title={en.story.slides.openDashboard}
                  className="flex min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#F2ECE1]/20 bg-[#16181d] px-2 py-3 text-[11px] font-bold text-[#F2ECE1] transition-colors hover:border-[#F2ECE1]/50 sm:px-3 sm:text-xs"
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{en.story.skipToDashboard}</span>
                </motion.button>
              </div>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const cutCopy = phase === "cutscene" ? cutsceneFor(currentSlide) : undefined;

  return (
    <div
      ref={rootRef}
      className="no-callout fixed inset-0 flex h-[100dvh] flex-col items-center overflow-hidden bg-[#0E0F12]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPress(e)}
      onPointerCancel={(e) => endPress(e, true)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") endPress(e, true);
      }}
      onContextMenu={(e) => e.preventDefault()}
      onScrollCapture={onScrollCapture}
    >
      {/* Subtle matte ambient room tint (soft radial gradient — zero heavy GPU blur filter) */}
      <motion.div
        key={`glow-${currentSlide}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        transition={{ duration: 0.8 }}
        className="projector-sway pointer-events-none absolute -top-44 left-1/2 h-[600px] w-[880px] rounded-full"
        style={{ background: ambience.glow }}
        aria-hidden="true"
      />

      {/* Faint editorial scene watermark behind content */}
      {phase === "slide" && (
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 overflow-hidden text-center opacity-[0.03] select-none"
          aria-hidden="true"
        >
          <span className="font-display text-[22vw] leading-none whitespace-nowrap italic text-[#F2ECE1]">
            {ambience.watermark}
          </span>
        </div>
      )}

      {/* Living 35mm vertical sprocket rails on desktop */}
      <div
        className="sprocket-run-y pointer-events-none absolute inset-y-0 left-2.5 hidden opacity-45 lg:block"
        style={{ animationPlayState: paused ? "paused" : "running" }}
      />
      <div
        className="sprocket-run-y pointer-events-none absolute inset-y-0 right-2.5 hidden opacity-45 lg:block"
        style={{ animationPlayState: paused ? "paused" : "running", animationDirection: "reverse" }}
      />

      {/* Header: progress + controls (fades out while holding, excluded from saved PNG) */}
      <motion.header
        data-export-ignore="true"
        animate={{ opacity: held ? 0 : 1 }}
        transition={{ duration: 0.2 }}
        className="relative z-30 w-full max-w-3xl shrink-0 px-4 pt-3 sm:pt-5"
      >
        <div className="flex gap-1">
          {slides.map((id, i) => (
            <div key={id} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-[#F2ECE1]/18">
              {i < index && <div className="absolute inset-0 bg-[#F2ECE1]" />}
              {i === index && phase === "slide" && (
                <div
                  key={`${index}-${restartKey}-${progressResetKey}`}
                  className="story-fill absolute inset-y-0 left-0 bg-[#FF8000]"
                  style={{
                    animationDuration: `${SLIDE_MS}ms`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                  onAnimationEnd={isLast ? undefined : goNext}
                />
              )}
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              data-no-nav
              type="button"
              onClick={onReset}
              aria-label={en.story.backHome}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F2ECE1]/15 bg-[#16181d] text-[#F2ECE1]/70 hover:text-[#F2ECE1]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech text-[10px] tracking-[0.2em] text-[#FF8000] sm:text-[11px]">
              {phase === "cutscene" ? "SCENE" : "FRAME"} {String(index + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>
            {isPartial && (
              <span className="font-mono-tech hidden rounded-full border border-[#FF8000]/40 bg-[#FF8000]/10 px-2 py-0.5 text-[9px] tracking-[0.16em] text-[#FF8000] sm:inline">
                LATEST {payload.entries.length} LOGS
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              data-no-nav
              type="button"
              onClick={() => setManualPaused((p) => !p)}
              aria-label={manualPaused ? en.story.play : en.story.pause}
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                manualPaused
                  ? "border-[#FF8000] bg-[#FF8000]/18 text-[#FF8000]"
                  : "border-[#F2ECE1]/15 bg-[#16181d] text-[#F2ECE1]/80 hover:border-[#F2ECE1]/40"
              }`}
            >
              {manualPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              data-no-nav
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F2ECE1]/15 bg-[#16181d] px-3 text-[11px] font-semibold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000]"
            >
              <LayoutGrid className="h-3 w-3" />
              {en.story.skipToDashboard}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Stage — extra bottom clearance on mobile slides 1..14 so the Save button never crowds pagers */}
      <main
        className={`relative z-20 flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 pt-3 ${
          phase === "slide" && currentSlide !== "final" ? "pb-12 sm:pb-5" : "pb-3 sm:pb-5"
        }`}
      >
        <div className="relative min-h-0 flex-1">
          <AnimatePresence mode="wait" custom={direction}>
            {cutCopy ? (
              <StoryCutscene
                key={`cut-${currentSlide}`}
                slideId={currentSlide}
                copy={cutCopy}
                sceneNumber={index}
                durationMs={CUTSCENE_MS}
                paused={paused}
                onDone={() => setPhase("slide")}
              />
            ) : (
              <motion.div
                key={`slide-${currentSlide}-${restartKey}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.54, ease: [0.22, 1, 0.36, 1] }}
                className="export-clear-filter absolute inset-0 flex flex-col items-center"
              >
                {renderSlide(currentSlide)}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Subtle cinema HUD footer */}
        <motion.div
          animate={{ opacity: held ? 0 : 1 }}
          transition={{ duration: 0.2 }}
          className="font-mono-tech mt-2 flex shrink-0 items-center justify-between text-[9px] tracking-[0.18em] text-[#F2ECE1]/30 uppercase"
        >
          <span>35MM · REEL YEAR</span>
          <span data-export-ignore="true" className="hidden sm:inline">
            {en.story.tapHint}
          </span>
          <span className={currentSlide === "final" ? "" : "sm:pr-28"}>
            @{payload.profile.username}
          </span>
        </motion.div>
      </main>

      {/* Bottom-right Save Image button on slides 1..14 (final slide uses its primary Save button) */}
      {phase === "slide" && currentSlide !== "final" && (
        <motion.button
          data-no-nav
          data-export-ignore="true"
          type="button"
          onClick={handleSaveCurrentSlide}
          disabled={saveState === "saving"}
          animate={{ opacity: held ? 0 : 1 }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          transition={{ duration: 0.2 }}
          aria-label="Save this slide as PNG"
          className={`font-mono-tech fixed right-4 bottom-2.5 z-40 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] uppercase shadow-[0_8px_28px_rgba(0,0,0,0.55)] transition-colors sm:right-6 sm:bottom-5 sm:px-3.5 sm:py-2 sm:text-[11px] ${
            saveState === "saved"
              ? "border-[#00E054] bg-[#00E054] text-[#0E0F12]"
              : "border-[#F2ECE1]/20 bg-[#16181d]/95 text-[#F2ECE1] hover:border-[#FF8000] hover:bg-[#FF8000] hover:text-[#0E0F12]"
          }`}
        >
          {saveState === "saving" ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {en.story.saving}
            </>
          ) : saveState === "saved" ? (
            <>
              <Check className="h-3.5 w-3.5" />
              {en.story.saved}
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5" />
              {en.story.save}
            </>
          )}
        </motion.button>
      )}
    </div>
  );
}
