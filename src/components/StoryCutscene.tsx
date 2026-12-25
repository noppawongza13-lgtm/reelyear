"use client";

import React from "react";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/i18n/context";
import { Timecode } from "./Timecode";

export type CutsceneVariant = "slate" | "intertitle" | "film-gate" | "stamp";

export interface CutsceneConfig {
  variant: CutsceneVariant;
  accent: string;
  bg: string;
  fg: string;
  sub: string;
  badge: string;
  headerMeta?: string;
}

/**
 * Hand-mapped cutscene styles across the 14 story chapters.
 * No two adjacent chapters repeat the same variant, giving the recap
 * a natural film-like pacing across four 35mm / cinema archetypes.
 */
export const CUTSCENE_CONFIGS: Record<string, CutsceneConfig> = {
  "big-number": {
    variant: "slate",
    bg: "#FF8000",
    fg: "#141414",
    sub: "rgba(20,20,20,0.62)",
    accent: "#141414",
    badge: "ACT I · TAKE 1",
  },
  "first-last": {
    variant: "intertitle",
    bg: "#121318",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.58)",
    accent: "#40BCF4",
    badge: "ACT I · BOOKENDS",
  },
  monthly: {
    variant: "film-gate",
    bg: "#0D0E12",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.55)",
    accent: "#FF8000",
    badge: "ACT I · RHYTHM",
    headerMeta: "24 FPS · CALENDAR",
  },
  "time-machine": {
    variant: "intertitle",
    bg: "#121318",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.58)",
    accent: "#FF8000",
    badge: "ACT I · TIME MACHINE",
  },
  countries: {
    variant: "stamp",
    bg: "#EFE7D8",
    fg: "#141414",
    sub: "#57524A",
    accent: "#C83223",
    badge: "ACT II · PASSPORT",
    headerMeta: "CINEMA PASSPORT · CUSTOMS",
  },
  genres: {
    variant: "slate",
    bg: "#D93829",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.72)",
    accent: "#F2ECE1",
    badge: "ACT II · GENRES",
  },
  rewatches: {
    variant: "intertitle",
    bg: "#171317",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.58)",
    accent: "#40BCF4",
    badge: "ACT II · REPLAY",
  },
  directors: {
    variant: "slate",
    bg: "#00E054",
    fg: "#0E0F12",
    sub: "rgba(14,15,18,0.62)",
    accent: "#0E0F12",
    badge: "ACT II · AUTEURS",
  },
  cast: {
    variant: "film-gate",
    bg: "#0D0F14",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.55)",
    accent: "#40BCF4",
    badge: "ACT II · CAST",
    headerMeta: "35MM · PRINCIPAL BILLING",
  },
  theaters: {
    variant: "stamp",
    bg: "#F2ECE1",
    fg: "#141414",
    sub: "#57524A",
    accent: "#D93829",
    badge: "ACT III · RELEASES",
    headerMeta: "THEATRICAL EXHIBITION · 2026",
  },
  ratings: {
    variant: "slate",
    bg: "#181B22",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.6)",
    accent: "#00E054",
    badge: "ACT III · VERDICT",
  },
  "five-star": {
    variant: "film-gate",
    bg: "#100F0D",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.55)",
    accent: "#FFB020",
    badge: "ACT III · 5.0 ★ PRINT",
    headerMeta: "DARKROOM · CONTACT SHEET",
  },
  reviews: {
    variant: "intertitle",
    bg: "#0C0D10",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.56)",
    accent: "#FFD859",
    badge: "ACT III · SUBTITLES",
  },
  top4: {
    variant: "slate",
    bg: "#1B1E25",
    fg: "#F2ECE1",
    sub: "rgba(242,236,225,0.58)",
    accent: "#FF8000",
    badge: "FINAL REEL",
  },
  final: {
    variant: "stamp",
    bg: "#F2ECE1",
    fg: "#141414",
    sub: "#57524A",
    accent: "#D93829",
    badge: "FIN · 2026",
    headerMeta: "REEL YEAR · FINAL CUT",
  },
};

