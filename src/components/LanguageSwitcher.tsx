"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { proxyImg } from "@/lib/image-proxy";

function LocaleFlag({
  iso2,
  label,
  size = "sm",
}: {
  iso2: string;
  label: string;
  size?: "sm" | "md";
}) {
  const width = size === "md" ? "w80" : "w40";
  const src =
    proxyImg(`https://flagcdn.com/${width}/${iso2}.png`) ??
    `https://flagcdn.com/${width}/${iso2}.png`;
  const dims =
    size === "md"
      ? "h-[20px] w-[28px] rounded-[3px]"
      : "h-[15px] w-[22px] rounded-[2.5px]";
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden border border-[#F2ECE1]/25 bg-[#1b1e25] shadow-xs ${dims}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={label}
        draggable={false}
        decoding="async"
        className="h-full w-full object-cover"
      />
    </span>
  );
}

export function LanguageSwitcher() {
  const { locale, meta, locales, t, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setHoveredCode(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setHoveredCode(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const previewMeta =
    locales.find((item) => item.code === hoveredCode) ?? meta;

  return (
    <div ref={rootRef} className="relative">
      {/* Compact flag-only trigger button */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => {
          setOpen((o) => {
            if (o) setHoveredCode(null);
            return !o;
          });
        }}
        aria-label={`${t.nav.language}: ${meta.nativeName}`}
        aria-expanded={open}
        title={meta.nativeName}
        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 transition-colors ${
          open
            ? "border-[#FF8000] bg-[#1b1e25] text-[#F2ECE1]"
            : "border-[#F2ECE1]/16 bg-[#16181d]/90 text-[#F2ECE1]/85 hover:border-[#F2ECE1]/40"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={meta.code}
            initial={{ rotateY: -90, opacity: 0, scale: 0.85 }}
            animate={{ rotateY: 0, opacity: 1, scale: 1 }}
            exit={{ rotateY: 90, opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center"
          >
            <LocaleFlag iso2={meta.flagIso2} label={meta.nativeName} size="sm" />
          </motion.span>
        </AnimatePresence>
        <ChevronDown
          className={`h-3 w-3 text-[#F2ECE1]/55 transition-transform duration-200 ${
            open ? "rotate-180 text-[#FF8000]" : ""
          }`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 z-[70] mt-2 w-[184px] overflow-hidden rounded-2xl border border-[#F2ECE1]/18 bg-[#12141a] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
          >
            {/* 3×3 Flag-Only Grid with Sliding Spring Highlight */}
            <div
              className="grid grid-cols-3 gap-1.5"
              onMouseLeave={() => setHoveredCode(null)}
            >
              {locales.map((item, idx) => {
                const active = item.code === locale;
                const isHovered = hoveredCode === item.code;
                return (
                  <motion.button
                    key={item.code}
                    type="button"
                    initial={{ opacity: 0, scale: 0.84, y: 4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{
                      delay: idx * 0.018,
                      type: "spring",
                      stiffness: 480,
                      damping: 30,
                    }}
                    whileTap={{ scale: 0.9 }}
                    onMouseEnter={() => setHoveredCode(item.code)}
                    onFocus={() => setHoveredCode(item.code)}
                    onClick={() => {
                      setLocale(item.code);
                      setOpen(false);
                      setHoveredCode(null);
                    }}
                    aria-label={item.nativeName}
                    aria-pressed={active}
                    title={item.nativeName}
                    className={`relative flex h-11 items-center justify-center rounded-xl transition-colors focus:outline-none ${
                      active
                        ? "ring-1 ring-[#FF8000] bg-[#FF8000]/14"
                        : "bg-transparent"
                    }`}
                  >
                    {/* Smooth sliding spring highlight following pointer/focus */}
                    {isHovered && (
                      <motion.span
                        layoutId={`lang-hover-${uid}`}
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 34,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-xl border border-[#F2ECE1]/20 bg-[#F2ECE1]/10"
                      />
                    )}

                    {/* Flag icon with gentle lift on hover */}
                    <motion.span
                      animate={{
                        scale: isHovered ? 1.14 : active ? 1.05 : 1,
                        y: isHovered ? -1 : 0,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 26,
                      }}
                      className="relative z-10 inline-flex items-center justify-center"
                    >
                      <LocaleFlag
                        iso2={item.flagIso2}
                        label={item.nativeName}
                        size="md"
                      />
                    </motion.span>

                    {/* Active subtle indicator dot */}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 left-1/2 z-10 h-1 w-1 -translate-x-1/2 rounded-full bg-[#FF8000]"
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Minimal 1-line animated language preview footer */}
            <div className="mt-1.5 flex h-6 items-center justify-center overflow-hidden border-t border-[#F2ECE1]/10 pt-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={previewMeta.code}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className={`font-mono-tech truncate text-[10px] font-semibold tracking-[0.06em] ${
                    previewMeta.code === locale
                      ? "text-[#FF8000]"
                      : "text-[#F2ECE1]/80"
                  }`}
                >
                  {previewMeta.nativeName}
                </motion.span>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
