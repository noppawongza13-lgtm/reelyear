"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/i18n/context";
import { Timecode } from "./Timecode";

interface FilmCountdownProps {
  statusText: string;
}

function Reel({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="32" cy="32" r="5" fill="currentColor" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <circle
          key={deg}
          cx={32 + 16 * Math.cos((deg * Math.PI) / 180)}
          cy={32 + 16 * Math.sin((deg * Math.PI) / 180)}
          r="7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      ))}
    </svg>
  );
}

const STRIP_FRAMES = Array.from({ length: 14 }, (_, i) => i + 1);

/**
 * Loader styled as a film being projected: flickering screen,
 * running timecode, projector beam, spinning reels and a moving film strip.
 */
export function FilmCountdown({ statusText }: FilmCountdownProps) {
  const { t } = useI18n();
  const [frame, setFrame] = useState(0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="no-callout fixed inset-0 z-40 flex h-[100dvh] flex-col items-center justify-between overflow-hidden bg-[#07080a] px-5 py-5"
    >
      {/* Top booth bar */}
      <div className="font-mono-tech flex w-full max-w-4xl items-center justify-between text-[9px] tracking-[0.24em] text-[#F2ECE1]/45 sm:text-[10px]">
        <span>{t.loading.booth}</span>
        <span className="flex items-center gap-2 text-[#FF8000]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FF8000]" />
          24 FPS
        </span>
      </div>

      {/* Screen + beam */}
      <div className="relative flex w-full max-w-3xl flex-1 flex-col items-center justify-center">
        <motion.div
          initial={{ scaleY: 0.02, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="projector-flicker relative aspect-[2.39/1] w-full overflow-hidden rounded-[4px] bg-[#1a1916] ring-1 ring-[#F2ECE1]/10 shadow-[0_0_140px_rgba(255,236,200,0.14)]"
        >
          {/* Light hotspot */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 60%, rgba(255,238,210,0.24) 0%, rgba(255,238,210,0.06) 45%, transparent 75%)",
            }}
          />
          {/* Film grain on screen */}
          <div className="film-grain absolute inset-0 opacity-[0.12]" />
          {/* Scratches */}
          <div className="film-scratch absolute inset-y-0 left-[23%] w-px bg-white/30" />
          <div className="film-scratch film-scratch-2 absolute inset-y-0 left-[68%] w-px bg-white/20" />

          {/* Crop marks */}
          {[
            "top-3 left-3 border-t border-l",
            "top-3 right-3 border-t border-r",
            "bottom-3 left-3 border-b border-l",
            "bottom-3 right-3 border-b border-r",
          ].map((pos) => (
            <span key={pos} className={`absolute h-4 w-4 border-[#F2ECE1]/40 ${pos}`} />
          ))}

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <p className="font-mono-tech text-[9px] tracking-[0.32em] text-[#FF8000] sm:text-[11px]">
              {t.loading.eyebrow}
            </p>
            <Timecode
              onFrame={setFrame}
              className="font-mono-tech mt-1.5 text-3xl font-semibold text-[#F2ECE1] sm:mt-3 sm:text-6xl"
            />
            <motion.p
              key={statusText}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-2 text-xs font-medium text-[#F2ECE1]/80 sm:mt-4 sm:text-base"
            >
              {statusText}
            </motion.p>
          </div>
        </motion.div>

        {/* Projector beam from booth to screen */}
        <div
          className="projector-beam pointer-events-none mt-0 h-[18vh] w-full"
          style={{
            clipPath: "polygon(0% 0%, 100% 0%, 51.5% 100%, 48.5% 100%)",
            background:
              "linear-gradient(to top, rgba(255,236,200,0.32), rgba(255,236,200,0.02))",
          }}
        />

        {/* Projector with spinning reels */}
        <div className="relative flex flex-col items-center">
          <div className="flex items-end gap-1 text-[#F2ECE1]/70">
            <Reel className="reel-spin h-12 w-12 sm:h-14 sm:w-14" />
            <Reel className="reel-spin h-9 w-9 sm:h-11 sm:w-11" />
          </div>
          <div className="relative mt-1 h-7 w-28 rounded-md border border-[#F2ECE1]/20 bg-[#16181d]">
            <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#FFE7C2] shadow-[0_0_18px_6px_rgba(255,231,194,0.55)]" />
          </div>
        </div>
      </div>

      {/* Moving film strip */}
      <div className="w-full max-w-4xl overflow-hidden rounded-sm border-y border-[#F2ECE1]/10 bg-[#121214] py-1.5">
        <div className="sprocket-rail-x mb-1.5 opacity-40" />
        <div className="film-strip-run flex w-max gap-1.5">
          {[...STRIP_FRAMES, ...STRIP_FRAMES].map((n, i) => (
            <div
              key={i}
              className="font-mono-tech flex h-10 w-16 items-center justify-center rounded-[2px] border border-[#F2ECE1]/12 bg-[#1b1c20] text-[10px] text-[#F2ECE1]/35 sm:h-12 sm:w-20"
            >
              {String(n).padStart(2, "0")}A
            </div>
          ))}
        </div>
        <div className="sprocket-rail-x mt-1.5 opacity-40" />
      </div>

      <p className="font-mono-tech mt-3 text-[9px] tracking-[0.24em] text-[#F2ECE1]/35 sm:text-[10px]">
        FRAME {String(frame).padStart(6, "0")} · 35MM · {t.loading.framesHint}
      </p>
    </motion.div>
  );
}