const FALLBACK_CONFIG: CutsceneConfig = {
  variant: "slate",
  bg: "#FF8000",
  fg: "#141414",
  sub: "rgba(20,20,20,0.62)",
  accent: "#141414",
  badge: "TAKE 1",
};

interface StoryCutsceneProps {
  slideId: string;
  copy: { lead: string; punch: string };
  sceneNumber: number;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}

/**
 * Parses intentional line breaks (`\n`) and `*italic*` emphasis spans so
 * every cutscene breaks with hand-set poster balance (zero orphan words).
 */
function parsePunchLines(punch: string): { word: string; italic: boolean }[][] {
  const hasExplicitItalic = /\*[^*]+\*/.test(punch);
  const rawLines = punch.split("\n");

  if (hasExplicitItalic) {
    return rawLines.map((line) => {
      const tokens: { word: string; italic: boolean }[] = [];
      const segments = line.split(/(\*[^*]+\*)/g);
      for (const seg of segments) {
        if (!seg) continue;
        const isItalic = seg.startsWith("*") && seg.endsWith("*");
        const clean = isItalic ? seg.slice(1, -1) : seg;
        for (const w of clean.trim().split(/\s+/)) {
          if (w) tokens.push({ word: w, italic: isItalic });
        }
      }
      return tokens;
    });
  }

  const allWords = punch.replace(/\n/g, " ").trim().split(/\s+/);
  const italicFrom = Math.max(0, allWords.length - 2);
  let cursor = 0;
  return rawLines.map((line) =>
    line
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => {
        const idx = cursor++;
        return { word: w, italic: idx >= italicFrom };
      })
  );
}

/**
 * Parses a line containing optional `*emphasized*` spans into inline runs
 * without splitting Thai / CJK text on spaces.
 */
function parseLineSegments(line: string): { text: string; emphasized: boolean }[] {
  const segments = line.split(/(\*[^*]+\*)/g);
  const runs: { text: string; emphasized: boolean }[] = [];
  for (const seg of segments) {
    if (!seg) continue;
    const isEm = seg.startsWith("*") && seg.endsWith("*");
    const text = isEm ? seg.slice(1, -1) : seg;
    if (text) runs.push({ text, emphasized: isEm });
  }
  return runs;
}

/**
 * Reusable masked reveal tuned per script family:
 * - Thai / CJK (`th`, `zh`, `ja`, `ko`): optical size scale + generous top/bottom
 *   headroom so Thai stacked vowels/tone marks never clip + smooth line-by-line
 *   cinema title reveal (no clunky space-splitting or faux-slanted italic).
 * - Cyrillic / Romance (`ru`, `es`, `fr`, `pt`): balanced optical scale + accent headroom.
 * - English (`en`): original Instrument Serif word-by-word masked reveal.
 */
