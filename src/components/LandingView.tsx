"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  Link2,
  Upload,
  Play,
  ArrowRight,
  AlertCircle,
  Star,
  Ticket,
  Users,
  Globe,
  BookOpen,
  Clapperboard,
  ChevronDown,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { UTILITY_COPY } from "@/lib/i18n/recap-copy";
import { Timecode } from "./Timecode";
import { AttributionFooter } from "./AttributionFooter";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { GuideModal } from "./GuideModal";
import { TicketBarcode } from "./TicketCard";

interface LandingViewProps {
  selectedYear: number;
  yearOptions: number[];
  onChangeYear: (year: number) => void;
  onSubmitLink: (input: string) => void;
  onUploadFile: (file: File) => void;
  onLoadDemo: () => void;
  error: string | null;
}

const FEATURE_HIGHLIGHT_META = [
  { icon: Ticket, color: "text-[#00E054]" },
  { icon: Star, color: "text-[#FF8000]" },
  { icon: Users, color: "text-[#40BCF4]" },
  { icon: Globe, color: "text-[#FFD859]" },
  { icon: Clapperboard, color: "text-[#FF8000]" },
];

const MARQUEE_ITEMS = [
  "URMOVIES 2026",
  "YOUR YEAR IN MOVIES",
  "WATCH TIME",
  "RATING VERDICT",
  "CINEMA PASSPORT",
  "REWATCHES",
  "TIME MACHINE",
  "TOP 4 FAVORITES",
];

const MOBILE_FRAMES = ["01A", "02A", "03A", "04A", "05A", "06A", "07A", "08A", "09A", "10A"];

