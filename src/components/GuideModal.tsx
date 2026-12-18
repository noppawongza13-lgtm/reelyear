"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

interface GuideModalProps {
  onClose: () => void;
}

type GuideTab = "load" | "controls" | "export";

const TAB_INDEX: Record<GuideTab, string> = {
  load: "01",
  controls: "02",
  export: "03",
};

/**
 * Vintage Kodak / Criterion-style ink line diagram illustrating Story gestures:
 * Left 1/3 back, Right 2/3 next, Hold to pause, Swipe posters.
 * Pure black ink + single vermilion accent on archival cream paper.
 */
function InkControlsDiagram() {
  return (
    <div className="border-y border-[#141414]/20 py-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono-tech text-[8px] font-bold tracking-[0.2em] text-[#57524A] uppercase">
          FIG. 02 — SCREEN ZONES
        </span>
        <span className="font-mono-tech text-[8px] tracking-[0.16em] text-[#57524A]">
          TAP · HOLD · SWIPE
        </span>
      </div>

      {/* Crisp architectural ink frame */}
      <div className="relative grid h-[74px] grid-cols-12 border border-[#141414] bg-[#EFE8DA] sm:h-[80px]">
        {/* Top micro progress bar in ink */}
        <div className="pointer-events-none absolute inset-x-2 top-1.5 flex gap-1">
          <span className="h-[2px] flex-1 bg-[#141414]" />
          <span className="h-[2px] flex-1 bg-[#141414]" />
          <span className="relative h-[2px] flex-1 overflow-hidden bg-[#141414]/20">
            <motion.span
              animate={{ width: ["18%", "88%", "18%"] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="block h-full bg-[#C83223]"
            />
          </span>
          <span className="h-[2px] flex-1 bg-[#141414]/20" />
          <span className="h-[2px] flex-1 bg-[#141414]/20" />
        </div>

        {/* Left 1/3 column — Back */}
        <div className="col-span-4 flex flex-col items-center justify-center border-r border-dashed border-[#141414]/45 pt-2">
          <span className="font-display text-lg leading-none text-[#141414]">←</span>
          <span className="font-mono-tech mt-0.5 text-[7.5px] font-bold tracking-[0.16em] text-[#57524A]">
            1/3 · PREV
          </span>
        </div>

        {/* Right 2/3 column — Hold + Next + subtle swipe strip */}
        <div className="relative col-span-8 flex items-center justify-between px-3.5 pt-2 sm:px-5">
          {/* Hold indicator — clean ink ring */}
          <div className="flex items-center gap-1.5">
            <motion.span
              animate={{ scale: [1, 1.35, 1], opacity: [0.9, 0.35, 0.9] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              className="h-2.5 w-2.5 rounded-full border border-[#C83223] bg-[#C83223]/25"
            />
            <span className="font-mono-tech text-[8px] font-bold tracking-[0.14em] text-[#141414]">
              HOLD = PAUSE
            </span>
          </div>

          {/* Minimal ink contact-frames hinting swipe */}
          <motion.div
            animate={{ x: [0, -4, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            className="hidden items-center gap-1 sm:flex"
            aria-hidden="true"
          >
            <span className="h-7 w-5 border border-[#141414]/55 bg-[#F2ECE1]" />
            <span className="h-7 w-5 border border-[#141414] bg-[#F2ECE1]" />
            <span className="h-7 w-5 border border-[#141414]/55 bg-[#F2ECE1]" />
          </motion.div>

          {/* Next cue */}
          <div className="flex flex-col items-center">
            <motion.span
              animate={{ x: [0, 3, 0] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
              className="font-display text-lg leading-none text-[#C83223]"
            >
              →
            </motion.span>
            <span className="font-mono-tech mt-0.5 text-[7.5px] font-bold tracking-[0.16em] text-[#C83223]">
              NEXT
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Print specimen banner for Chapter 03:
 * Ink schematic of Ticket Stub + 35mm Film Strip paired with a vermilion archival stamp.
 */
function PrintSpecimenHeader() {
  return (
    <div className="flex items-center justify-between gap-3 border-y border-[#141414]/20 py-2.5">
      <div className="flex items-center gap-3">
        {/* Minimal ink ticket + film strip icons drawn with crisp hairlines */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <div className="flex h-10 w-8 flex-col justify-between border border-[#141414] bg-[#F2ECE1] p-1">
            <span className="h-[2px] w-3 bg-[#141414]" />
            <span className="h-3 w-full border border-[#141414]/40 bg-[#141414]/8" />
            <span className="border-t border-dashed border-[#141414]/50" />
          </div>
          <div className="flex h-10 w-7 flex-col justify-between border border-[#141414] bg-[#141414] px-1 py-1">
            <span className="h-2 w-full bg-[#F2ECE1]/85" />
            <span className="h-2 w-full bg-[#C83223]/90" />
            <span className="h-2 w-full bg-[#F2ECE1]/85" />
          </div>
        </div>
        <div>
          <p className="font-mono-tech text-[8px] font-bold tracking-[0.2em] text-[#57524A] uppercase">
            FIG. 03 — ARCHIVAL OUTPUT
          </p>
          <p className="font-display text-base leading-tight text-[#141414] sm:text-lg">
            PNG · Ticket Stub &amp; 35mm Strip
          </p>
        </div>
      </div>

      {/* Authentic Vermilion Rubber Stamp */}
      <motion.div
        initial={{ scale: 1.45, opacity: 0, rotate: -9 }}
        animate={{ scale: 1, opacity: 1, rotate: -3 }}
        transition={{ type: "spring", stiffness: 420, damping: 24, delay: 0.06 }}
        className="font-mono-tech shrink-0 border-2 border-[#C83223] px-2 py-1 text-[8px] font-bold tracking-[0.18em] text-[#C83223] uppercase shadow-[inset_0_0_0_1px_rgba(200,50,35,0.28)] sm:px-2.5 sm:text-[8.5px]"
      >
        100% LOCAL
      </motion.div>
    </div>
  );
}

export function GuideModal({ onClose }: GuideModalProps) {
  const { t, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const [tab, setTab] = useState<GuideTab>("load");
  const [bodyHeight, setBodyHeight] = useState<number | "auto">("auto");
  const measureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const update = () => {
      const h = el.offsetHeight;
      if (h > 0) setBodyHeight((prev) => (prev === h ? prev : h));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab, t]);

  const chapters: Array<{ id: GuideTab; num: string; label: string }> = [
    { id: "load", num: "01", label: t.guide.tabs.load },
    { id: "controls", num: "02", label: t.guide.tabs.controls },
    { id: "export", num: "03", label: t.guide.tabs.export },
  ];

  const roman = ["I", "II", "III"] as const;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/84 p-3 sm:p-5"
    >
      {/* Split Book Spread: Dark Celluloid Spine (Left/Top) + Archival Cream Paper Page (Right/Bottom) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[720px] flex-col overflow-hidden rounded-[6px] border border-[#F2ECE1]/20 bg-[#111216] shadow-[0_36px_110px_rgba(0,0,0,0.88)] md:flex-row"
      >
        {/* ================= LEFT / TOP: DARK FILM SPINE & TABLE OF CONTENTS ================= */}
        <aside className="relative flex shrink-0 flex-col justify-between bg-[#111216] px-4 pt-3.5 pb-2.5 text-[#F2ECE1] md:w-[228px] md:border-r md:border-[#F2ECE1]/12 md:px-5 md:py-5">
          {/* Subtle vertical 35mm sprocket edge on desktop spine */}
          <div
            aria-hidden="true"
            className="sprocket-rail-y pointer-events-none absolute inset-y-4 left-1.5 hidden opacity-35 md:block"
          />

          <div className="md:pl-3">
            {/* Catalog stamp + Mobile Close */}
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono-tech text-[8.5px] font-bold tracking-[0.2em] text-[#FF8000] uppercase">
                {t.guide.eyebrow}
              </p>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.guide.close}
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[#F2ECE1]/20 text-[#F2ECE1]/75 transition-colors hover:border-[#FF8000] hover:text-[#FF8000] md:hidden"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <h3
              className={`font-display mt-1 text-[#F2ECE1] ${
                isWideScript
                  ? "text-xl leading-snug md:text-[1.65rem]"
                  : "text-2xl leading-[1.02] md:text-[2rem]"
              }`}
            >
              {t.guide.title}
            </h3>
            <p className="mt-1 hidden text-[11px] leading-snug text-[#F2ECE1]/58 md:block">
              {t.guide.subtitle}
            </p>

            {/* Editorial Table-of-Contents Chapter Switcher (no SaaS pills) */}
            <nav
              aria-label="Guide chapters"
              className="mt-3 grid grid-cols-3 border-t border-[#F2ECE1]/14 md:mt-5 md:grid-cols-1"
            >
              {chapters.map(({ id, num, label }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`relative flex items-center justify-center gap-1.5 border-b border-[#F2ECE1]/12 px-1.5 py-2 text-left transition-colors md:justify-start md:gap-2.5 md:px-2 md:py-2.5 ${
                      active
                        ? "text-[#F2ECE1]"
                        : "text-[#F2ECE1]/45 hover:text-[#F2ECE1]/80"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="booklet-chapter-indicator"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#FF8000] md:inset-x-auto md:inset-y-1.5 md:left-0 md:h-auto md:w-[2.5px]"
                      />
                    )}
                    <span
                      className={`font-display text-sm leading-none md:text-lg ${
                        active ? "text-[#FF8000]" : "text-[#F2ECE1]/30"
                      }`}
                    >
                      {num}
                    </span>
                    <span className="truncate text-[10.5px] font-semibold md:text-xs">
                      {label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom Colophon on Desktop Spine */}
          <div className="mt-6 hidden border-t border-[#F2ECE1]/12 pt-3 pl-3 md:block">
            <p className="font-mono-tech text-[8px] tracking-[0.2em] text-[#F2ECE1]/40 uppercase">
              REEL YEAR · EDITION
            </p>
            <p className="font-mono-tech mt-0.5 text-[8px] tracking-[0.16em] text-[#F2ECE1]/30 uppercase">
              PRINT MANUAL · 35MM
            </p>
          </div>
        </aside>

        {/* ================= RIGHT / BOTTOM: ARCHIVAL CREAM PRINTED PAGE ================= */}
        <div className="ticket-paper relative flex flex-1 flex-col text-[#141414]">
          {/* Running Folio Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#141414]/18 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-[8.5px] font-bold tracking-[0.2em] text-[#C83223] uppercase">
                CHAPTER {TAB_INDEX[tab]} / 03
              </span>
              <span className="text-[#141414]/25">·</span>
              <span className="font-mono-tech text-[8.5px] tracking-[0.16em] text-[#57524A] uppercase">
                {chapters.find((c) => c.id === tab)?.label}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.guide.close}
              className="hidden h-7 w-7 items-center justify-center rounded-full border border-[#141414]/25 text-[#141414]/70 transition-colors hover:border-[#C83223] hover:bg-[#C83223] hover:text-[#F2ECE1] md:flex"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Smoothly height-animated Printed Page Body — padding lives inside measureRef so nothing clips */}
          <motion.div
            initial={false}
            animate={{ height: bodyHeight }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden"
          >
            <div ref={measureRef} className="relative px-4 pt-3.5 pb-4 sm:px-6 sm:pt-4 sm:pb-5">
              <AnimatePresence mode="popLayout" initial={false}>
                {tab === "load" && (
                  <motion.div
                    key="print-load"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    {/* Section Headline + Solid Black-Ink Print Action */}
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="font-mono-tech text-[8.5px] font-bold tracking-[0.16em] text-[#C83223] uppercase">
                          ★ {t.guide.load.zipBadge}
                        </p>
                        <h4 className="mt-0.5 text-sm font-extrabold tracking-tight text-[#141414] sm:text-[15px]">
                          {t.guide.load.zipTitle}
                        </h4>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#57524A]">
                          {t.guide.load.zipDesc}
                        </p>
                      </div>

                      <a
                        href="https://letterboxd.com/settings/data/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-[3px] bg-[#141414] px-3 py-1.5 text-[10.5px] font-bold text-[#F2ECE1] transition-colors hover:bg-[#C83223]"
                      >
                        {t.guide.load.openExportBtn}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {/* Hairline-Ruled Editorial Steps with Oversized Serif Numbers */}
                    <ol className="divide-y divide-[#141414]/14 border-y border-[#141414]/22">
                      {t.guide.load.zipSteps.map((step, i) => (
                        <li key={i} className="flex items-baseline gap-3 py-2">
                          <span className="font-display w-5 shrink-0 text-xl leading-none text-[#C83223]">
                            0{i + 1}
                          </span>
                          <span className="text-[11.5px] leading-snug font-medium text-[#141414]">
                            {step}
                          </span>
                        </li>
                      ))}
                    </ol>

                    {/* Margin Note — Web Browser Only on Mobile */}
                    <div className="border-l-2 border-[#C83223] bg-[#141414]/[0.04] py-1.5 pr-2.5 pl-3">
                      <p className="font-mono-tech text-[9.5px] leading-snug font-medium text-[#141414]/80">
                        {t.guide.load.mobileTip}
                      </p>
                    </div>

                    {/* Alternative Option: Quick Link (Pure Editorial Hairline, no card box) */}
                    <div className="border-t border-dashed border-[#141414]/25 pt-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-mono-tech text-[8.5px] font-bold tracking-[0.16em] text-[#57524A] uppercase">
                          {t.guide.load.linkBadge}
                        </p>
                        <span className="font-mono-tech text-[8.5px] text-[#57524A]">
                          boxd.it / username
                        </span>
                      </div>
                      <h4 className="mt-0.5 text-xs font-extrabold text-[#141414]">
                        {t.guide.load.linkTitle}
                      </h4>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#57524A]">
                        {t.guide.load.linkDesc}
                      </p>
                    </div>
                  </motion.div>
                )}

                {tab === "controls" && (
                  <motion.div
                    key="print-controls"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    <InkControlsDiagram />

                    {/* Swiss Print 2×2 Grid — divided cleanly by black ink hairlines only */}
                    <div className="grid grid-cols-1 divide-y divide-[#141414]/16 sm:grid-cols-2 sm:divide-y-0">
                      {t.guide.controls.items.map((item, idx) => (
                        <div
                          key={idx}
                          className={`py-2.5 ${
                            idx % 2 === 0
                              ? "sm:border-r sm:border-[#141414]/16 sm:pr-4"
                              : "sm:pl-4"
                          } ${idx < 2 ? "sm:border-b sm:border-[#141414]/16" : ""}`}
                        >
                          <div className="flex items-baseline gap-2">
                            <span className="font-display text-lg leading-none text-[#C83223]">
                              0{idx + 1}
                            </span>
                            <h4 className="text-xs font-extrabold text-[#141414]">
                              {item.title}
                            </h4>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#57524A]">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {tab === "export" && (
                  <motion.div
                    key="print-export"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3"
                  >
                    <PrintSpecimenHeader />

                    {/* Roman-numeral editorial rows — zero rounded icon boxes */}
                    <div className="divide-y divide-[#141414]/16">
                      {[
                        {
                          title: t.guide.export.saveTitle,
                          desc: t.guide.export.saveDesc,
                        },
                        {
                          title: t.guide.export.cardTitle,
                          desc: t.guide.export.cardDesc,
                        },
                        {
                          title: t.guide.export.privacyTitle,
                          desc: t.guide.export.privacyDesc,
                        },
                      ].map(({ title, desc }, idx) => (
                        <div key={idx} className="flex items-baseline gap-3.5 py-2.5">
                          <span className="font-display w-6 shrink-0 text-xl leading-none text-[#C83223] italic">
                            {roman[idx]}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-extrabold text-[#141414] sm:text-[13px]">
                              {title}
                            </h4>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#57524A]">
                              {desc}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Printed Page Footer Bar */}
          <div className="mt-auto flex shrink-0 items-center justify-between border-t border-[#141414]/18 px-4 py-2 sm:px-6">
            <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#57524A] uppercase">
              PROJECTION BOOTH · REEL YEAR
            </span>
            <span className="font-mono-tech text-[8px] font-bold tracking-[0.18em] text-[#141414]/60 uppercase">
              ESC TO CLOSE
            </span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