function CutscenePunchline({
  punch,
  baseDelay,
  stagger = 0.1,
  align = "left",
  italicColor,
}: {
  punch: string;
  baseDelay: number;
  stagger?: number;
  align?: "left" | "center";
  italicColor?: string;
}) {
  const { locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const isExtendedLatin =
    locale === "ru" || locale === "es" || locale === "fr" || locale === "pt";

  if (isWideScript) {
    const rawLines = punch.split("\n").map((l) => l.trim()).filter(Boolean);
    return (
      <h2
        className={`font-display mt-3 text-[1.68rem] leading-[1.34] font-normal sm:text-[2.7rem] sm:leading-[1.28] md:text-[3.1rem] ${
          align === "center" ? "text-center" : "text-left"
        }`}
      >
        {rawLines.map((line, lineIdx) => {
          const runs = parseLineSegments(line);
          return (
            <span
              key={lineIdx}
              className="block overflow-hidden -mt-[0.14em] px-[0.06em] pt-[0.3em] pb-[0.22em]"
            >
              <motion.span
                className="block"
                initial={{ y: "108%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{
                  delay: baseDelay + lineIdx * 0.2,
                  duration: 0.72,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {runs.map((run, rIdx) => (
                  <span
                    key={rIdx}
                    className={
                      run.emphasized
                        ? "font-semibold"
                        : "opacity-92"
                    }
                    style={
                      run.emphasized && italicColor
                        ? { color: italicColor }
                        : undefined
                    }
                  >
                    {run.text}
                  </span>
                ))}
              </motion.span>
            </span>
          );
        })}
      </h2>
    );
  }

  const lines = parsePunchLines(punch);
  let wordIndex = 0;

  return (
    <h2
      className={`font-display mt-3 ${
        isExtendedLatin
          ? "text-[1.82rem] leading-[1.16] sm:text-[3.15rem] sm:leading-[1.1] md:text-[3.65rem]"
          : "text-[2.05rem] leading-[1.14] sm:text-[3.6rem] sm:leading-[1.08] md:text-[4.15rem]"
      } ${align === "center" ? "text-center" : "text-left"}`}
    >
      {lines.map((lineWords, lineIdx) => (
        <span key={lineIdx} className="block text-balance">
          {lineWords.map((token, i) => {
            const idx = wordIndex++;
            const isLastInLine = i === lineWords.length - 1;
            return (
              <span
                key={`${lineIdx}-${i}`}
                className={`${isLastInLine ? "" : "mr-[0.2em]"} -mx-[0.06em] inline-block overflow-hidden px-[0.1em] pt-[0.16em] pb-[0.18em] align-bottom`}
              >
                <motion.span
                  className={`inline-block ${token.italic ? "pr-[0.12em] italic" : ""}`}
                  style={
                    token.italic && italicColor ? { color: italicColor } : undefined
                  }
                  initial={{ y: "112%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    delay: baseDelay + idx * stagger,
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {token.word}
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </h2>
  );
}

function CutsceneTimerBar({
  trackColor,
  fillColor,
  durationMs,
  paused,
  onDone,
}: {
  trackColor: string;
  fillColor: string;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}) {
  return (
    <div
      className="h-[3px] w-full overflow-hidden rounded-full"
      style={{ backgroundColor: trackColor }}
    >
      <div
        className="story-fill h-full rounded-full"
        style={{
          backgroundColor: fillColor,
          animationDuration: `${durationMs}ms`,
          animationPlayState: paused ? "paused" : "running",
        }}
        onAnimationEnd={onDone}
      />
    </div>
  );
}

/* ================================================================== */
/* 1. DIRECTOR'S SLATE — expands fully, claps down + subtle shake     */
/* ================================================================== */
function SlateCutscene({
  cfg,
  copy,
  sceneNumber,
  durationMs,
  paused,
  onDone,
}: {
  cfg: CutsceneConfig;
  copy: { lead: string; punch: string };
  sceneNumber: number;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}) {
  return (
    <motion.div
      initial={{ scaleY: 0.08, opacity: 0 }}
      animate={{ scaleY: 1, opacity: 1 }}
      exit={{ scaleY: 0.08, opacity: 0 }}
      transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
      style={{
        backgroundColor: cfg.bg,
        color: cfg.fg,
        transformOrigin: "50% 50%",
        willChange: "transform, opacity",
      }}
      className="absolute inset-0 overflow-hidden rounded-3xl"
    >
      {/* Inner slate receives a crisp GPU-composited impact jolt locked to exact clap contact (0.78s) */}
      <motion.div
        animate={{
          y: [0, 5, -2, 0.8, 0],
          rotate: [0, 0.35, -0.15, 0.06, 0],
        }}
        transition={{
          delay: 0.78,
          duration: 0.28,
          times: [0, 0.14, 0.42, 0.72, 1],
          ease: "easeOut",
        }}
        style={{ willChange: "transform" }}
        className="relative h-full w-full"
      >
        <div className="film-grain pointer-events-none absolute inset-0 opacity-[0.08]" />

        {/* Crisp sync exposure flash triggered at exact clap contact (0.78s) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.22, 0] }}
          transition={{
            delay: 0.78,
            duration: 0.22,
            times: [0, 0.12, 1],
            ease: "easeOut",
          }}
          style={{ willChange: "opacity" }}
          className="pointer-events-none absolute inset-0 bg-white"
        />

        {/* Clapperboard + slate header (generous top headroom so raised arm never clips) */}
        <div className="absolute inset-x-0 top-0 px-5 pt-7 sm:px-8 sm:pt-9">
          <div className="relative">
            <motion.div
              initial={{ rotate: -9 }}
              animate={{ rotate: [-9, -12, 0] }}
              transition={{
                delay: 0.5,
                duration: 0.28,
                times: [0, 0.28, 1],
                ease: ["easeOut", [0.65, 0, 1, 0.6]],
              }}
              style={{ transformOrigin: "0% 100%", willChange: "transform" }}
              className="clap-stripes h-5 rounded-t-md sm:h-7"
            />
            <div className="clap-stripes mt-[2px] h-5 rounded-b-md opacity-90 sm:h-7" />
          </div>
          <div
            className="font-mono-tech mt-3 grid grid-cols-3 gap-2 border-b pb-3 text-[9px] tracking-[0.2em] sm:text-[11px]"
            style={{ borderColor: cfg.sub, color: cfg.sub }}
          >
            <span>SCENE {String(sceneNumber).padStart(2, "0")}</span>
            <span className="text-center">{cfg.badge}</span>
            <span className="text-right">
              <Timecode paused={paused} />
            </span>
          </div>
        </div>

        {/* Center copy — reveals right after the clap */}
        <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-14">
          <motion.p
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.82, duration: 0.45 }}
            className="font-mono-tech text-[10px] tracking-[0.3em] uppercase sm:text-xs"
            style={{ color: cfg.sub }}
          >
            {copy.lead}
          </motion.p>
          <CutscenePunchline punch={copy.punch} baseDelay={0.92} />
        </div>

        {/* Bottom sprockets + timer */}
        <div className="absolute inset-x-0 bottom-0 px-5 pb-5 sm:px-8 sm:pb-7">
          <div
            className="sprocket-run mb-3 h-2.5 opacity-30"
            style={{ animationPlayState: paused ? "paused" : "running" }}
          />
          <CutsceneTimerBar
            trackColor={cfg.sub}
            fillColor={cfg.fg}
            durationMs={durationMs}
            paused={paused}
            onDone={onDone}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ================================================================== */
/* 2. CLASSIC INTERTITLE — Arthouse double-bordered cinema title card */
/* ================================================================== */
function IntertitleCutscene({
  cfg,
  copy,
  sceneNumber,
  durationMs,
  paused,
  onDone,
}: {
  cfg: CutsceneConfig;
  copy: { lead: string; punch: string };
  sceneNumber: number;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.03 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
      className="absolute inset-0 overflow-hidden rounded-3xl"
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
    >
      <div className="film-grain pointer-events-none absolute inset-0 opacity-[0.1]" />
      {/* Soft warm theater vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,0.58) 100%)",
        }}
      />

      {/* Double-line archival cinema frame */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-4 rounded-xl border border-[#F2ECE1]/28 sm:inset-7"
      >
        <div className="absolute inset-[5px] rounded-[8px] border border-[#F2ECE1]/14" />
        {/* Four classic corner diamond ornaments */}
        {[
          "-top-[4px] -left-[4px]",
          "-top-[4px] -right-[4px]",
          "-bottom-[4px] -left-[4px]",
          "-bottom-[4px] -right-[4px]",
        ].map((pos, idx) => (
          <span
            key={idx}
            className={`absolute h-2 w-2 rotate-45 border border-[#F2ECE1]/50 ${pos}`}
            style={{ backgroundColor: cfg.bg }}
          />
        ))}
      </motion.div>

      {/* Content */}
      <div className="relative flex h-full flex-col justify-between px-9 py-10 sm:px-16 sm:py-14">
        {/* Top classical chapter header */}
        <div className="flex items-center justify-center gap-3">
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "100% 50%" }}
            className="h-px w-8 bg-[#F2ECE1]/30 sm:w-14"
          />
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="font-mono-tech text-[9px] tracking-[0.28em] uppercase sm:text-[11px]"
            style={{ color: cfg.accent }}
          >
            {cfg.badge}
          </motion.span>
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.6, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "0% 50%" }}
            className="h-px w-8 bg-[#F2ECE1]/30 sm:w-14"
          />
        </div>

        {/* Centered poetic typography */}
        <div className="mx-auto flex max-w-xl flex-col items-center text-center">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42, duration: 0.55 }}
            className="font-mono-tech text-[10px] tracking-[0.32em] uppercase sm:text-xs"
            style={{ color: cfg.sub }}
          >
            {copy.lead}
          </motion.p>
          <CutscenePunchline
            punch={copy.punch}
            baseDelay={0.56}
            stagger={0.12}
            align="center"
            italicColor={cfg.accent}
          />
          <motion.div
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 0.5, scaleX: 1 }}
            transition={{ delay: 1.05, duration: 0.6 }}
            className="mt-6 flex items-center gap-3 text-[10px] tracking-[0.3em] text-[#F2ECE1]/55"
          >
            <span className="h-px w-10 bg-[#F2ECE1]/35" />
            <span>✦</span>
            <span className="h-px w-10 bg-[#F2ECE1]/35" />
          </motion.div>
        </div>

        {/* Bottom archival plate + timer */}
        <div className="space-y-2.5">
          <div className="font-mono-tech flex items-center justify-between text-[9px] tracking-[0.22em] text-[#F2ECE1]/42 uppercase">
            <span>PLATE {String(sceneNumber).padStart(2, "0")}</span>
            <span>REEL YEAR · 35MM</span>
          </div>
          <CutsceneTimerBar
            trackColor="rgba(242,236,225,0.16)"
            fillColor={cfg.accent}
            durationMs={durationMs}
            paused={paused}
            onDone={onDone}
          />
        </div>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/* 3. 35MM FILM GATE — Celluloid strip advances & locks into aperture */
/* ================================================================== */
function FilmGateCutscene({
  cfg,
  copy,
  sceneNumber,
  durationMs,
  paused,
  onDone,
}: {
  cfg: CutsceneConfig;
  copy: { lead: string; punch: string };
  sceneNumber: number;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}) {
  const frameCode = `${String(18 + sceneNumber).padStart(2, "0")}A`;
  const sprockets = Array.from({ length: 11 });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="absolute inset-0 overflow-hidden rounded-3xl border border-[#F2ECE1]/12"
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
    >
      <div className="film-grain pointer-events-none absolute inset-0 opacity-[0.12]" />

      {/* Left & Right 35mm Sprocket Rails — advance vertically then lock into projector gate */}
      <motion.div
        initial={{ y: "28%" }}
        animate={{ y: ["28%", "-2.5%", "0%"] }}
        transition={{ duration: 0.72, times: [0, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 left-0 flex w-7 flex-col justify-between border-r border-[#F2ECE1]/10 bg-[#08090C] py-3 sm:w-11"
      >
        {sprockets.map((_, idx) => (
          <div key={idx} className="flex justify-center">
            <span className="h-3.5 w-3 rounded-[2px] border border-[#F2ECE1]/16 bg-[#181A20] sm:h-4 sm:w-4" />
          </div>
        ))}
      </motion.div>

      <motion.div
        initial={{ y: "28%" }}
        animate={{ y: ["28%", "-2.5%", "0%"] }}
        transition={{ duration: 0.72, times: [0, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none absolute inset-y-0 right-0 flex w-7 flex-col justify-between border-l border-[#F2ECE1]/10 bg-[#08090C] py-3 sm:w-11"
      >
        {sprockets.map((_, idx) => (
          <div key={idx} className="flex justify-center">
            <span className="h-3.5 w-3 rounded-[2px] border border-[#F2ECE1]/16 bg-[#181A20] sm:h-4 sm:w-4" />
          </div>
        ))}
      </motion.div>

      {/* Main Celluloid Frame sliding vertically into the projection aperture */}
      <motion.div
        initial={{ y: "38%", opacity: 0.35 }}
        animate={{ y: ["38%", "-2%", "0%"], opacity: [0.35, 1, 1] }}
        transition={{ duration: 0.72, times: [0, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
        className="relative flex h-full flex-col justify-between px-10 py-6 sm:px-20 sm:py-8"
      >
        {/* Subtle projector shutter flash as frame locks */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0, 0.12, 0.03, 0] }}
          transition={{ duration: 0.9, times: [0, 0.65, 0.76, 0.85, 1] }}
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at center, ${cfg.accent}55 0%, transparent 72%)`,
          }}
        />

        {/* Top film edge code & gate registration */}
        <div className="relative flex items-center justify-between border-b border-[#F2ECE1]/14 pb-3">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: cfg.accent }}
            />
            <span
              className="font-mono-tech text-[9px] font-bold tracking-[0.22em] uppercase sm:text-[11px]"
              style={{ color: cfg.accent }}
            >
              {cfg.badge}
            </span>
          </div>
          <span className="font-mono-tech text-[9px] tracking-[0.2em] text-[#F2ECE1]/50 sm:text-[11px]">
            FRAME {frameCode} · <Timecode paused={paused} />
          </span>
        </div>

        {/* Center aperture with thin viewfinder registration corners */}
        <div className="relative my-auto py-6 sm:py-8">
          <span className="pointer-events-none absolute top-0 left-0 h-3.5 w-3.5 border-t border-l border-[#F2ECE1]/30" />
          <span className="pointer-events-none absolute top-0 right-0 h-3.5 w-3.5 border-t border-r border-[#F2ECE1]/30" />
          <span className="pointer-events-none absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-[#F2ECE1]/30" />
          <span className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-[#F2ECE1]/30" />

          <div className="px-3 sm:px-5">
            <motion.p
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.62, duration: 0.45 }}
              className="font-mono-tech text-[10px] tracking-[0.28em] uppercase sm:text-xs"
              style={{ color: cfg.accent }}
            >
              {copy.lead}
            </motion.p>
            <CutscenePunchline punch={copy.punch} baseDelay={0.72} />
          </div>
        </div>

        {/* Bottom gate status + timer */}
        <div className="space-y-2.5">
          <div className="font-mono-tech flex items-center justify-between text-[9px] tracking-[0.2em] text-[#F2ECE1]/45 uppercase">
            <span>{cfg.headerMeta ?? "35MM · SAFETY FILM"}</span>
            <span>GATE LOCKED</span>
          </div>
          <CutsceneTimerBar
            trackColor="rgba(242,236,225,0.16)"
            fillColor={cfg.accent}
            durationMs={durationMs}
            paused={paused}
            onDone={onDone}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ================================================================== */
/* 4. TICKET / PASSPORT STAMP — Paper card + rubber ink stamp slam    */
/* ================================================================== */
function StampCutscene({
  cfg,
  copy,
  sceneNumber,
  durationMs,
  paused,
  onDone,
}: {
  cfg: CutsceneConfig;
  copy: { lead: string; punch: string };
  sceneNumber: number;
  durationMs: number;
  paused: boolean;
  onDone: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{
        opacity: 1,
        y: [24, 0, 0, 3.5, -1.2, 0.6, 0],
        scale: [0.97, 1, 1, 0.996, 1.002, 1, 1],
      }}
      exit={{ opacity: 0, y: -16, scale: 0.98 }}
      transition={{
        opacity: { duration: 0.45, ease: "easeOut" },
        y: { duration: 0.98, times: [0, 0.46, 0.64, 0.71, 0.8, 0.89, 1], ease: "easeOut" },
        scale: { duration: 0.98, times: [0, 0.46, 0.64, 0.71, 0.8, 0.89, 1], ease: "easeOut" },
      }}
      className="ticket-paper absolute inset-0 overflow-hidden rounded-3xl shadow-2xl"
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
    >
      <div className="relative flex h-full w-full flex-col justify-between p-6 sm:p-10">
        {/* Subtle archival passport/ticket ledger lines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #141414 1px, transparent 1px), linear-gradient(to bottom, #141414 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />

        {/* Ticket punch notches on left & right */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-14 -left-3 h-6 w-6 rounded-full bg-[#0E0F12]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-[-12px] bottom-14 h-6 w-6 rounded-full bg-[#0E0F12]"
        />

        {/* Top header strip + Rubber Ink Stamp */}
        <div className="relative flex items-start justify-between gap-3 border-b border-[#141414]/15 pb-4">
          <div>
            <p className="font-mono-tech text-[9px] font-semibold tracking-[0.22em] text-[#57524A] uppercase sm:text-[11px]">
              {cfg.headerMeta ?? "OFFICIAL PRINT · 2026"}
            </p>
            <p className="font-mono-tech mt-1 text-[9px] tracking-[0.18em] text-[#57524A]/70">
              NO. {String(sceneNumber).padStart(3, "0")} · 35MM EDITION
            </p>
          </div>

          {/* Slammed rubber ink stamp */}
          <motion.div
            initial={{ scale: 2.35, opacity: 0, rotate: -14 }}
            animate={{ scale: 1, opacity: 1, rotate: -6 }}
            transition={{
              delay: 0.56,
              type: "spring",
              stiffness: 500,
              damping: 23,
            }}
            className="font-mono-tech shrink-0 rounded-md border-2 px-3 py-1.5 text-[10px] font-bold tracking-[0.22em] uppercase sm:px-4 sm:py-2 sm:text-xs"
            style={{
              borderColor: cfg.accent,
              color: cfg.accent,
              backgroundColor: `${cfg.accent}10`,
            }}
          >
            {cfg.badge}
          </motion.div>
        </div>

        {/* Center editorial typography */}
        <div className="relative my-auto py-4 sm:px-4">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.45 }}
            className="font-mono-tech text-[10px] font-semibold tracking-[0.28em] uppercase sm:text-xs"
            style={{ color: cfg.sub }}
          >
            {copy.lead}
          </motion.p>
          <CutscenePunchline
            punch={copy.punch}
            baseDelay={0.8}
            italicColor={cfg.accent}
          />
        </div>

        {/* Perforated tear-line + timer */}
        <div className="relative pt-4">
          <div className="mb-4 border-t border-dashed border-[#141414]/25" />
          <CutsceneTimerBar
            trackColor="rgba(20,20,20,0.14)"
            fillColor={cfg.accent}
            durationMs={durationMs}
            paused={paused}
            onDone={onDone}
          />
        </div>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/* Main dispatcher                                                    */
/* ================================================================== */
export function StoryCutscene({
  slideId,
  copy,
  sceneNumber,
  durationMs,
  paused,
  onDone,
}: StoryCutsceneProps) {
  const cfg = CUTSCENE_CONFIGS[slideId] ?? FALLBACK_CONFIG;

  switch (cfg.variant) {
    case "intertitle":
      return (
        <IntertitleCutscene
          cfg={cfg}
          copy={copy}
          sceneNumber={sceneNumber}
          durationMs={durationMs}
          paused={paused}
          onDone={onDone}
        />
      );
    case "film-gate":
      return (
        <FilmGateCutscene
          cfg={cfg}
          copy={copy}
          sceneNumber={sceneNumber}
          durationMs={durationMs}
          paused={paused}
          onDone={onDone}
        />
      );
    case "stamp":
      return (
        <StampCutscene
          cfg={cfg}
          copy={copy}
          sceneNumber={sceneNumber}
          durationMs={durationMs}
          paused={paused}
          onDone={onDone}
        />
      );
    case "slate":
    default:
      return (
        <SlateCutscene
          cfg={cfg}
          copy={copy}
          sceneNumber={sceneNumber}
          durationMs={durationMs}
          paused={paused}
          onDone={onDone}
        />
      );
  }
}
