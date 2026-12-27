"use client";

import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Upload } from "lucide-react";
import type { RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import { formatDateShort } from "@/lib/stats";
import { TicketCard } from "./TicketCard";

interface PartialReelNoticeProps {
  payload: RecapPayload;
  onUploadFile: (file: File) => void;
  onContinue: () => void;
}

export function PartialReelNotice({
  payload,
  onUploadFile,
  onContinue,
}: PartialReelNoticeProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t: dict, locale } = useI18n();
  const isWideScript =
    locale === "th" || locale === "zh" || locale === "ja" || locale === "ko";
  const t = dict.partial;

  const handleFile = (file: File | undefined) => {
    if (file) onUploadFile(file);
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center px-5 py-10">
      <div className="sprocket-rail-y pointer-events-none fixed inset-y-0 left-3 hidden opacity-40 lg:block" />
      <div className="sprocket-rail-y pointer-events-none fixed inset-y-0 right-3 hidden opacity-40 lg:block" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl"
      >
        {/* Projection Booth Reel-Change Notice Header */}
        <p className="font-mono-tech mb-2.5 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-[#FF8000] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#FF8000]" />
          {t.eyebrow}
        </p>
        <h1
          className={`font-display text-[#F2ECE1] ${
            isWideScript
              ? "text-3xl leading-[1.24] sm:text-5xl"
              : "text-5xl leading-[0.96] sm:text-6xl"
          }`}
        >
          {t.titleA}{" "}
          <span className={`text-[#FF8000] ${isWideScript ? "font-semibold" : "italic"}`}>
            {t.titleB}
          </span>
        </h1>
        <p className="mt-3.5 max-w-xl text-sm leading-relaxed text-[#F2ECE1]/68">
          {t.body}
        </p>

        {/* Architectural Hairline-Divided Spec Strip (no generic SaaS rounded cards) */}
        <div className="mt-6 grid grid-cols-2 divide-x divide-[#F2ECE1]/14 border-y border-[#F2ECE1]/18 py-3.5">
          <div className="pr-4">
            <p className="font-mono-tech text-[9.5px] tracking-[0.18em] text-[#F2ECE1]/48 uppercase">
              {t.loadedLabel}
            </p>
            <p className="font-display mt-1 text-3xl leading-none text-[#F2ECE1] sm:text-4xl">
              {payload.entries.length}{" "}
              <span className="font-mono-tech text-xs font-semibold text-[#FF8000]">
                {payload.entries.length === 1
                  ? dict.story.units.film
                  : dict.story.units.films}
              </span>
            </p>
          </div>
          <div className="pl-4 sm:pl-6">
            <p className="font-mono-tech text-[9.5px] tracking-[0.18em] text-[#F2ECE1]/48 uppercase">
              {t.rangeLabel}
            </p>
            <p className="font-mono-tech mt-2 text-xs font-semibold text-[#F2ECE1]/85 sm:text-sm">
              {payload.feedRange
                ? `${formatDateShort(payload.feedRange.from)} → ${formatDateShort(
                    payload.feedRange.to
                  )}`
                : "—"}
            </p>
          </div>
        </div>

        {/* Cream Archival Print Ticket for Full-Year ZIP Upload */}
        <TicketCard
          className="mt-6"
          headerLeft="REEL CHANGE · FULL ARCHIVE"
          stampText="FULL YEAR"
          showBarcode
          year={payload.year}
        >
          <div className="p-5 sm:p-6">
            {/* Editorial Serif-Numbered Steps divided by black ink hairlines */}
            <ol className="mb-4 divide-y divide-[#141414]/14 border-y border-[#141414]/22">
              {[t.step1, t.step2, t.step3].map((step, i) => (
                <li key={i} className="flex items-baseline gap-3 py-2 text-sm text-[#141414]">
                  <span className="font-display w-5 shrink-0 text-xl leading-none text-[#C83223]">
                    0{i + 1}
                  </span>
                  <span className="text-xs leading-snug font-medium sm:text-sm">{step}</span>
                </li>
              ))}
            </ol>

            {/* Sharp Archival Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-[4px] border border-dashed px-5 py-6 text-center transition-colors ${
                isDragging
                  ? "border-[#C83223] bg-[#C83223]/8"
                  : "border-[#141414]/35 bg-[#141414]/[0.03] hover:border-[#141414] hover:bg-[#141414]/[0.06]"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,.csv"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-[3px] bg-[#141414] text-[#F2ECE1]">
                <Upload className="h-4 w-4" />
              </div>
              <p className="text-sm font-extrabold text-[#141414]">{t.dropTitle}</p>
              <p className="font-mono-tech mt-1 text-[10px] tracking-[0.1em] text-[#57524A]">
                {t.dropSub}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <a
                href="https://letterboxd.com/settings/data/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-[3px] bg-[#141414] px-3 py-1.5 text-[11px] font-bold text-[#F2ECE1] transition-colors hover:bg-[#C83223]"
              >
                {t.openExport}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <span className="font-mono-tech text-[9px] tracking-[0.14em] text-[#57524A] uppercase">
                100% LOCAL · IN BROWSER
              </span>
            </div>
          </div>
        </TicketCard>

        <button
          type="button"
          onClick={onContinue}
          className="group mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#F2ECE1]/70 transition-colors hover:text-[#F2ECE1]"
        >
          {t.continuePartial} ({payload.entries.length})
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      </motion.div>
    </main>
  );
}