export function LandingView({
  selectedYear,
  yearOptions,
  onChangeYear,
  onSubmitLink,
  onUploadFile,
  onLoadDemo,
  error,
}: LandingViewProps) {
  const { t: en, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const isExtendedLatin =
    locale === "ru" || locale === "es" || locale === "fr" || locale === "pt";
  const [mode, setMode] = useState<"link" | "upload">("link");
  const [guideOpen, setGuideOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const yearMenuRef = useRef<HTMLDivElement>(null);
  const [linkInput, setLinkInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [panelHeight, setPanelHeight] = useState<number | "auto">("auto");
  const panelMeasureRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseBetaRef = useRef<number | null>(null);
  const baseGammaRef = useRef<number | null>(null);
  const pointerActiveRef = useRef(false);
  const gyroActiveRef = useRef(false);
  const iosRequestedRef = useRef(false);

  // 3D ticket tilt + GPU-composited spotlight orb (zero per-frame gradient repaint)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 180, damping: 20 });
  const rotateY = useSpring(rawY, { stiffness: 180, damping: 20 });
  const orbX = useSpring(spotX, { stiffness: 180, damping: 22 });
  const orbY = useSpring(spotY, { stiffness: 180, damping: 22 });

  useEffect(() => {
    const id = window.setInterval(() => {
      setHighlightIdx((i) => (i + 1) % FEATURE_HIGHLIGHT_META.length);
    }, 2800);
    return () => window.clearInterval(id);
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

  // Measure active tab panel height so the ticket stub stretches/shrinks smoothly
  // when switching between Paste Link and Upload ZIP / CSV.
  useEffect(() => {
    const el = panelMeasureRef.current;
    if (!el) return;
    const update = () => {
      const h = el.offsetHeight;
      if (h > 0) setPanelHeight((prev) => (prev === h ? prev : h));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, error]);

  // Gentle automatic ambient 3D float + sheen so the ticket feels alive immediately on every device
  // Hands off seamlessly the moment mouse hover or mobile gyroscope takes over
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (!pointerActiveRef.current && !gyroActiveRef.current) {
        const t = (now - start) / 1000;
        rawX.set(Math.sin(t * 0.85) * 4.5);
        rawY.set(Math.cos(t * 0.65) * 5.5);
        spotX.set(Math.cos(t * 0.65) * 110);
        spotY.set(Math.sin(t * 0.85) * 65);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [rawX, rawY, spotX, spotY]);

  const applyTilt = (beta: number, gamma: number) => {
    gyroActiveRef.current = true;
    if (baseBetaRef.current === null) baseBetaRef.current = beta;
    if (baseGammaRef.current === null) baseGammaRef.current = gamma;

    // Gentle drift recentering so changing posture still feels responsive
    baseBetaRef.current = baseBetaRef.current * 0.992 + beta * 0.008;
    baseGammaRef.current = baseGammaRef.current * 0.992 + gamma * 0.008;

    const deltaBeta = Math.max(-20, Math.min(20, beta - baseBetaRef.current));
    const deltaGamma = Math.max(-20, Math.min(20, gamma - baseGammaRef.current));

    rawX.set((-deltaBeta / 20) * 15);
    rawY.set((deltaGamma / 20) * 16);
    spotX.set((deltaGamma / 20) * 140);
    spotY.set((deltaBeta / 20) * 90);
  };

  // Automatic gyroscope on Android; seamless first-tap unlock on iOS Safari (required by Apple)
  useEffect(() => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return;

    const doe = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };

    const handleOrientation = (ev: DeviceOrientationEvent) => {
      if (ev.beta === null || ev.gamma === null) return;
      applyTilt(ev.beta, ev.gamma);
    };

    if (typeof doe.requestPermission === "function") {
      const unlockOnFirstTap = async () => {
        if (iosRequestedRef.current) return;
        iosRequestedRef.current = true;
        try {
          const state = await doe.requestPermission!();
          if (state === "granted") {
            baseBetaRef.current = null;
            baseGammaRef.current = null;
            window.addEventListener("deviceorientation", handleOrientation, true);
          }
        } catch {
          // Ambient 3D float + touch tilt continues seamlessly
        }
      };

      window.addEventListener("touchend", unlockOnFirstTap, { passive: true, once: true });
      window.addEventListener("click", unlockOnFirstTap, { passive: true, once: true });
      return () => {
        window.removeEventListener("touchend", unlockOnFirstTap);
        window.removeEventListener("click", unlockOnFirstTap);
        window.removeEventListener("deviceorientation", handleOrientation, true);
      };
    }

    window.addEventListener("deviceorientation", handleOrientation, true);
    window.addEventListener(
      "deviceorientationabsolute" as keyof WindowEventMap,
      handleOrientation as EventListener,
      true
    );
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation, true);
      window.removeEventListener(
        "deviceorientationabsolute" as keyof WindowEventMap,
        handleOrientation as EventListener,
        true
      );
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerActiveRef.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    rawX.set((0.5 - py) * 12);
    rawY.set((px - 0.5) * 14);
    spotX.set((px - 0.5) * rect.width * 0.85);
    spotY.set((py - 0.5) * rect.height * 0.85);
  };

  const handleCardPointerLeave = () => {
    pointerActiveRef.current = false;
  };

  const handleLinkForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim()) return;
    setTearing(true);
    setTimeout(() => {
      onSubmitLink(linkInput.trim());
    }, 340);
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    setTearing(true);
    setTimeout(() => {
      onUploadFile(file);
    }, 300);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelected(file);
  };

  const ActiveHighlightMeta = FEATURE_HIGHLIGHT_META[highlightIdx % FEATURE_HIGHLIGHT_META.length];
  const HighlightIcon = ActiveHighlightMeta.icon;
  const activeHighlightText = en.landing.highlights[highlightIdx % en.landing.highlights.length];

  return (
    <main className="fixed inset-0 flex h-[100dvh] flex-col items-center justify-between overflow-hidden bg-[#0E0F12] px-4 py-4 sm:px-8 sm:py-6">
      {/* Live running 35mm vertical sprocket rails (Desktop) */}
      <div className="sprocket-run-y pointer-events-none fixed inset-y-0 left-2.5 hidden opacity-55 lg:block" />
      <div className="sprocket-run-y pointer-events-none fixed inset-y-0 right-2.5 hidden opacity-55 lg:block" />

      {/* Live running 35mm horizontal film strip along the top edge (Mobile / Tablet) */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-20 overflow-hidden border-b border-[#F2ECE1]/10 bg-[#0b0c0f]/90 py-1 lg:hidden"
        aria-hidden="true"
      >
        <div className="sprocket-run h-2 text-[#F2ECE1]/30" />
        <div className="film-strip-run mt-0.5 flex w-max gap-2 opacity-40">
          {[...MOBILE_FRAMES, ...MOBILE_FRAMES].map((code, i) => (
            <span
              key={i}
              className="font-mono-tech inline-flex items-center gap-2 text-[8px] tracking-[0.2em] text-[#FF8000]"
            >
              <span>{code}</span>
              <span className="h-1 w-5 rounded-[1px] bg-[#F2ECE1]/20" />
            </span>
          ))}
        </div>
      </div>

      {/* Live running 35mm horizontal film strip along the bottom edge (Mobile / Tablet) */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 overflow-hidden border-t border-[#F2ECE1]/10 bg-[#0b0c0f]/90 py-1 lg:hidden"
        aria-hidden="true"
      >
        <div
          className="film-strip-run mb-0.5 flex w-max gap-2 opacity-40"
          style={{ animationDirection: "reverse" }}
        >
          {[...MOBILE_FRAMES, ...MOBILE_FRAMES].map((code, i) => (
            <span
              key={i}
              className="font-mono-tech inline-flex items-center gap-2 text-[8px] tracking-[0.2em] text-[#FF8000]"
            >
              <span>{code}</span>
              <span className="h-1 w-5 rounded-[1px] bg-[#F2ECE1]/20" />
            </span>
          ))}
        </div>
        <div
          className="sprocket-run h-2 text-[#F2ECE1]/30"
          style={{ animationDirection: "reverse" }}
        />
      </div>

      {/* Subtle warm cinema projector wash */}
      <div
        className="projector-sway pointer-events-none fixed -top-44 left-1/2 h-[640px] w-[920px] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255,128,0,0.16) 0%, rgba(242,236,225,0.035) 45%, transparent 72%)",
        }}
        aria-hidden="true"
      />

      {/* Ambient drifting background cinema marquee */}
      <div
        className="pointer-events-none fixed inset-x-0 top-[21%] z-0 overflow-hidden opacity-[0.045] select-none"
        aria-hidden="true"
      >
        <div className="landing-marquee flex w-max items-center gap-10 whitespace-nowrap">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="font-display text-6xl tracking-wide text-[#F2ECE1] italic sm:text-8xl"
            >
              {item.replace("2026", String(selectedYear))} <span className="not-italic text-[#FF8000]">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* Top Header with live running timecode (z-40 so Language dropdown always sits cleanly above center stage) */}
      <header className="relative z-40 mt-5 flex w-full max-w-5xl shrink-0 items-center justify-between lg:mt-0">
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="h-8 w-8 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <clipPath id="urmovies-header-ticket">
                <path d="M13 15H51A4 4 0 0 1 55 19V26A6 6 0 0 0 55 38V45A4 4 0 0 1 51 49H13A4 4 0 0 1 9 45V38A6 6 0 0 0 9 26V19A4 4 0 0 1 13 15Z" />
              </clipPath>
            </defs>
            <rect width="64" height="64" rx="16" fill="#16181d" />
            <rect
              x="2"
              y="2"
              width="60"
              height="60"
              rx="14"
              stroke="#F2ECE1"
              strokeOpacity="0.2"
              strokeWidth="2"
            />
            <g clipPath="url(#urmovies-header-ticket)">
              <rect x="9" y="15" width="33" height="34" fill="#F2ECE1" />
              <rect x="42" y="15" width="13" height="34" fill="#FF8000" />
              <line
                x1="42"
                y1="18"
                x2="42"
                y2="46"
                stroke="#0E0F12"
                strokeWidth="2"
                strokeDasharray="3 3"
                strokeLinecap="round"
                strokeOpacity="0.55"
              />
              <path
                d="M27.5 22.5L30.05 28.4L36.5 29.05L31.65 33.3L33.05 39.6L27.5 36.35L21.95 39.6L23.35 33.3L18.5 29.05L24.95 28.4L27.5 22.5Z"
                fill="#141414"
              />
            </g>
          </svg>
          <span className="font-brand-mono text-xs font-semibold tracking-[0.22em] text-[#F2ECE1]">
            {en.brand.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-brand-mono hidden items-center gap-1.5 rounded-full border border-[#F2ECE1]/12 bg-[#16181d]/80 px-2.5 py-1 text-[10px] tracking-[0.16em] text-[#F2ECE1]/65 md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D93829]" />
            <Timecode />
          </span>
          <LanguageSwitcher />
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => setGuideOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#F2ECE1]/18 bg-[#16181d]/90 px-3 text-[11px] font-semibold text-[#F2ECE1]/85 transition-colors hover:border-[#FF8000] hover:text-[#FF8000]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#FF8000]" />
            <span>{en.nav.guide}</span>
          </motion.button>
        </div>
      </header>

      {/* Center Stage — engineered to fit cleanly in 100dvh with zero scroll */}
      <section className="relative z-10 flex min-h-0 w-full max-w-4xl flex-1 flex-col items-center justify-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="font-mono-tech mb-2 text-[10px] tracking-[0.28em] text-[#FF8000] sm:mb-3 sm:text-[11px]"
        >
          {en.landing.eyebrow}
        </motion.p>

        {/* Masked kinetic headline — optically scaled per script family with generous vowel headroom */}
        <h1
          className={`font-display tracking-tight text-[#F2ECE1] ${
            isWideScript
              ? "text-[2.05rem] leading-[1.24] sm:text-[3.3rem] sm:leading-[1.2] md:text-[3.75rem]"
              : isExtendedLatin
                ? "text-[2.55rem] leading-[1.06] sm:text-[4rem] sm:leading-[1.04] md:text-[4.5rem]"
                : "text-[3.1rem] leading-[1.02] sm:text-7xl md:text-[5rem]"
          }`}
        >
          <span
            className={`block overflow-hidden px-1 ${
              isWideScript ? "pt-[0.22em] pb-[0.12em] -mt-[0.12em]" : "pt-0.5 pb-1.5"
            }`}
          >
            <motion.span
              initial={{ y: "108%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="block"
            >
              {en.landing.headlineLine1}
            </motion.span>
          </span>
          <span
            className={`block overflow-hidden px-1 ${
              isWideScript ? "pt-[0.18em] pb-[0.18em] -mt-[0.1em]" : "pt-0.5 pb-2"
            }`}
          >
            <motion.span
              initial={{ y: "108%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className={`block pr-1 text-[#FF8000] ${
                isWideScript ? "font-semibold" : "italic"
              }`}
            >
              {en.landing.headlineLine2}
            </motion.span>
          </span>
        </h1>

        {/* Rotating live feature teaser pill */}
        <div className="mt-2.5 flex h-7 items-center justify-center sm:mt-3.5">
          <AnimatePresence mode="wait">
            <motion.div
              key={highlightIdx}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#F2ECE1]/14 bg-[#16181d]/95 px-3.5 py-1 text-[11px] font-medium text-[#F2ECE1]/85 sm:text-xs"
            >
              <HighlightIcon className={`h-3.5 w-3.5 ${ActiveHighlightMeta.color}`} />
              <span>{activeHighlightText}</span>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Interactive 3D-Tilt Cinema Ticket Stub */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="mt-4 w-full max-w-lg text-left sm:mt-6"
        >
          <motion.div
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
            style={{
              transformPerspective: 820,
              rotateX,
              rotateY,
              transformStyle: "preserve-3d",
              willChange: "transform",
            }}
            animate={tearing ? { y: -26, opacity: 0, scale: 0.96 } : { y: 0, opacity: 1, scale: 1 }}
            transition={{ duration: 0.32 }}
            className="ticket-paper relative overflow-visible rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
          >
            {/* GPU-composited cursor/tilt warm spotlight overlay (transform-only, zero repaints) */}
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl" aria-hidden="true">
              <motion.div
                style={{
                  x: orbX,
                  y: orbY,
                  background:
                    "radial-gradient(circle, rgba(255,255,255,0.6) 0%, rgba(255,148,48,0.22) 45%, transparent 72%)",
                }}
                className="absolute top-1/2 left-1/2 -mt-[220px] -ml-[220px] h-[440px] w-[440px] rounded-full"
              />
            </div>

            {/* Top Ticket Body */}
            <div className="relative z-20 px-5 pt-4 pb-4 sm:px-7 sm:pt-5 sm:pb-5">
              {/* Ticket Meta + clean inline Cinema Stamp (zero overlap, zero clipping) */}
              <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[#141414]/15 pb-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="font-mono-tech text-[9px] font-semibold tracking-[0.22em] text-[#57524A] sm:text-[10px]">
                    {en.landing.admitOne}
                  </span>
                  <span className="text-[#141414]/25">·</span>
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={mode}
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      transition={{ duration: 0.22 }}
                      className={`font-mono-tech truncate text-[9px] font-bold tracking-[0.16em] sm:text-[10px] ${
                        mode === "upload" ? "text-[#008c34]" : "text-[#d46900]"
                      }`}
                    >
                      {mode === "link" ? en.landing.quickFeed : en.landing.fullArchive}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <div ref={yearMenuRef} className="relative shrink-0">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setYearMenuOpen((o) => !o)}
                    aria-expanded={yearMenuOpen}
                    aria-label={`Select recap year (${selectedYear})`}
                    className="cinema-stamp font-mono-tech inline-flex items-center gap-1 rounded bg-[#F2ECE1] px-2 py-0.5 text-[8.5px] font-bold tracking-[0.16em] transition-colors hover:bg-[#C83223]/12 sm:px-2.5 sm:text-[9.5px]"
                  >
                    <span>{selectedYear} RECAP</span>
                    <ChevronDown
                      className={`h-2.5 w-2.5 transition-transform duration-150 ${
                        yearMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </motion.button>

                  <AnimatePresence>
                    {yearMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 z-50 mt-1.5 grid min-w-[144px] grid-cols-2 gap-1 rounded-xl border border-[#141414]/20 bg-[#F5EFE3] p-1.5 shadow-[0_14px_34px_rgba(0,0,0,0.35)]"
                      >
                        {yearOptions.map((yr) => {
                          const isSelected = yr === selectedYear;
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => {
                                onChangeYear(yr);
                                setYearMenuOpen(false);
                              }}
                              className={`font-mono-tech rounded-lg px-2.5 py-1.5 text-center text-[11px] font-bold tracking-[0.08em] transition-colors ${
                                isSelected
                                  ? "bg-[#141414] text-[#FF8000]"
                                  : "text-[#141414]/80 hover:bg-[#141414]/10 hover:text-[#141414]"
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
              </div>

              {/* Sliding Spring Tab Switcher with tactile icon animation */}
              <div className="relative mb-4 grid grid-cols-2 rounded-xl bg-[#141414]/8 p-1">
                {(
                  [
                    { id: "link", label: en.landing.tabLink, Icon: Link2 },
                    { id: "upload", label: en.landing.tabUpload, Icon: Upload },
                  ] as const
                ).map(({ id, label, Icon }) => {
                  const active = mode === id;
                  return (
                    <motion.button
                      key={id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setMode(id)}
                      className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold tracking-wide transition-colors sm:text-sm ${
                        active ? "text-[#F2ECE1]" : "text-[#57524A] hover:text-[#141414]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="landing-tab-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          className="absolute inset-0 -z-10 rounded-lg bg-[#141414] shadow-md"
                        />
                      )}
                      <motion.span
                        animate={
                          active
                            ? { rotate: id === "link" ? [0, -16, 0] : [0, 0, 0], y: id === "upload" ? [0, -3, 0] : 0, scale: [1, 1.2, 1] }
                            : { rotate: 0, y: 0, scale: 1 }
                        }
                        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                        className={active ? (id === "link" ? "text-[#FF8000]" : "text-[#00E054]") : ""}
                      >
                        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </motion.span>
                      <span className="truncate">{label}</span>
                      {id === "upload" && (
                        <span
                          className={`font-mono-tech shrink-0 rounded-full px-1.5 py-0.5 text-[8px] leading-none font-extrabold tracking-[0.06em] uppercase ${
                            active
                              ? "bg-[#00E054]/20 text-[#00E054]"
                              : "bg-[#008c34]/15 text-[#008c34]"
                          }`}
                        >
                          {UTILITY_COPY[locale].recommendedBadge}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Smoothly height-animated ticket body (Error + Mode Content) */}
              <motion.div
                initial={false}
                animate={{ height: panelHeight }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="relative overflow-hidden"
              >
                <div ref={panelMeasureRef} className="relative">
                  {/* Error Banner */}
                  {error && (
                    <div className="mb-3 flex items-start gap-2 rounded-xl border border-[#D93829]/40 bg-[#D93829]/10 px-3.5 py-2 text-[11px] leading-snug text-[#9e2116]">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Mode Content with smooth horizontal glide while outer ticket resizes */}
                  <AnimatePresence mode="popLayout" initial={false}>
                    {mode === "link" ? (
                      <motion.form
                        key="link-mode"
                        initial={{ opacity: 0, x: -24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        onSubmit={handleLinkForm}
                        className="w-full space-y-3"
                      >
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28, delay: 0.06 }}
                        >
                          <label
                            htmlFor="letterboxd-link"
                            className="font-mono-tech mb-1.5 block text-[9px] font-semibold tracking-[0.2em] text-[#57524A] uppercase sm:text-[10px]"
                          >
                            {en.landing.linkLabel}
                          </label>
                          <input
                            id="letterboxd-link"
                            type="text"
                            value={linkInput}
                            onChange={(e) => setLinkInput(e.target.value)}
                            placeholder={en.landing.linkPlaceholder}
                            className="w-full rounded-xl border-2 border-[#141414]/20 bg-white/80 px-3.5 py-2.5 text-sm font-medium text-[#141414] transition-colors placeholder:text-[#57524A]/60 focus:border-[#FF8000] focus:bg-white focus:outline-none sm:py-3"
                          />
                          <p className="mt-1.5 text-[10px] leading-snug text-[#57524A] sm:text-[11px]">
                            {en.landing.linkHelper}
                          </p>
                        </motion.div>
                        <motion.button
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.28, delay: 0.12 }}
                          whileHover={{ scale: 1.01 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          disabled={!linkInput.trim()}
                          className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#141414] px-4 py-3 text-xs font-bold tracking-wide text-[#F2ECE1] transition-colors hover:bg-[#FF8000] hover:text-[#141414] disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
                        >
                          {en.landing.startScreening}
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </motion.button>
                      </motion.form>
                    ) : (
                      <motion.div
                        key="upload-mode"
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-all sm:py-6 ${
                          isDragging
                            ? "scale-[1.01] border-[#00E054] bg-[#00E054]/12"
                            : "border-[#141414]/25 bg-white/45 hover:border-[#008c34] hover:bg-white/75"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".zip,.csv"
                          onChange={(e) => handleFileSelected(e.target.files?.[0])}
                          className="hidden"
                        />
                        <motion.div
                          initial={{ scale: 0.65, rotate: -12 }}
                          animate={{ scale: 1, rotate: 0, y: isDragging ? -4 : [0, -2, 0] }}
                          transition={{
                            scale: { type: "spring", stiffness: 360, damping: 20 },
                            rotate: { duration: 0.3 },
                            y: { duration: 2.2, repeat: Infinity },
                          }}
                          className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#141414] text-[#00E054]"
                        >
                          <Upload className="h-4 w-4" />
                        </motion.div>
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.08 }}
                          className="text-xs font-bold text-[#141414] sm:text-sm"
                        >
                          {en.landing.uploadTitle}
                        </motion.p>
                        <motion.p
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.14 }}
                          className="mt-0.5 max-w-xs text-[11px] leading-snug text-[#57524A]"
                        >
                          {en.landing.uploadSub}
                        </motion.p>
                        <motion.p
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.2 }}
                          className="font-mono-tech mt-2 text-[9px] tracking-[0.06em] text-[#57524A] sm:text-[10px]"
                        >
                          {en.landing.uploadTip}
                        </motion.p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>

            {/* Perforated Tear-Off Stub */}
            <motion.div
              animate={tearing ? { y: 38, rotate: 4, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="relative z-20"
            >
              <div className="ticket-perforation" />
              <div
                className="pointer-events-none absolute -top-3 -left-3 h-6 w-6 rounded-full bg-[#0E0F12]"
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -top-3 -right-3 h-6 w-6 rounded-full bg-[#0E0F12]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-3 px-5 py-3 sm:px-7 sm:py-3.5">
                <TicketBarcode className="h-5 w-24 opacity-85 sm:h-6 sm:w-32" />
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-[0.14em] text-[#141414] uppercase underline decoration-[#D93829] decoration-2 underline-offset-4 transition-colors hover:text-[#D93829] sm:text-[11px]"
                >
                  <Play className="h-3.5 w-3.5" />
                  {en.landing.demoCta}
                </button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </section>

      {/* Compact Legal & TMDB Attribution Footer */}
      <AttributionFooter variant="compact" />

      {/* Interactive Screening Booth Guide Modal */}
      <AnimatePresence>
        {guideOpen && <GuideModal onClose={() => setGuideOpen(false)} />}
      </AnimatePresence>
    </main>
  );
}
