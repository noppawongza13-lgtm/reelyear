"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LOCALES, type Dictionary, type Locale, type LocaleMeta } from "./types";
import { en } from "./en";
import { th } from "./th";
import { zh } from "./zh";
import { ja } from "./ja";
import { ko } from "./ko";
import { es } from "./es";
import { fr } from "./fr";
import { ru } from "./ru";
import { pt } from "./pt";

const DICTIONARIES: Record<Locale, Dictionary> = {
  en,
  th,
  zh,
  ja,
  ko,
  es,
  fr,
  ru,
  pt,
};

const CJK_FONT_URLS: Partial<Record<Locale, string>> = {
  zh: "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;600;700&display=swap",
  ja: "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;600;700&family=Shippori+Mincho:wght@500;600;700&display=swap",
  ko: "https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&family=Noto+Sans+KR:wght@400;500;600;700&display=swap",
};

const STORAGE_KEY = "reel2026_locale";

const localeListeners = new Set<() => void>();

function subscribeLocale(cb: () => void): () => void {
  localeListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    localeListeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getLocaleSnapshot(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && saved in DICTIONARIES) return saved;
  } catch {
    // Ignore storage read errors
  }
  return "en";
}

function getServerLocaleSnapshot(): Locale {
  return "en";
}

interface I18nContextValue {
  locale: Locale;
  meta: LocaleMeta;
  locales: LocaleMeta[];
  t: Dictionary;
  setLocale: (next: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(
    subscribeLocale,
    getLocaleSnapshot,
    getServerLocaleSnapshot
  );
  const [reelFlash, setReelFlash] = useState<LocaleMeta | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    const fontHref = CJK_FONT_URLS[locale];
    if (fontHref) {
      const linkId = `reel-font-${locale}`;
      if (!document.getElementById(linkId)) {
        const link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        link.href = fontHref;
        document.head.appendChild(link);
      }
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (next === locale || !(next in DICTIONARIES)) return;
    const nextMeta = LOCALES.find((l) => l.code === next) ?? LOCALES[0];
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
    localeListeners.forEach((cb) => cb());
    setReelFlash(nextMeta);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setReelFlash(null), 540);
  }, [locale]);

  const meta = useMemo(
    () => LOCALES.find((l) => l.code === locale) ?? LOCALES[0],
    [locale]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      meta,
      locales: LOCALES,
      t: DICTIONARIES[locale] ?? en,
      setLocale,
    }),
    [locale, meta, setLocale]
  );

  return (
    <I18nContext.Provider value={value}>
      {children}

      {/* Brief 35mm projector shutter cue when switching language reel */}
      <AnimatePresence>
        {reelFlash && (
          <motion.div
            key={`lang-cue-${reelFlash.code}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center bg-[#0E0F12]/45"
            aria-hidden="true"
          >
            <motion.div
              initial={{ scale: 0.9, y: 10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 1.04, y: -8, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-2.5 rounded-full border border-[#FF8000]/40 bg-[#12141a]/95 px-4 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF8000]" />
              <span className="font-mono-tech text-[10px] font-bold tracking-[0.2em] text-[#F2ECE1] uppercase">
                {reelFlash.nativeName} · 35MM
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: "en",
      meta: LOCALES[0],
      locales: LOCALES,
      t: en,
      setLocale: () => {},
    };
  }
  return ctx;
}
