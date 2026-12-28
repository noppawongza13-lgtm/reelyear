"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  canNativeSharePng,
  downloadPngDataUrl,
  exportNodeToPng,
  shareOrDownloadPngDataUrl,
} from "@/lib/export-png";
import { Download, X, Ticket, Film, Share2, Clapperboard } from "lucide-react";
import type { ComputedStats, RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import {
  CRITIC_PERSONAS,
  SHORT_MONTHS,
  getPersonaKey,
} from "@/lib/i18n/recap-copy";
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
  const [template, setTemplate] = useState<"final" | "ticket" | "film">("final");
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [supportsNativeShare] = useState(() => canNativeSharePng());
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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
        `urmovies-${payload.year}-${payload.profile.username}-${template}.png`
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
        `urmovies-${payload.year}-${payload.profile.username}-${template}.png`,
        `URMOVIES ${payload.year} · @${payload.profile.username}`
      );
    } catch {
      // Silently ignore export/share failure
    } finally {
      setSharing(false);
    }
  };

  const fiveCount = stats.fiveStarFilms.length;
  const localizedPersona =
    CRITIC_PERSONAS[locale][getPersonaKey(stats.avgRating)];
  const shortMonths = SHORT_MONTHS[locale];
  const peakLabel =
    stats.peakMonths.length > 0
      ? stats.peakMonths
          .map((m) => shortMonths[m.monthIndex].toUpperCase())
          .join(" & ")
      : "—";
  const peakCount = stats.peakMonths[0]?.count ?? 0;
  const topCastNames = [
    stats.topActors[0]?.name,
    stats.topActresses[0]?.name,
  ].filter((n): n is string => Boolean(n));
  const theatricalCount =
    stats.theaterFilms.length > 0
      ? stats.theaterFilms.length
      : stats.currentYearReleases.length;
  const theatricalLabel =
    stats.theaterFilms.length > 0 ? "IN THEATERS" : `${payload.year} RELEASES`;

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
      transition={{ duration: 0.16 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-3 sm:p-5"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 6 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[96dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#F2ECE1]/15 bg-[#121318] p-4 shadow-2xl will-change-[transform,opacity] sm:p-6"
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
        <div className="relative mb-4 grid shrink-0 grid-cols-3 rounded-xl bg-[#0E0F12] p-1">
          {(
            [
              { id: "final", label: "Final Cut", Icon: Clapperboard },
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
                className={`relative z-10 flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-bold transition-colors sm:gap-1.5 sm:text-xs ${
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
                      id === "ticket"
                        ? "bg-[#F2ECE1]"
                        : id === "film"
                        ? "bg-[#FF8000]"
                        : "bg-[#00E054]"
                    }`}
                  />
                )}
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Fixed-aspect 9:16 preview stage (no ResizeObserver height jump on open) */}
        <div className="scroll-area scroll-dark relative min-h-0 shrink overflow-x-hidden">
          <div className="relative flex w-full justify-center py-1">
            <AnimatePresence mode="wait" initial={false}>
              {template === "ticket" ? (
                /* ================================================================ */
                /* 1. BREATHABLE VINTAGE CINEMA TICKET STUB                         */
                /* ================================================================ */
                <motion.div
                  key="card-ticket"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="flex w-full justify-center"
                >
                <div
                  ref={cardRef}
                  style={{
                    backgroundImage:
                      "radial-gradient(ellipse 85% 45% at 50% 18%, rgba(255,128,0,0.12) 0%, transparent 70%)",
                  }}
                  className="relative flex aspect-[9/16] w-full max-w-[336px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-[#0E0F12] px-3.5 py-6 shadow-2xl sm:max-w-[348px]"
                >
                  {/* IG Story Safe-Area Top Header */}
                  <div className="flex items-center justify-between px-1">
                    <span className="font-mono-tech text-[8px] font-bold tracking-[0.22em] text-[#F2ECE1]/45">
                      URMOVIES · 35MM
                    </span>
                    <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#FF8000]/80">
                      {payload.year} EDITION
                    </span>
                  </div>

                  <div className="ticket-paper relative flex flex-col overflow-hidden rounded-xl text-[#141414] shadow-[0_18px_48px_rgba(0,0,0,0.55)]">
                    {/* Top Program Header Strip */}
                    <div className="flex items-center justify-between border-b border-[#141414]/15 px-4 py-2.5">
                      <span className="font-mono-tech truncate text-[8.5px] font-bold tracking-[0.18em] text-[#141414]">
                        @{payload.profile.username.toUpperCase()} · {payload.year} PROGRAM
                      </span>
                      <span className="cinema-stamp font-mono-tech shrink-0 -rotate-3 rounded bg-[#F2ECE1] px-2 py-0.5 text-[8px] font-bold tracking-[0.18em]">
                        RECAP {payload.year}
                      </span>
                    </div>

                    {/* Main Final-Summary Ticket Body */}
                    <div className="px-4 pt-3.5 pb-3.5">
                      {/* Hero Count + Persona + On Screen Days */}
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-display text-[2.85rem] leading-[0.86] text-[#141414]">
                            {stats.totalFilms}{" "}
                            <span
                              className={`text-[#D93829] ${
                                isWideScript ? "text-2xl font-semibold" : "italic"
                              }`}
                            >
                              {en.story.units.films}
                            </span>
                          </p>
                          <p className="font-mono-tech mt-1 truncate text-[8.5px] font-semibold tracking-[0.12em] text-[#57524A] uppercase">
                            {localizedPersona.title} · ~{stats.avgPerWeek} {en.story.units.perWeek}
                          </p>
                        </div>
                        {stats.totalDays > 0 && (
                          <div className="shrink-0 text-right">
                            <p className="font-display text-xl leading-none text-[#141414]">
                              {stats.totalDays}d
                            </p>
                            <p className="font-mono-tech mt-0.5 text-[7px] tracking-[0.12em] text-[#57524A]">
                              ON SCREEN
                            </p>
                          </div>
                        )}
                      </div>

                      {/* 4-Column Ruled Box-Office Strip */}
                      <div className="mt-3 grid grid-cols-4 divide-x divide-[#141414]/14 border-y border-[#141414]/15 py-2">
                        {[
                          {
                            l: "AVG RATING",
                            v: stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—",
                            accent: "text-[#141414]",
                          },
                          {
                            l: "5★ LOGS",
                            v: `${fiveCount}`,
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
                          <div key={kpi.l} className={idx === 0 ? "pr-1.5" : "px-1.5"}>
                            <p className="font-mono-tech text-[7px] font-semibold tracking-[0.12em] text-[#57524A]">
                              {kpi.l}
                            </p>
                            <p
                              className={`font-display mt-0.5 whitespace-nowrap leading-none tabular-nums ${
                                kpi.v.length >= 6 ? "text-[15px]" : "text-lg"
                              } ${kpi.accent}`}
                            >
                              {kpi.v}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* 2×3 Signature Highlights Ledger */}
                      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            TOP GENRE
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#141414]">
                            {stats.topGenres[0] ? (
                              <>
                                {stats.topGenres[0].name}
                                <span className="font-mono-tech ml-1 text-[8.5px] font-normal text-[#57524A]">
                                  ({stats.topGenres[0].count})
                                </span>
                              </>
                            ) : (
                              "—"
                            )}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            TOP COUNTRY
                          </p>
                          <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                            {stats.topCountries[0] ? (
                              <>
                                <CountryFlag
                                  country={stats.topCountries[0].name}
                                  className="!h-[11px] !w-[16px] shrink-0 rounded-[1.5px]"
                                />
                                <span className="truncate text-[11.5px] font-bold text-[#141414]">
                                  {formatCardCountry(stats.topCountries[0].name)}
                                </span>
                              </>
                            ) : (
                              <span className="text-[11.5px] font-bold text-[#141414]">—</span>
                            )}
                          </div>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            TOP DIRECTOR
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#141414]">
                            {stats.topDirectors[0] ? (
                              <>
                                {stats.topDirectors[0].name}
                                <span className="font-mono-tech ml-1 text-[8.5px] font-normal text-[#57524A]">
                                  ({stats.topDirectors[0].count})
                                </span>
                              </>
                            ) : (
                              "—"
                            )}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            PEAK MONTH
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#141414]">
                            {peakLabel}
                            {peakCount > 0 && (
                              <span className="font-mono-tech ml-1 text-[8.5px] font-normal text-[#57524A]">
                                ({peakCount})
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            TOP CAST
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#141414]">
                            {topCastNames.length > 0 ? topCastNames.join(" · ") : "—"}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <p className="font-mono-tech text-[7px] font-semibold tracking-[0.14em] text-[#57524A]">
                            {theatricalLabel}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-bold text-[#141414]">
                            {theatricalCount > 0 ? `${theatricalCount} films` : "—"}
                            {stats.rewatches > 0 && (
                              <span className="font-mono-tech ml-1 text-[8.5px] font-normal text-[#57524A]">
                                · {stats.rewatches} replay
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      {/* Top 4 Posters Gallery */}
                      {top4Items.length > 0 && (
                        <div className="mt-3 border-t border-[#141414]/14 pt-2.5">
                          <div className="mb-1.5 flex items-center justify-between px-0.5">
                            <span className="font-mono-tech text-[7.5px] font-bold tracking-[0.18em] text-[#57524A]">
                              {payload.profile.favorites.length > 0
                                ? "CURRENT TOP 4"
                                : `TOP 4 OF ${payload.year}`}
                            </span>
                            <span className="font-mono-tech text-[7.5px] tracking-[0.14em] text-[#57524A]">
                              SEAT {String(stats.totalFilms).padStart(3, "0")}
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5">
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
                      <div className="flex items-center justify-between gap-4 px-4 py-2.5">
                        <TicketBarcode className="h-5 min-w-0 flex-1 opacity-90" />
                        <div className="shrink-0 text-right">
                          <p className="font-mono-tech text-[8px] font-bold tracking-[0.2em] text-[#141414]">
                            URMOVIES
                          </p>
                          <p className="font-mono-tech text-[7px] tracking-[0.14em] text-[#57524A]">
                            35MM · {payload.year} RECAP
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* IG Story Safe-Area Bottom Footer */}
                  <div className="flex items-center justify-between px-1">
                    <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#F2ECE1]/40">
                      @{payload.profile.username.toUpperCase()}
                    </span>
                    <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#F2ECE1]/35">
                      SCREENED IN {payload.year}
                    </span>
                  </div>
                </div>
            </motion.div>
          ) : template === "film" ? (
            /* ================================================================ */
            /* 2. SPACIOUS KODAK 35MM CELLULOID FILM STRIP                      */
            /* ================================================================ */
                <motion.div
                  key="card-film"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="flex w-full justify-center"
                >
            <div
              ref={cardRef}
              style={{
                backgroundImage:
                  "radial-gradient(ellipse 85% 45% at 50% 18%, rgba(255,128,0,0.12) 0%, transparent 70%)",
              }}
              className="relative flex aspect-[9/16] w-full max-w-[336px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-[#08080a] px-3 py-6 text-[#F2ECE1] shadow-2xl sm:max-w-[348px]"
            >
              {/* IG Story Safe-Area Top Header */}
              <div className="flex items-center justify-between px-1">
                <span className="font-mono-tech text-[8px] font-bold tracking-[0.22em] text-[#E6A23C]/75">
                  KODAK 5219 · 500T
                </span>
                <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#F2ECE1]/45">
                  URMOVIES · {payload.year}
                </span>
              </div>

              <div className="relative flex w-full overflow-hidden rounded-xl border border-[#F2ECE1]/12 bg-[#0a0a0d] shadow-2xl">
              {/* Left 35mm Sprocket Perforations + Kodak Amber Markings */}
              <div className="relative flex w-7 shrink-0 flex-col items-center justify-between border-r border-[#F2ECE1]/10 bg-[#0d0d11] py-2.5">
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
                  ▸ URMOVIES {payload.year}
                </span>
              </div>

              {/* 3 Generous Celluloid Exposure Frames — Full Final Summary */}
              <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 py-2.5">
                {/* FRAME 01A — Hero Summary + 4-Col KPI Strip */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-3.5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech truncate text-[7.5px] font-bold tracking-[0.18em] text-[#E6A23C]">
                      01A · @{payload.profile.username.toUpperCase()}
                    </span>
                    <span className="font-mono-tech shrink-0 rounded border border-[#E6A23C]/35 bg-[#E6A23C]/10 px-1.5 py-0.5 text-[7px] font-bold tracking-[0.14em] text-[#E6A23C]">
                      RECAP {payload.year}
                    </span>
                  </div>

                  <div className="mt-2 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-[2.35rem] leading-[0.86] text-[#F2ECE1]">
                        {stats.totalFilms}{" "}
                        <span
                          className={`text-[#FF8000] ${
                            isWideScript ? "text-xl font-semibold" : "italic"
                          }`}
                        >
                          {en.story.units.films}
                        </span>
                      </p>
                      <p className="font-mono-tech mt-1 truncate text-[8px] font-semibold tracking-[0.12em] text-[#F2ECE1]/55 uppercase">
                        {localizedPersona.title} · ~{stats.avgPerWeek} {en.story.units.perWeek}
                      </p>
                    </div>
                    {stats.totalDays > 0 && (
                      <div className="shrink-0 text-right">
                        <p className="font-display text-lg leading-none text-[#F2ECE1]">
                          {stats.totalDays}d
                        </p>
                        <p className="font-mono-tech mt-0.5 text-[6.5px] tracking-[0.12em] text-[#F2ECE1]/45">
                          ON SCREEN
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 divide-x divide-[#F2ECE1]/12 border-t border-[#F2ECE1]/12 pt-2">
                    {[
                      {
                        l: "AVG",
                        v: stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—",
                        accent: "text-[#F2ECE1]",
                      },
                      {
                        l: "5★ LOGS",
                        v: `${fiveCount}`,
                        accent: "text-[#FF8000]",
                      },
                      {
                        l: "REVIEWS",
                        v: `${stats.reviewCount}`,
                        accent: "text-[#FFD859]",
                      },
                      stats.totalMinutes > 0
                        ? {
                            l: "MINUTES",
                            v: stats.totalMinutes.toLocaleString(),
                            accent: "text-[#00E054]",
                          }
                        : {
                            l: "REWATCHES",
                            v: `${stats.rewatches}`,
                            accent: "text-[#00E054]",
                          },
                    ].map((kpi, idx) => (
                      <div key={kpi.l} className={idx === 0 ? "pr-1.5" : "px-1.5"}>
                        <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.12em] text-[#F2ECE1]/45">
                          {kpi.l}
                        </p>
                        <p
                          className={`font-display mt-0.5 whitespace-nowrap leading-none tabular-nums ${
                            kpi.v.length >= 6 ? "text-[13.5px]" : "text-base"
                          } ${kpi.accent}`}
                        >
                          {kpi.v}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* FRAME 02A — 2×3 Signature Highlights Ledger */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-3.5 py-2.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono-tech text-[7.5px] font-bold tracking-[0.2em] text-[#E6A23C]">
                      02A · SIGNATURE LEDGER
                    </span>
                    <span className="font-mono-tech text-[7px] text-[#F2ECE1]/45">35MM</span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        TOP GENRE
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#F2ECE1]">
                        {stats.topGenres[0] ? (
                          <>
                            {stats.topGenres[0].name}
                            <span className="font-mono-tech ml-1 text-[8px] font-normal text-[#F2ECE1]/50">
                              ({stats.topGenres[0].count})
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        TOP COUNTRY
                      </p>
                      <div className="mt-0.5 flex min-w-0 items-center gap-1.5">
                        {stats.topCountries[0] ? (
                          <>
                            <CountryFlag
                              country={stats.topCountries[0].name}
                              className="!h-[10px] !w-[15px] shrink-0 rounded-[1.5px]"
                            />
                            <span className="truncate text-[11px] font-bold text-[#F2ECE1]">
                              {formatCardCountry(stats.topCountries[0].name)}
                            </span>
                          </>
                        ) : (
                          <span className="text-[11px] font-bold text-[#F2ECE1]">—</span>
                        )}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        TOP DIRECTOR
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#00E054]">
                        {stats.topDirectors[0] ? (
                          <>
                            {stats.topDirectors[0].name}
                            <span className="font-mono-tech ml-1 text-[8px] font-normal text-[#F2ECE1]/50">
                              ({stats.topDirectors[0].count})
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        PEAK MONTH
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#FF8000]">
                        {peakLabel}
                        {peakCount > 0 && (
                          <span className="font-mono-tech ml-1 text-[8px] font-normal text-[#F2ECE1]/50">
                            ({peakCount})
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        TOP CAST
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#40BCF4]">
                        {topCastNames.length > 0 ? topCastNames.join(" · ") : "—"}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="font-mono-tech text-[6.5px] tracking-[0.14em] text-[#F2ECE1]/45">
                        {theatricalLabel}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-bold text-[#F2ECE1]">
                        {theatricalCount > 0 ? `${theatricalCount} films` : "—"}
                        {stats.rewatches > 0 && (
                          <span className="font-mono-tech ml-1 text-[8px] font-normal text-[#F2ECE1]/50">
                            · {stats.rewatches} replay
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* FRAME 03A — Top 4 Poster Contact Strip */}
                <div className="rounded-[6px] border border-[#F2ECE1]/14 bg-[#14151b] px-2.5 py-2.5">
                  <div className="mb-1.5 flex items-center justify-between px-0.5">
                    <span className="font-mono-tech text-[7.5px] font-bold tracking-[0.2em] text-[#E6A23C]">
                      03A · {payload.profile.favorites.length > 0 ? "CURRENT TOP 4" : `TOP 4 OF ${payload.year}`}
                    </span>
                    <span className="font-mono-tech text-[7px] text-[#F2ECE1]/45">
                      SEAT {String(stats.totalFilms).padStart(3, "0")}
                    </span>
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
              </div>

              {/* Right 35mm Sprocket Perforations + Frame Numbers */}
              <div className="relative flex w-7 shrink-0 flex-col items-center justify-between border-l border-[#F2ECE1]/10 bg-[#0d0d11] py-2.5">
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
                  URMOVIES · 35MM
                </span>
              </div>
              </div>

              {/* IG Story Safe-Area Bottom Footer */}
              <div className="flex items-center justify-between px-1">
                <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#F2ECE1]/40">
                  @{payload.profile.username.toUpperCase()}
                </span>
                <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#E6A23C]/65">
                  24 FPS · ARCHIVE
                </span>
              </div>
            </div>
                </motion.div>
              ) : (
                /* ================================================================ */
                /* 3. FINAL CUT — OFFICIAL SOUVENIR PROGRAM POSTER (9:16 IG STORY)  */
                /* ================================================================ */
                <motion.div
                  key="card-final"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="flex w-full justify-center"
                >
                  <div
                    ref={cardRef}
                    style={{
                      backgroundImage:
                        "radial-gradient(ellipse 80% 42% at 50% 15%, rgba(0,224,84,0.12) 0%, transparent 70%), radial-gradient(ellipse 75% 40% at 50% 85%, rgba(255,128,0,0.09) 0%, transparent 70%)",
                    }}
                    className="relative flex aspect-[9/16] w-full max-w-[336px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl bg-[#0E0F12] px-3.5 py-5 text-[#F2ECE1] shadow-2xl sm:max-w-[348px]"
                  >
                    {/* Editorial Final Cut Header */}
                    <div className="text-center">
                      <p className="font-mono-tech text-[7.5px] font-bold tracking-[0.22em] text-[#FF8000] uppercase">
                        {en.story.slides.finalEyebrow} · {payload.year}
                      </p>
                      <h4
                        className={`font-display mt-0.5 text-[#F2ECE1] ${
                          isWideScript ? "text-xl leading-snug" : "text-2xl leading-none"
                        }`}
                      >
                        {en.story.slides.finalTitle}
                      </h4>
                    </div>

                    {/* Cream Souvenir Program Ticket (Final Cut 2-Col Inspired) */}
                    <div className="ticket-paper relative flex flex-col overflow-hidden rounded-xl text-[#141414] shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
                      {/* Header Strip */}
                      <div className="flex items-center justify-between border-b border-[#141414]/15 px-3.5 py-2">
                        <span className="font-mono-tech truncate text-[7.5px] font-bold tracking-[0.16em] text-[#141414]">
                          @{payload.profile.username.toUpperCase()} · URMOVIES {payload.year}
                        </span>
                        <span className="cinema-stamp font-mono-tech shrink-0 -rotate-3 rounded bg-[#F2ECE1] px-1.5 py-0.5 text-[7px] font-bold tracking-[0.16em]">
                          RECAP {payload.year}
                        </span>
                      </div>

                      <div className="px-3.5 pt-2.5 pb-2.5">
                        {/* Top 2-Column Split: Left Hero + Right 2×2 Top 4 */}
                        <div className="flex items-stretch gap-3">
                          <div className="flex min-w-0 flex-1 flex-col justify-between">
                            <div>
                              <p className="font-display text-[2.35rem] leading-[0.86] text-[#141414]">
                                {stats.totalFilms}{" "}
                                <span
                                  className={`text-[#D93829] ${
                                    isWideScript ? "text-lg font-semibold" : "text-2xl italic"
                                  }`}
                                >
                                  {en.story.units.films}
                                </span>
                              </p>
                              <p className="font-mono-tech mt-1 truncate text-[7.5px] font-semibold tracking-[0.1em] text-[#57524A] uppercase">
                                {localizedPersona.title}
                              </p>
                            </div>

                            {/* Compact 2×2 KPIs */}
                            <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1.5 border-t border-[#141414]/15 pt-2">
                              <div>
                                <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.12em] text-[#57524A]">
                                  AVG RATING
                                </p>
                                <p className="font-display text-base leading-none text-[#141414]">
                                  {stats.avgRating !== null ? `${stats.avgRating.toFixed(2)}★` : "—"}
                                </p>
                              </div>
                              <div>
                                <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.12em] text-[#57524A]">
                                  5★ LOGS
                                </p>
                                <p className="font-display text-base leading-none text-[#d46900]">
                                  {fiveCount}
                                </p>
                              </div>
                              <div>
                                <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.12em] text-[#57524A]">
                                  REVIEWS
                                </p>
                                <p className="font-display text-base leading-none text-[#D93829]">
                                  {stats.reviewCount}
                                </p>
                              </div>
                              <div>
                                <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.12em] text-[#57524A]">
                                  {stats.totalMinutes > 0 ? "MINUTES" : "REWATCHES"}
                                </p>
                                <p className="font-display whitespace-nowrap text-base leading-none text-[#008c34] tabular-nums">
                                  {stats.totalMinutes > 0
                                    ? stats.totalMinutes.toLocaleString()
                                    : stats.rewatches}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Right 2×2 Top 4 Posters */}
                          {top4Items.length > 0 && (
                            <div className="w-[106px] shrink-0 border-l border-[#141414]/14 pl-2.5">
                              <p className="font-mono-tech mb-1 text-[6.5px] font-bold tracking-[0.16em] text-[#57524A]">
                                {payload.profile.favorites.length > 0
                                  ? "CURRENT TOP 4"
                                  : `TOP 4 · ${payload.year}`}
                              </p>
                              <div className="grid grid-cols-2 gap-1">
                                {top4Items.map((film, i) => (
                                  <PosterThumb
                                    key={film.key}
                                    title={film.title}
                                    year={film.year}
                                    posterUrl={film.posterUrl}
                                    index={i}
                                    className="rounded-[3px] border-[#141414]/20 shadow-xs"
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Bottom 2×3 Signature Ledger */}
                        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[#141414]/14 pt-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              TOP GENRE
                            </p>
                            <p className="truncate text-[10.5px] font-bold text-[#141414]">
                              {stats.topGenres[0]?.name ?? "—"}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              TOP COUNTRY
                            </p>
                            <div className="flex min-w-0 items-center gap-1">
                              {stats.topCountries[0] && (
                                <CountryFlag
                                  country={stats.topCountries[0].name}
                                  className="!h-[10px] !w-[14px] shrink-0 rounded-[1.5px]"
                                />
                              )}
                              <span className="truncate text-[10.5px] font-bold text-[#141414]">
                                {stats.topCountries[0]
                                  ? formatCardCountry(stats.topCountries[0].name)
                                  : "—"}
                              </span>
                            </div>
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              TOP DIRECTOR
                            </p>
                            <p className="truncate text-[10.5px] font-bold text-[#141414]">
                              {stats.topDirectors[0]?.name ?? "—"}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              PEAK MONTH
                            </p>
                            <p className="truncate text-[10.5px] font-bold text-[#141414]">
                              {peakLabel}
                              {peakCount > 0 ? ` (${peakCount})` : ""}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              TOP CAST
                            </p>
                            <p className="truncate text-[10.5px] font-bold text-[#141414]">
                              {topCastNames.length > 0 ? topCastNames.join(" · ") : "—"}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="font-mono-tech text-[6.5px] font-semibold tracking-[0.14em] text-[#57524A]">
                              {theatricalLabel}
                            </p>
                            <p className="truncate text-[10.5px] font-bold text-[#141414]">
                              {theatricalCount > 0 ? `${theatricalCount} films` : "—"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Perforated Tear-Off Stub */}
                      <div className="relative bg-[#eae2d3]">
                        <div className="border-t border-dashed border-[#141414]/30" />
                        <span className="pointer-events-none absolute -top-2 -left-2 h-4 w-4 rounded-full bg-[#0E0F12]" />
                        <span className="pointer-events-none absolute -top-2 -right-2 h-4 w-4 rounded-full bg-[#0E0F12]" />
                        <div className="flex items-center justify-between gap-3 px-3.5 py-2">
                          <TicketBarcode className="h-4 min-w-0 flex-1 opacity-90" />
                          <span className="font-mono-tech shrink-0 text-[7.5px] font-bold tracking-[0.18em] text-[#141414]">
                            URMOVIES · SEAT {String(stats.totalFilms).padStart(3, "0")}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* IG Story Safe-Area Bottom Footer */}
                    <div className="flex items-center justify-between px-1">
                      <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#F2ECE1]/45">
                        URMOVIES · 35MM
                      </span>
                      <span className="font-mono-tech text-[8px] tracking-[0.18em] text-[#00E054]/75">
                        FINAL CUT · {payload.year}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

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
