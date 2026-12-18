"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";

function TmdbBadge({ className = "h-3.5" }: { className?: string }) {
  return (
    <a
      href="https://www.themoviedb.org/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="The Movie Database (TMDB)"
      className="inline-flex shrink-0 items-center transition-opacity hover:opacity-100 opacity-85"
    >
      <svg
        viewBox="0 0 116 20"
        className={className}
        role="img"
        aria-label="TMDB"
      >
        <defs>
          <linearGradient id="tmdb-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#90cea1" />
            <stop offset="100%" stopColor="#01b4e4" />
          </linearGradient>
        </defs>
        <text
          x="0"
          y="15"
          fill="url(#tmdb-grad)"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fontWeight="800"
          fontSize="14.5"
          letterSpacing="1.6"
        >
          TMDB
        </text>
        <rect x="52" y="5" width="60" height="10" rx="5" fill="url(#tmdb-grad)" />
      </svg>
    </a>
  );
}

interface AttributionFooterProps {
  variant?: "compact" | "full";
}

export function AttributionFooter({ variant = "compact" }: AttributionFooterProps) {
  const { t } = useI18n();
  if (variant === "compact") {
    return (
      <footer className="relative z-10 mb-5 flex w-full max-w-5xl shrink-0 flex-col items-center justify-between gap-1.5 border-t border-[#F2ECE1]/10 pt-2.5 text-center sm:flex-row sm:text-left lg:mb-0">
        <p className="text-[9.5px] leading-snug text-[#F2ECE1]/48 sm:text-[10.5px]">
          {t.legal.unofficial}{" "}
          <span className="hidden text-[#F2ECE1]/35 md:inline">· {t.legal.privacy}</span>
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
          <TmdbBadge className="h-3" />
          <p className="text-[9px] leading-snug text-[#F2ECE1]/42 sm:text-[10px]">
            {t.legal.tmdbNotice}
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-8 border-t border-[#F2ECE1]/12 pt-5 pb-4">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="font-mono-tech text-[10px] tracking-[0.18em] text-[#F2ECE1]/55 uppercase">
            {t.legal.unofficial}
          </p>
          <p className="text-[11px] text-[#F2ECE1]/42">{t.legal.privacy}</p>
        </div>
        <div className="flex items-center gap-2.5">
          <TmdbBadge className="h-3.5" />
          <p className="max-w-xs text-[10px] leading-snug text-[#F2ECE1]/45">
            {t.legal.tmdbNotice}
          </p>
        </div>
      </div>
    </footer>
  );
}
