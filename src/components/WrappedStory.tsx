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
  Clock,
  Link2,
  ChevronDown,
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
  THEATER_HIGHLIGHT_COPY,
  TIME_MACHINE_COPY,
  TIMELINE_EDGE_LABELS,
  UTILITY_COPY,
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
const SLIDE_MS = 8000;
const HOLD_DELAY_MS = 200;
const TAP_TOLERANCE_PX = 10;
const SCROLL_PAUSE_MS = 1600;
const BACK_ZONE = 0.33; // left third = back, rest = next

interface WrappedStoryProps {
  payload: RecapPayload;
  entries?: FilmEntry[];
  stats: ComputedStats;
  availableYears?: number[];
  onChangeYear?: (year: number) => void;
  modalOpen?: boolean;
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
  | "reviews"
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
  reviews: {
    glow: "radial-gradient(circle, rgba(255,216,89,0.11) 0%, transparent 72%)",
    watermark: "SUBTITLES",
  },
  final: {
    glow: "radial-gradient(circle, rgba(255,128,0,0.18) 0%, transparent 74%)",
    watermark: "FIN",
  },
};

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

function AnimatedCounter({ value, delayMs = 0 }: { value: number; delayMs?: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const duration = 1350;
    let rafId = 0;
    let timerId = 0;
    const startAnim = () => {
      const startTime = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplay(Math.round(eased * value));
        if (progress < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };
    if (delayMs > 0) {
      timerId = window.setTimeout(startAnim, delayMs);
    } else {
      startAnim();
    }
    return () => {
      if (timerId) window.clearTimeout(timerId);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [value, delayMs]);
  return <span>{display.toLocaleString()}</span>;
}

function SlideReveal({
  children,
  delay = 0.86,
  className = "w-full",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, delay, ease: [0.16, 1, 0.3, 1] }}
      style={{ transformOrigin: "50% 50%" }}
      className={className}
    >
      {children}
    </motion.div>
  );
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
    <motion.div
      initial={{ y: 28, scale: 1.04 }}
      animate={{ y: 0, scale: 1 }}
      transition={{ duration: 0.76, delay: 0.82, ease: [0.16, 1, 0.3, 1] }}
      className="shrink-0 text-center"
    >
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        className={`font-mono-tech mb-1 inline-flex items-center gap-1.5 text-[10px] tracking-[0.26em] sm:text-xs ${color}`}
      >
        {icon}
        {eyebrow}
      </motion.p>
      <h2
        className={`font-display text-[#F2ECE1] ${
          isWideScript
            ? "text-[1.48rem] leading-[1.28] sm:text-[2.25rem] sm:leading-[1.22]"
            : isExtendedLatin
              ? "text-[1.72rem] leading-[1.1] sm:text-[2.65rem] sm:leading-[1.06]"
              : "text-[2rem] leading-[1.02] sm:text-5xl"
        }`}
      >
        <span className="block overflow-hidden px-1 pt-[0.12em] pb-[0.14em] -mt-[0.12em] -mb-[0.14em]">
          <motion.span
            initial={{ y: "106%", opacity: 0.2 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.62, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="block"
          >
            {title}
          </motion.span>
        </span>
      </h2>
      {sub && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="font-mono-tech mt-1 text-[10px] tracking-[0.14em] text-[#F2ECE1]/60 sm:text-xs"
        >
          {sub}
        </motion.div>
      )}
    </motion.div>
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
                  transition={{ duration: 0.28, delay: 1.02 + i * 0.05 }}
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
/* Main story player                                                   */
/* ------------------------------------------------------------------ */

export function WrappedStory({
  payload,
  entries,
  stats,
  availableYears = [],
  onChangeYear,
  modalOpen = false,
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
    if (stats.featuredReview) list.push("reviews");
    list.push("final");
    return list;
  }, [stats]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("slide");
  const [direction, setDirection] = useState(1);
  const [restartKey, setRestartKey] = useState(0);
  const [held, setHeld] = useState(false);
  const [manualPaused, setManualPaused] = useState(false);
  const [scrollPaused, setScrollPaused] = useState(false);
  const [docHidden, setDocHidden] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [copiedLink, setCopiedLink] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const yearMenuRef = useRef<HTMLDivElement>(null);

  const paused =
    held || manualPaused || scrollPaused || docHidden || modalOpen || yearMenuOpen || saveState === "saving";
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
      if (modalOpen) return;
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
  }, [goNext, goPrev, modalOpen]);

  /* ---------------- tab visibility ---------------- */
  useEffect(() => {
    const onVis = () => setDocHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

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
      const filename = `urmovies-${payload.year}-${payload.profile.username}-${slideNum}-${currentSlide}.png`;
      downloadPngDataUrl(dataUrl, filename);

      setSaveState("saved");
      window.setTimeout(() => setSaveState("idle"), 1800);
    } catch {
      setSaveState("idle");
    }
  };

  const handleCopySiteLink = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.origin : "https://urmovies.app";
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  /* ---------------- derived data ---------------- */
  const ratedOnlyBuckets = stats.ratingBuckets.filter((b) => b.value !== null);
  const maxRatingCount = Math.max(1, ...ratedOnlyBuckets.map((b) => b.count));
  const maxMonthCount = Math.max(1, ...stats.monthlyBuckets.map((m) => m.count));

  const slideVariants = {
    enter: () => ({ opacity: 0, scale: 0.985 }),
    center: { opacity: 1, scale: 1 },
    exit: () => ({ opacity: 0, scale: 0.985 }),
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
              <span>URMOVIES</span>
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
              URMOVIES · {payload.year} EDITION · @{payload.profile.username}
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
                en.story.slides.bigNumberHeadlineB
                  ? `${en.story.slides.bigNumberHeadlineA} ${en.story.slides.bigNumberHeadlineB}`
                  : en.story.slides.bigNumberHeadlineA
              }
              color="text-[#00E054]"
            />
            <motion.div
              initial={{ scale: 0.94, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.72, delay: 0.86, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "50% 50%" }}
              className="w-full"
            >
              <TicketCard
                headerLeft={`@${payload.profile.username} · SEASON ${payload.year}`}
                stampText={`${payload.year} PASS`}
                animateStamp
                showBarcode
                year={payload.year}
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
                        <AnimatedCounter value={heroCount} delayMs={960} />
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
                      transition={{ delay: 1.85, duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.82, duration: 0.45 }}
              className="flex w-full max-w-md shrink-0 items-center gap-3 px-2"
            >
              <span className="font-mono-tech shrink-0 text-[9px] font-bold tracking-[0.16em] text-[#00E054]">
                {edgeLabels.opening}
              </span>
              <div className="relative flex flex-1 items-center justify-center">
                <div className="relative h-px w-full bg-[#F2ECE1]/20">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.95, delay: 0.92, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: "0% 50%" }}
                    className="absolute inset-0 bg-gradient-to-r from-[#00E054] via-[#40BCF4] to-[#FF8000]"
                  />
                  <motion.span
                    initial={{ left: "0%" }}
                    animate={{ left: "100%" }}
                    transition={{ duration: 1.1, delay: 0.92, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FF8000] shadow-[0_0_12px_#FF8000]"
                  />
                </div>
                {daySpan !== null && daySpan > 0 && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 1.24, duration: 0.4 }}
                    className="font-mono-tech absolute rounded-full border border-[#40BCF4]/40 bg-[#0E0F12] px-2.5 py-0.5 text-[8.5px] font-bold tracking-[0.14em] text-[#40BCF4] shadow-sm"
                  >
                    {formatDaySpan(locale, daySpan)}
                  </motion.span>
                )}
              </div>
              <span className="font-mono-tech shrink-0 text-[9px] font-bold tracking-[0.16em] text-[#FF8000]">
                {edgeLabels.closing}
              </span>
            </motion.div>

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
                    transition={{ type: "spring", stiffness: 155, damping: 19, delay: 0.9 + idx * 0.18 }}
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
                      <div className="flex flex-1 gap-3 p-2.5 sm:gap-4 sm:p-5">
                        <div className="w-[56px] shrink-0 sm:w-[88px]">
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
                            <p className="font-mono-tech text-[9px] font-bold tracking-[0.12em] text-[#57524A] uppercase sm:text-[9.5px]">
                              {formatDateShort(film.watchedDate)}
                            </p>
                            <h3 className="font-display mt-0.5 line-clamp-2 text-xl leading-[1.1] text-[#141414] sm:mt-1 sm:text-[1.65rem]">
                              {film.title}
                            </h3>
                            {metaParts.length > 0 && (
                              <p className="font-mono-tech mt-1 truncate text-[9px] text-[#57524A]/85 sm:mt-1.5 sm:text-[9.5px]">
                                {metaParts.join(" · ")}
                              </p>
                            )}
                            {film.director && (
                              <p className="mt-0.5 truncate text-[10px] text-[#57524A]/75 italic sm:text-[10.5px]">
                                Dir. {film.director}
                              </p>
                            )}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-dashed border-[#141414]/15 pt-1.5 sm:mt-2.5 sm:pt-2">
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
            <SlideReveal className="w-full">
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
                          transition={{ delay: 1.18 + i * 0.03 }}
                          className={`font-mono-tech text-[9px] sm:text-[10px] ${
                            isPeak ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/55"
                          }`}
                        >
                          {m.count > 0 ? m.count : ""}
                        </motion.span>
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${Math.max(m.count > 0 ? 6 : 2, pct)}%` }}
                          transition={{ duration: 0.82, delay: 0.98 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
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
            </SlideReveal>
          </div>
        );
      }

      /* 5. THEATERS / 2026 RELEASES — Prominent Count Banner + 3 Equal Highest-Rated Highlights */
      case "theaters": {
        const hasTheaterTags = stats.theaterFilms.length > 0;
        const films = hasTheaterTags ? stats.theaterFilms : stats.currentYearReleases;
        const thCopy = THEATER_HIGHLIGHT_COPY[locale];
        const highlights = films.slice(0, 3);

        return (
          <div className={`${wrap} max-w-2xl`}>
            <SlideHeading
              icon={<Ticket className="h-3.5 w-3.5" />}
              eyebrow={hasTheaterTags ? en.story.slides.theatersEyebrow : en.story.slides.releasesEyebrow}
              title={hasTheaterTags ? en.story.slides.theatersTitle : en.story.slides.releasesTitle}
            />

            <SlideReveal className="flex w-full flex-col items-center gap-2.5 sm:gap-3">
              {/* Cinema Marquee Light Bulb Rail */}
              <div className="flex w-full max-w-lg shrink-0 items-center justify-between px-4">
                {Array.from({ length: 13 }).map((_, idx) => (
                  <span
                    key={idx}
                    className="cinema-bulb h-1.5 w-1.5 rounded-full bg-[#FFD859] shadow-[0_0_8px_#FF8000]"
                    style={{ animationDelay: `${(idx % 3) * 0.45}s` }}
                  />
                ))}
              </div>

              <TicketCard
                className="w-full"
                headerLeft={
                  hasTheaterTags
                    ? `BOX OFFICE · ${payload.year}`
                    : `${payload.year} RELEASES · SHOWCASE`
                }
                stampText={hasTheaterTags ? "BOX OFFICE" : `${payload.year} PICKS`}
                animateStamp
                showBarcode
                year={payload.year}
                barcodeRight={
                  <span className="font-mono-tech shrink-0 whitespace-nowrap text-[9px] font-bold tracking-[0.14em] text-[#57524A] sm:text-[9.5px]">
                    {highlights.length} OF {films.length} · {payload.year}
                  </span>
                }
              >
                {/* Prominent Total Count Strip — clearly displays how many theater / current-year releases were watched */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#141414]/20 bg-[#141414]/[0.03] px-4 py-3 text-left sm:px-6 sm:py-3.5">
                  <div className="flex items-baseline gap-2 sm:gap-2.5">
                    <span className="font-display text-3xl leading-none font-bold tracking-tight text-[#141414] sm:text-4xl">
                      {films.length}
                    </span>
                    <span className="text-xs font-semibold text-[#141414]/80 sm:text-sm">
                      {hasTheaterTags
                        ? thCopy.inTheatersLabel
                        : thCopy.releasesLabel(payload.year)}
                    </span>
                  </div>
                  <span className="font-mono-tech shrink-0 rounded-[4px] border border-[#d46900]/35 bg-[#FF8000]/[0.09] px-2 py-0.5 text-[8.5px] font-bold tracking-[0.12em] text-[#b85800] uppercase sm:text-[9.5px]">
                    ★ {thCopy.highestRatedBadge}
                  </span>
                </div>

                {/* 3 Equal Highest-Rated Showcase Posters (No forced #1/#2/#3 ranking) */}
                <div className="px-3 pt-4 pb-4 sm:px-6 sm:pt-5 sm:pb-5">
                  <div
                    className={`grid items-start gap-2.5 sm:gap-5 ${
                      highlights.length === 1
                        ? "mx-auto max-w-[180px] grid-cols-1"
                        : highlights.length === 2
                        ? "mx-auto max-w-md grid-cols-2"
                        : "grid-cols-3"
                    }`}
                  >
                    {highlights.map((film, i) => (
                      <motion.div
                        key={film.id}
                        initial={{ opacity: 0, y: 14, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.48, delay: 0.98 + i * 0.11, ease: [0.22, 1, 0.36, 1] }}
                        className="flex flex-col items-center text-center"
                      >
                        <div className="w-[86px] sm:w-[132px]">
                          <PosterThumb
                            title={film.title}
                            year={film.year}
                            posterUrl={film.posterUrl}
                            index={i}
                            className="rounded-md border-[#141414]/22 shadow-[0_12px_26px_rgba(20,20,20,0.24)]"
                          />
                        </div>

                        <p className="font-display mt-2.5 line-clamp-2 text-sm leading-tight font-medium text-[#141414] sm:text-lg">
                          {film.title}
                        </p>
                        {film.director && (
                          <p className="mt-0.5 hidden w-full truncate text-[10px] text-[#57524A]/80 italic sm:block">
                            {film.director}
                          </p>
                        )}
                        <p className="font-mono-tech mt-1 text-[9.5px] font-bold text-[#d46900] sm:text-[10.5px]">
                          {formatStars(film.rating)}
                          {film.liked ? (
                            <span className="ml-1 text-[#C83223]">♥</span>
                          ) : null}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </TicketCard>
            </SlideReveal>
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
          "#E2A94B",
          "#C5B08B",
          "#8C8272",
          "#57524A",
        ];
        const scopePool = entries ?? payload.entries;
        const validYears = scopePool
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
                metric: `${stats.longestFilm.runtime ?? 0} ${tmCopy.minUnit}`,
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

            <SlideReveal className="w-full">
            <div className="w-full overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#12141a] text-left shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
              {/* Top Era Spectrum Bar + Vintage Film Era Legend Dots */}
              <div className="border-b border-[#F2ECE1]/12 px-3 pt-3.5 pb-3.5 sm:px-5 sm:pt-4 sm:pb-5">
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
                          delay: 0.96 + i * 0.06,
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

                {/* Editorial Decade Ledger Tiles with Vintage Film Era Legend Dots (single compact row on mobile) */}
                {decadeSlice.length > 0 && (
                  <div
                    className={`mt-3 grid gap-1 sm:mt-3.5 sm:gap-2.5 ${
                      decadeSlice.length === 1
                        ? "grid-cols-1"
                        : decadeSlice.length === 2
                        ? "grid-cols-2"
                        : decadeSlice.length === 3
                        ? "grid-cols-3"
                        : decadeSlice.length === 4
                        ? "grid-cols-4"
                        : "grid-cols-5"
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
                          transition={{ duration: 0.42, delay: 0.98 + i * 0.05 }}
                          className={`rounded-lg border px-1.5 py-2 sm:px-3 sm:py-3 ${
                            isTop
                              ? "border-[#F2ECE1]/18 bg-[#F2ECE1]/[0.035]"
                              : "border-[#F2ECE1]/10 bg-[#0E0F12]/70"
                          }`}
                        >
                          <div className="font-mono-tech flex items-center justify-between text-[7.5px] sm:text-[8.5px]">
                            <span className="flex items-center gap-1 sm:gap-1.5">
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: dotColor }}
                              />
                              <span
                                className={`hidden sm:inline ${
                                  isTop ? "font-bold text-[#FF8000]" : "text-[#F2ECE1]/45"
                                }`}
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
                            className={`font-display mt-1 text-[13.5px] leading-tight sm:text-[1.7rem] ${
                              isTop ? "text-[#F2ECE1] italic" : "text-[#F2ECE1]/85"
                            }`}
                          >
                            {d.label}
                          </p>
                          <p className="font-mono-tech mt-0.5 truncate text-[8.5px] text-[#F2ECE1]/55 sm:text-[9.5px]">
                            {d.count}
                            <span className="hidden sm:inline">
                              {" "}
                              {d.count === 1 ? en.story.units.film : en.story.units.films}
                            </span>
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom Extreme Film Cards: Prominent Poster Showcase on ALL Viewports (dynamic 1/2/3 cols) */}
              {extremes.length > 0 && (
                <div
                  className={`grid divide-x divide-[#F2ECE1]/10 ${
                    extremes.length === 1
                      ? "mx-auto max-w-[220px] grid-cols-1 divide-x-0"
                      : extremes.length === 2
                      ? "grid-cols-2"
                      : "grid-cols-3"
                  }`}
                >
                  {extremes.map((item, idx) => (
                    <motion.div
                      key={item.key}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.48, delay: 1.14 + idx * 0.08 }}
                      className="flex flex-col items-center gap-2 px-2 py-3 text-center sm:gap-2.5 sm:px-4 sm:py-4"
                    >
                      <p
                        className={`font-mono-tech text-[7.5px] font-bold tracking-[0.12em] uppercase sm:text-[9px] sm:tracking-[0.18em] ${item.accent}`}
                      >
                        {item.label}
                      </p>

                      <div className="w-[62px] shrink-0 sm:w-[108px]">
                        <PosterThumb
                          title={item.film.title}
                          year={item.film.year}
                          posterUrl={item.film.posterUrl}
                          index={idx}
                          className="rounded-md border-[#F2ECE1]/20 shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
                        />
                      </div>

                      <div className="w-full min-w-0">
                        <p className="font-display line-clamp-2 text-sm leading-tight text-[#F2ECE1] sm:text-xl">
                          {item.film.title}
                        </p>
                        {item.film.director && (
                          <p className="mt-0.5 hidden truncate text-[10px] text-[#F2ECE1]/45 sm:block">
                            {item.film.director}
                          </p>
                        )}
                        <p className="font-mono-tech mt-1.5 border-t border-[#F2ECE1]/10 pt-1 text-[9px] font-bold text-[#F2ECE1]/90 sm:mt-2 sm:pt-1.5 sm:text-[10.5px]">
                          {item.metric}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
            </SlideReveal>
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

            <SlideReveal className="w-full">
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
                      transition={{ duration: 0.75, delay: 0.96 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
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
                            transition={{ delay: 1.02 + idx * 0.07, duration: 0.42 }}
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
                          transition={{ delay: 1.0 + idx * 0.05, duration: 0.38 }}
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
                      transition={{ duration: 0.36, delay: 1.06 + i * 0.06 }}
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
            </SlideReveal>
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
        const topStampDelay = 1.02 + shownCountries.length * 0.08 + 0.18;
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
            <SlideReveal className="w-full">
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
                year={payload.year}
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
                            delay: 0.96 + i * 0.08,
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
                      P&lt;URMV{payload.year}&lt;&lt;{mrzName}&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                    </p>
                    <p className="truncate">
                      35MM00{payload.year}&lt;CINEMA&lt;PASSPORT&lt;{stats.topCountries.length}STAMPS&lt;&lt;&lt;&lt;&lt;
                    </p>
                  </div>
                </div>
              </TicketCard>
            </motion.div>
            </SlideReveal>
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

            <SlideReveal className="w-full">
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
                                transition={{ delay: 1.02 + idx * 0.06, duration: 0.38 }}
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
                      transition={{ duration: 0.36, delay: 1.08 + i * 0.06 }}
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
                        <p className="font-mono-tech mt-1 text-[9px] font-bold text-[#FF8000]">
                          AVG {d.avgRating.toFixed(1)}★
                        </p>
                      ) : null}
                    </motion.div>
                  );
                })}
              </div>
            </div>
            </SlideReveal>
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
            <SlideReveal className="grid min-h-0 w-full grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-5">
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
            </SlideReveal>
          </div>
        );

      /* 10. COMFORT REWATCHES — Vintage Video-Store Return Slip: 3 Poster Highlights + Extra Text Rows */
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

            <SlideReveal className="w-full">
            <TicketCard
              className="w-full"
              headerLeft="VIDEO RENTAL · RETURN SLIP"
              stampText="REWATCHED"
              animateStamp
              showBarcode
              year={payload.year}
            >
              {/* 3 Poster Showcase Shelf — cleanly separated columns with centered rewatch count (no rank numbers) */}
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
                      transition={{ duration: 0.4, delay: 0.98 + i * 0.08 }}
                      className="flex flex-col items-center px-1.5 text-center sm:px-3"
                    >
                      {/* Centered rewatch count badge directly over its poster */}
                      <div className="mb-2 flex items-center justify-center whitespace-nowrap">
                        <span
                          className={`font-mono-tech rounded border px-1.5 py-0.5 text-[8px] font-bold tracking-[0.06em] sm:px-2 sm:text-[9px] ${
                            item.watchCount >= 2
                              ? "border-[#C83223]/55 bg-[#C83223]/[0.07] text-[#C83223]"
                              : "border-[#141414]/22 text-[#57524A]"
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

              {/* Extra Compact Text-Only Return Slip Rows (no rank numbers) */}
              {moreRewatches.length > 0 && (
                <div className="border-t border-dashed border-[#141414]/20 bg-[#141414]/[0.025] px-4 py-1.5 text-left sm:px-5">
                  <div className="divide-y divide-[#141414]/10">
                    {moreRewatches.map((item, i) => (
                      <motion.div
                        key={item.film.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1.2 + i * 0.06 }}
                        className="flex items-center justify-between gap-2.5 py-2"
                      >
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
            </SlideReveal>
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

            <SlideReveal className="flex min-h-0 w-full flex-col">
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
                            transition={{ duration: 0.78, delay: 0.98 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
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
            </SlideReveal>
          </div>
        );
      }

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
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.62, delay: 0.84, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full shrink-0 items-center justify-between gap-4 border-y border-[#F2ECE1]/15 py-3 text-left"
            >
              <div className="flex items-baseline gap-3.5">
                <span className="font-display inline-grid text-6xl leading-none text-[#FFD859] tabular-nums sm:text-7xl">
                  <span aria-hidden="true" className="invisible col-start-1 row-start-1">
                    {stats.reviewCount}
                  </span>
                  <span className="col-start-1 row-start-1">
                    <AnimatedCounter value={stats.reviewCount} delayMs={900} />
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
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.72, delay: 0.98, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "50% 50%" }}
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
                    transition={{ delay: 1.18, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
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

        const shortMonths = SHORT_MONTHS[locale];
        const peakLabel =
          stats.peakMonths.length > 0
            ? stats.peakMonths
                .map((m) => shortMonths[m.monthIndex].toUpperCase())
                .join(" & ")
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
              initial={{ scale: 0.94, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.72, delay: 0.86, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "50% 50%" }}
              className="w-full"
            >
              <TicketCard
                headerLeft={`@${payload.profile.username} · URMOVIES ${payload.year}`}
                stampText={`RECAP ${payload.year}`}
                animateStamp
                showBarcode
                year={payload.year}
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
                        <div className="shrink-0 text-right">
                          <p className="font-display text-xl leading-none text-[#141414] sm:text-2xl">
                            {stats.totalDays}d
                          </p>
                          <p className="font-mono-tech mt-0.5 text-[7px] tracking-[0.14em] text-[#57524A] sm:text-[7.5px]">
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
                        stats.totalMinutes > 0
                          ? {
                              l: "MINUTES",
                              v: stats.totalMinutes.toLocaleString(),
                              accent: "text-[#008c34]",
                            }
                          : {
                              l: "REWATCHES",
                              v: `${stats.rewatches}`,
                              accent: "text-[#008c34]",
                            },
                      ].map((kpi, idx) => (
                        <div key={kpi.l} className={idx === 0 ? "pr-2" : "px-2"}>
                          <p className="font-mono-tech text-[7.5px] font-semibold tracking-[0.14em] text-[#57524A] sm:text-[8px]">
                            {kpi.l}
                          </p>
                          <p
                            className={`font-display mt-0.5 whitespace-nowrap leading-none tabular-nums ${
                              kpi.v.length >= 6
                                ? "text-lg sm:text-[22px]"
                                : "text-xl sm:text-2xl"
                            } ${kpi.accent}`}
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
                            transition={{ delay: 1.06 + i * 0.08, duration: 0.4 }}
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

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.12, ease: [0.22, 1, 0.36, 1] }}
              data-no-nav
              data-export-ignore="true"
              className="flex w-full shrink-0 items-stretch gap-2 sm:grid sm:grid-cols-2 sm:gap-3"
            >
              {/* Left button (auto-proportioned on mobile so longer CJK/Cyrillic labels never clip; 1/2 on desktop) */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={handleSaveCurrentSlide}
                disabled={saveState === "saving"}
                className={`flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-[11px] font-bold transition-colors disabled:opacity-70 sm:gap-2 sm:px-4 sm:text-sm ${
                  saveState === "saved"
                    ? "bg-[#00E054] text-[#0E0F12]"
                    : "bg-[#FF8000] text-[#0E0F12] hover:bg-[#ff9933]"
                }`}
              >
                {saveState === "saving" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin sm:h-4 sm:w-4" />
                    <span className="truncate">{en.story.saving}</span>
                  </>
                ) : saveState === "saved" ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span className="truncate">{en.story.saved}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span className="truncate">{en.story.save}</span>
                  </>
                )}
              </motion.button>

              {/* Share Card + Full Dashboard (auto-proportioned on mobile, paired in right half on desktop) */}
              <div className="contents sm:grid sm:grid-cols-2 sm:gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={onOpenExport}
                  title={en.story.slides.downloadCard}
                  className="flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-xl border border-[#F2ECE1]/20 bg-[#16181d] px-2.5 py-3 text-[11px] font-bold text-[#F2ECE1] transition-colors hover:border-[#FF8000] hover:text-[#FF8000] sm:px-3 sm:text-xs"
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
                  className="flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-xl border border-[#F2ECE1]/20 bg-[#16181d] px-2.5 py-3 text-[11px] font-bold text-[#F2ECE1] transition-colors hover:border-[#F2ECE1]/50 sm:px-3 sm:text-xs"
                >
                  <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{en.story.skipToDashboard}</span>
                </motion.button>
              </div>
            </motion.div>

            {/* Low-profile Copy Site Link pill for easy TikTok / chat sharing */}
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 1.24 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              data-no-nav
              data-export-ignore="true"
              onClick={handleCopySiteLink}
              className={`font-mono-tech inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold tracking-[0.08em] transition-colors sm:text-[11px] ${
                copiedLink
                  ? "border-[#00E054]/60 bg-[#00E054]/12 text-[#00E054]"
                  : "border-[#F2ECE1]/14 bg-[#16181d]/75 text-[#F2ECE1]/65 hover:border-[#F2ECE1]/35 hover:text-[#F2ECE1]"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 shrink-0" />
                  <span>{UTILITY_COPY[locale].linkCopied}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3 w-3 shrink-0" />
                  <span>{UTILITY_COPY[locale].shareSiteLink}</span>
                </>
              )}
            </motion.button>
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
                  key={`${index}-${restartKey}`}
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
            {availableYears.length > 1 && onChangeYear && (
              <div ref={yearMenuRef} data-no-nav className="relative">
                <button
                  data-no-nav
                  type="button"
                  onClick={() => setYearMenuOpen((o) => !o)}
                  aria-expanded={yearMenuOpen}
                  aria-label={`Switch recap year (${payload.year})`}
                  className={`font-mono-tech inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold tracking-[0.08em] transition-colors ${
                    yearMenuOpen
                      ? "border-[#FF8000] bg-[#FF8000]/16 text-[#FF8000]"
                      : "border-[#F2ECE1]/18 bg-[#16181d] text-[#F2ECE1]/90 hover:border-[#FF8000] hover:text-[#FF8000]"
                  }`}
                >
                  <span>{payload.year}</span>
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-150 ${
                      yearMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {yearMenuOpen && (
                    <motion.div
                      data-no-nav
                      initial={{ opacity: 0, y: -6, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="scroll-area scroll-dark absolute right-0 z-50 mt-1.5 grid max-h-52 min-w-[132px] grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-[#F2ECE1]/18 bg-[#14161c] p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)]"
                    >
                      {availableYears.map((yr) => {
                        const active = yr === payload.year;
                        return (
                          <button
                            key={yr}
                            data-no-nav
                            type="button"
                            onClick={() => {
                              setYearMenuOpen(false);
                              if (yr !== payload.year) onChangeYear(yr);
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
                year={payload.year}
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
          <span>35MM · URMOVIES</span>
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

