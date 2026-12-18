"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { proxyImg } from "@/lib/image-proxy";

function LocaleFlag({ iso2, label }: { iso2: string; label: string }) {
  const src =
    proxyImg(`https://flagcdn.com/w40/${iso2}.png`) ??
    `https://flagcdn.com/w40/${iso2}.png`;
  return (
    <span className="relative inline-block h-[14px] w-[20px] shrink-0 overflow-hidden rounded-[2px] border border-[#F2ECE1]/25 bg-[#1b1e25]">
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
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <motion.button
        type="button"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpen((o) => !o)}
        aria-label={t.nav.language}
        aria-expanded={open}
        className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold transition-colors ${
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
            <LocaleFlag iso2={meta.flagIso2} label={meta.nativeName} />
          </motion.span>
        </AnimatePresence>
        <span className="font-mono-tech hidden text-[10px] tracking-[0.12em] uppercase sm:inline">
          {meta.code}
        </span>
        <ChevronDown
          className={`h-3 w-3 text-[#F2ECE1]/55 transition-transform duration-200 ${
            open ? "rotate-180 text-[#FF8000]" : ""
          }`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 z-[70] mt-2 w-52 overflow-hidden rounded-xl border border-[#F2ECE1]/20 bg-[#12141a] p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.92)]"
          >
            <div className="font-mono-tech mb-1 flex items-center justify-between border-b border-[#F2ECE1]/10 px-2.5 py-1 text-[8.5px] tracking-[0.2em] text-[#F2ECE1]/45 uppercase">
              <span>{t.nav.language}</span>
              <span className="text-[#FF8000]">9 REELS</span>
            </div>
            <div className="grid grid-cols-1 gap-0.5">
              {locales.map((item, idx) => {
                const active = item.code === locale;
                return (
                  <motion.button
                    key={item.code}
                    type="button"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.018, duration: 0.16 }}
                    onClick={() => {
                      setLocale(item.code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      active
                        ? "bg-[#FF8000]/18 font-bold text-[#F2ECE1]"
                        : "text-[#F2ECE1]/80 hover:bg-[#F2ECE1]/10 hover:text-[#F2ECE1]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <LocaleFlag iso2={item.flagIso2} label={item.nativeName} />
                      <span>{item.nativeName}</span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 text-[#FF8000]" />}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
