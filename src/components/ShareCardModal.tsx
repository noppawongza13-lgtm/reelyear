"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  canNativeSharePng,
  downloadPngDataUrl,
  exportNodeToPng,
  shareOrDownloadPngDataUrl,
} from "@/lib/export-png";
import { Download, X, Ticket, Film, Share2 } from "lucide-react";
import type { ComputedStats, RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import { TicketBarcode } from "./TicketCard";
import { PosterThumb } from "./PosterThumb";
import { CountryFlag } from "./CountryPassportArt";

interface ShareCardModalProps {
  payload: RecapPayload;
  stats: ComputedStats;
  onClose: () => void;
}

const SPROCKET_COUNT = 15;

const SHORT_COUNTRY_NAMES: Record<string, string> = {
  "united states": "USA",
  "united kingdom": "UK",
  "united arab emirates": "UAE",
  "czech republic": "Czechia",
  "new zealand": "New Zealand",
  "south korea": "South Korea",
  "south africa": "South Africa",
  "soviet union": "USSR",
};

function formatCardCountry(name: string): string {
  return SHORT_COUNTRY_NAMES[name.trim().toLowerCase()] ?? name;
}

export function ShareCardModal({ payload, stats, onClose }: ShareCardModalProps) {
  const { t: en, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const [template, setTemplate] = useState<"ticket" | "film">("ticket");
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [supportsNativeShare] = useState(() => canNativeSharePng());
  const [stageHeight, setStageHeight] = useState<number | "auto">("auto");
  const cardRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Measure the active card height smoothly so the outer dark modal box glides
  // smoothly between Ticket Stub and 35mm Film Strip heights without snapping.
  useEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const update = () => {
      const h = el.offsetHeight;
      if (h > 0) setStageHeight((prev) => (prev === h ? prev : h));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [template]);

  const handleDownload = async () => {
    if (!cardRef.current || downloading || sharing) return;
    setDownloading(true);
    try {
      const isNarrow = typeof window !== "undefined" && window.innerWidth < 640;
      const dataUrl = await exportNodeToPng(cardRef.current, {
        pixelRatio: isNarrow ? 2.5 : 3,
      });
      downloadPngDataUrl(
        dataUrl,
        `reel-${payload.year}-${payload.profile.username}-${template}.png`
      );
    } catch {
      // Silently ignore export failure
    } finally {
      setDownloading(false);
    }
  };

  const handleNativeShare = async () => {
    if (!cardRef.current || downloading || sharing) return;
    setSharing(true);
    try {
      const isNarrow = typeof window !== "undefined" && window.innerWidth < 640;
      const dataUrl = await exportNodeToPng(cardRef.current, {
        pixelRatio: isNarrow ? 2.5 : 3,
      });
      await shareOrDownloadPngDataUrl(
        dataUrl,
        `reel-${payload.year}-${payload.profile.username}-${template}.png`,
        `REEL ${payload.year} · @${payload.profile.username}`
      );
    } catch {
      // Silently ignore export/share failure
    } finally {
      setSharing(false);
    }
  };

  const fiveCount = stats.ratingBuckets.find((b) => b.key === "5.0")?.count ?? 0;

  const top4Items =
    payload.profile.favorites.length > 0
      ? payload.profile.favorites.slice(0, 4).map((f, idx) => ({
          key: `fav-${idx}-${f.title}`,
          title: f.title,
          year: f.year ?? null,
          posterUrl: f.posterUrl ?? null,
        }))
      : stats.top4OfYear.slice(0, 4).map((f) => ({
          key: f.id,
          title: f.title,
          year: f.year,
          posterUrl: f.posterUrl ?? null,
        }));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[96dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#121318] p-4 shadow-2xl sm:p-6"
      >
        {/* Modal Header */}
        <div className="mb-3 flex shrink-0 items-center justify-between">
          <div>
            <h3
              className={`font-display text-[#F2ECE1] ${
                isWideScript ? "text-2xl leading-snug" : "text-3xl leading-none"
              }`}
            >
              {en.exportModal.title}
            </h3>
            <p className="mt-1 text-xs text-[#F2ECE1]/55">{en.exportModal.sub}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={en.exportModal.close}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#F2ECE1]/15 text-[#F2ECE1]/70 hover:text-[#F2ECE1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Spring-Sliding Template Switcher */}
        <div className="relative mb-4 grid shrink-0 grid-cols-2 rounded-xl bg-[#0E0F12] p-1">
          {(
            [
              { id: "ticket", label: en.exportModal.styleTicket, Icon: Ticket },
              { id: "film", label: en.exportModal.styleFilm, Icon: Film },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = template === id;
            return (
              <motion.button
                key={id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setTemplate(id)}
                className={`relative z-10 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  active
                    ? "text-[#141414]"
                    : "text-[#F2ECE1]/60 hover:text-[#F2ECE1]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="export-tab-pill"
                    transition={{ type: "spring", stiffness: 300, damping: 28 }}
                    className={`absolute inset-0 -z-10 rounded-lg shadow-sm ${
                      id === "ticket" ? "bg-[#F2ECE1]" : "bg-[#FF8000]"
                    }`}
                  />
                )}
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Smoothly height-animated outer preview stage — card stays stationary & centered */}
        <motion.div
          initial={false}
          animate={{ height: stageHeight }}
          transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
          className="scroll-area scroll-dark relative min-h-0 shrink overflow-x-hidden"
        >
          <div ref={measureRef} className="relative flex w-full justify-center py-1">
            <AnimatePresence mode="popLayout" initial={false}>
              {template === "ticket" ? (
                /* ================================================================ */
                /* 1. BREATHABLE VINTAGE CINEMA TICKET STUB                         */
                /* ================================================================ */
                <motion.div
                  key="card-ticket"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="shrink-0"
                >
                <div
                  ref={cardRef}
                  className="relative flex w-[356px] shrink-0 flex-col overflow-hidden rounded-2xl bg-[#0E0F12] p-3 shadow-2xl"
                >
              <div className="ticket-paper relative flex flex-col overflow-hidden rounded-xl text-[#141414] shadow-[0_18px_48px_rgba(0,0,0,0.55)]">
                {/* Clean Vintage Top Header Strip */}
                <div className="flex items-center justify-between border-b border-[#141414]/15 px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#D93829]" />
                    <span className="font-mono-tech text-[9px] font-bold tracking-[0.22em] text-[#141414]">
                      ADMIT ONE · {payload.year}
                    </span>
                  </div>
                  <span className="cinema-stamp font-mono-tech rounded bg-[#F2ECE1] px-2 py-0.5 text-[8px] font-bold tracking-[0.2em] -rotate-3">
                    REEL {payload.year}
                  </span>
                </div>

                {/* Main Ticket Body */}
                <div className="px-4 pt-4 pb-4">
                  {/* Hero Count (refined slightly smaller so posters shine) */}
                  <div className="text-center">
                    <p className="font-mono-tech text-[9px] font-semibold tracking-[0.22em] text-[#57524A]">
                      @{payload.profile.username.toUpperCase()}
                    </p>
                    <p className="font-display mt-1 text-[4.1rem] leading-[0.86] text-[#141414]">
                      {stats.totalFilms}
                    </p>
                    <p className="font-display mt-1 text-lg leading-none text-[#141414] italic">
                      films watched in {payload.year}
                    </p>
                  </div>

                  {/* Clean 2×2 Editorial Stat Grid */}
                  <div className="mt-4 grid grid-cols-2 border-y border-[#141414]/15 px-1">
                    <div className="border-r border-b border-[#141414]/12 py-2.5 pr-3">
                      <p className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] text-[#57524A]">
                        AVG RATING
                      </p>
                      <p className="font-display mt-1 text-xl leading-none text-[#141414]">
                        {stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—"}
                        <span className="font-mono-tech ml-1.5 text-[9px] font-normal text-[#57524A]">
                          ({fiveCount} × 5★)
                        </span>
                      </p>
                    </div>

                    <div className="border-b border-[#141414]/12 py-2.5 pl-4">
                      <p className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] text-[#57524A]">
                        REVIEWS
                      </p>
                      <p className="font-display mt-1 text-xl leading-none text-[#D93829]">
                        {stats.reviewCount}
                        <span className="font-mono-tech ml-1.5 text-[9px] font-normal text-[#57524A]">
                          {stats.totalHours > 0 ? `· ${stats.totalHours}h` : "written"}
                        </span>
                      </p>
                    </div>

                    <div className="border-r border-[#141414]/12 py-2.5 pr-3">
                      <p className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] text-[#57524A]">
                        TOP GENRE
                      </p>
                      <p className="font-display mt-1 truncate text-xl leading-none text-[#141414]">
                        {stats.topGenres[0]?.name ?? "—"}
                      </p>
                    </div>

                    <div className="py-2.5 pl-4">
                      <p className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] text-[#57524A]">
                        TOP COUNTRY
                      </p>
                      <div className="mt-1 flex items-center gap-1.5">
                        {stats.topCountries[0] && (
                          <CountryFlag
                            country={stats.topCountries[0].name}
                            className="h-3.5 w-5 rounded-[2px]"
                          />
                        )}
                        <p className="font-display truncate text-xl leading-none text-[#141414]">
                          {stats.topCountries[0]
                            ? formatCardCountry(stats.topCountries[0].name)
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Larger Top 4 Posters Gallery */}
                  {top4Items.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center justify-between px-0.5">
                        <span className="font-mono-tech text-[8px] font-bold tracking-[0.2em] text-[#57524A]">
                          {payload.profile.favorites.length > 0 ? "CURRENT TOP 4" : "TOP 4 OF 2026"}
                        </span>
                        <span className="font-mono-tech text-[8px] tracking-[0.16em] text-[#57524A]">
                          SEAT {String(stats.totalFilms).padStart(3, "0")}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {top4Items.map((film, i) => (
                          <PosterThumb
                            key={film.key}
                            title={film.title}
                            year={film.year}
                            posterUrl={film.posterUrl}
                            index={i}
                            className="rounded-[4px] border-[#141414]/20 shadow-sm"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Perforated Tear-Off Stub */}
                <div className="relative bg-[#eae2d3]">
                  <div className="border-t border-dashed border-[#141414]/30" />
                  <span className="pointer-events-none absolute -top-2.5 -left-2.5 h-5 w-5 rounded-full bg-[#0E0F12]" />
                  <span className="pointer-events-none absolute -top-2.5 -right-2.5 h-5 w-5 rounded-full bg-[#0E0F12]" />
                  <div className="flex items-center justify-between gap-4 px-5 py-3">
                    <TicketBarcode className="h-6 min-w-0 flex-1 opacity-90" />
                    <div className="shrink-0 text-right">
                      <p className="font-mono-tech text-[8px] font-bold tracking-[0.2em] text-[#141414]">
                        REEL {payload.year}
                      </p>
                      <p className="font-mono-tech text-[7px] tracking-[0.14em] text-[#57524A]">
                        LETTERBOXD RECAP
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </motion.div>
          ) : (
            /* ================================================================ */
            /* 2. SPACIOUS KODAK 35MM CELLULOID FILM STRIP                      */
            /* ================================================================ */
                <motion.div
                  key="card-film"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: "easeOut" }}
                  className="shrink-0"
                >
            <div
              ref={cardRef}
              className="relative flex w-[354px] shrink-0 overflow-hidden rounded-xl bg-[#08080a] text-[#F2ECE1] shadow-2xl"
            >
              {/* Left 35mm Sprocket Perforations + Kodak Amber Markings */}
              <div className="relative flex w-8 shrink-0 flex-col items-center justify-between border-r border-[#F2ECE1]/10 bg-[#0d0d11] py-3">
                {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
                  <span
                    key={`l-${i}`}
                    className="h-4 w-3 rounded-[2.5px] border border-[#F2ECE1]/14 bg-[#1c1d23]"
                  />
                ))}
                <span
                  className="font-mono-tech pointer-events-none absolute top-16 left-[1px] text-[6.5px] font-bold tracking-[0.2em] text-[#E6A23C]/80"
                  style={{ writingMode: "vertical-rl" }}
                >
                  KODAK 5219 · 500T
                </span>
                <span
                  className="font-mono-tech pointer-events-none absolute bottom-16 left-[1px] text-[6.5px] font-bold tracking-[0.2em] text-[#E6A23C]/80"
                  style={{ writingMode: "vertical-rl" }}
                >
                  ▸ REEL {payload.year}
                </span>
              </div>

              {/* 3 Generous Celluloid Exposure Frames */}
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 px-2.5 py-3">
                {/* FRAME 01A — Balanced Title & Hero Stat */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-4 py-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[8px] font-bold tracking-[0.22em] text-[#E6A23C]">
                      01A · {payload.year}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FF8000]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#00E054]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#40BCF4]" />
                    </div>
                  </div>

                  <h4 className="font-display mt-1.5 truncate text-[1.85rem] leading-none text-[#F2ECE1]">
                    {payload.profile.displayName}
                    <span className="italic text-[#FF8000]">’s {payload.year}</span>
                  </h4>

                  <div className="mt-3 flex items-baseline justify-between border-t border-[#F2ECE1]/10 pt-2.5">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[2.55rem] leading-[0.86] text-[#F2ECE1]">
                        {stats.totalFilms}
                      </span>
                      <span className="font-mono-tech text-[9px] tracking-[0.16em] text-[#00E054]">
                        FILMS
                      </span>
                    </div>
                    <span className="font-mono-tech text-[9px] text-[#F2ECE1]/70">
                      {stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—"} ·{" "}
                      {stats.reviewCount} REV
                    </span>
                  </div>
                </div>

                {/* FRAME 02A — Larger Visual Top 4 Poster Contact Strip */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-2.5 py-2.5">
                  <div className="mb-2 flex items-center justify-between px-0.5">
                    <span className="font-mono-tech text-[8px] font-bold tracking-[0.22em] text-[#E6A23C]">
                      02A · {payload.profile.favorites.length > 0 ? "TOP 4 FAVORITES" : "TOP 4"}
                    </span>
                    <span className="font-mono-tech text-[7.5px] text-[#F2ECE1]/45">35MM</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {top4Items.map((film, i) => (
                      <PosterThumb
                        key={film.key}
                        title={film.title}
                        year={film.year}
                        posterUrl={film.posterUrl}
                        index={i}
                        className="rounded-[3px] border-[#F2ECE1]/20"
                      />
                    ))}
                  </div>
                </div>

                {/* FRAME 03A — Clean Uniform-Scale 2×2 Signature Readout */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-4 py-3">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono-tech text-[8px] font-bold tracking-[0.22em] text-[#E6A23C]">
                      03A · SIGNATURE
                    </span>
                    <span className="font-mono-tech text-[8px] text-[#F2ECE1]/45">
                      @{payload.profile.username.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                    <div>
                      <p className="font-mono-tech text-[7.5px] tracking-[0.16em] text-[#F2ECE1]/45">
                        5-STAR LOGS
                      </p>
                      <p className="font-display mt-0.5 text-[1.2rem] leading-tight text-[#FF8000]">
                        {fiveCount}{" "}
                        <span className="font-mono-tech text-[9px] text-[#F2ECE1]/50">films</span>
                      </p>
                    </div>

                    <div>
                      <p className="font-mono-tech text-[7.5px] tracking-[0.16em] text-[#F2ECE1]/45">
                        TOP GENRE
                      </p>
                      <p className="font-display mt-0.5 truncate text-[1.2rem] leading-tight text-[#F2ECE1]">
                        {stats.topGenres[0]?.name ?? "—"}
                      </p>
                    </div>

                    <div>
                      <p className="font-mono-tech text-[7.5px] tracking-[0.16em] text-[#F2ECE1]/45">
                        TOP COUNTRY
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        {stats.topCountries[0] && (
                          <CountryFlag
                            country={stats.topCountries[0].name}
                            className="h-3 w-4 rounded-[1px]"
                          />
                        )}
                        <p className="font-display truncate text-[1.2rem] leading-tight text-[#F2ECE1]">
                          {stats.topCountries[0]
                            ? formatCardCountry(stats.topCountries[0].name)
                            : "—"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="font-mono-tech text-[7.5px] tracking-[0.16em] text-[#F2ECE1]/45">
                        DIRECTOR
                      </p>
                      <p className="font-display mt-0.5 truncate text-[1.2rem] leading-tight text-[#00E054]">
                        {stats.topDirectors[0]?.name ?? "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 35mm Sprocket Perforations + Frame Numbers */}
              <div className="relative flex w-8 shrink-0 flex-col items-center justify-between border-l border-[#F2ECE1]/10 bg-[#0d0d11] py-3">
                {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
                  <span
                    key={`r-${i}`}
                    className="h-4 w-3 rounded-[2.5px] border border-[#F2ECE1]/14 bg-[#1c1d23]"
                  />
                ))}
                <span
                  className="font-mono-tech pointer-events-none absolute top-20 right-[1px] text-[6.5px] font-bold tracking-[0.2em] text-[#E6A23C]/80"
                  style={{ writingMode: "vertical-rl" }}
                >
                  24A · 25A · 26A
                </span>
                <span
                  className="font-mono-tech pointer-events-none absolute bottom-16 right-[1px] text-[6.5px] font-bold tracking-[0.2em] text-[#E6A23C]/80"
                  style={{ writingMode: "vertical-rl" }}
                >
                  LETTERBOXD
                </span>
              </div>
            </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <div className={`mt-4 grid shrink-0 gap-2.5 ${supportsNativeShare ? "grid-cols-2" : "grid-cols-1"}`}>
          {supportsNativeShare && (
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleNativeShare}
              disabled={downloading || sharing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF8000] px-4 py-3 text-sm font-bold text-[#0E0F12] transition-colors hover:bg-[#ff9933] disabled:opacity-60"
            >
              <Share2 className="h-4 w-4" />
              {sharing ? en.exportModal.downloading : en.story.shareCard}
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleDownload}
            disabled={downloading || sharing}
            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors disabled:opacity-60 ${
              supportsNativeShare
                ? "border border-[#F2ECE1]/18 bg-[#1B1E25] text-[#F2ECE1] hover:border-[#FF8000] hover:text-[#FF8000]"
                : "bg-[#FF8000] text-[#0E0F12] hover:bg-[#ff9933]"
            }`}
          >
            <Download className="h-4 w-4" />
            {downloading ? en.exportModal.downloading : en.exportModal.downloadBtn}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
