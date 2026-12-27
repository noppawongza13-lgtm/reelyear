"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig } from "framer-motion";
import type { FilmEntry, RecapPayload } from "@/types/recap";
import { useI18n } from "@/lib/i18n/context";
import { computeStats, filterEntriesByYear } from "@/lib/stats";
import { LandingView } from "@/components/LandingView";
import { FilmCountdown } from "@/components/FilmCountdown";

const WrappedStory = dynamic(
  () => import("@/components/WrappedStory").then((m) => m.WrappedStory),
  { ssr: false }
);
const DashboardView = dynamic(
  () => import("@/components/DashboardView").then((m) => m.DashboardView),
  { ssr: false }
);
const ShareCardModal = dynamic(
  () => import("@/components/ShareCardModal").then((m) => m.ShareCardModal),
  { ssr: false }
);
const PartialReelNotice = dynamic(
  () => import("@/components/PartialReelNotice").then((m) => m.PartialReelNotice),
  { ssr: false }
);

type ViewMode = "landing" | "loading" | "partial" | "story" | "dashboard";

interface TmdbResult {
  posterUrl: string | null;
  runtime: number | null;
  genres: string[];
  countries: string[];
  director: string | null;
  directorPhoto?: string | null;
  actors?: Array<{ name: string; photoUrl?: string | null }>;
  actresses?: Array<{ name: string; photoUrl?: string | null }>;
  isTheatrical?: boolean;
}

const TMDB_CACHE_KEY = "reel2026_tmdb_cache_v4";

function readTmdbCache(): Record<string, TmdbResult> {
  try {
    const raw = localStorage.getItem(TMDB_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TmdbResult>) : {};
  } catch {
    return {};
  }
}

function writeTmdbCache(data: Record<string, TmdbResult>) {
  try {
    localStorage.setItem(TMDB_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

async function enrichWithTmdb(
  entries: FilmEntry[],
  favorites: RecapPayload["profile"]["favorites"] = [],
  onProgress?: (done: number, total: number) => void
): Promise<{
  entries: FilmEntry[];
  favorites: RecapPayload["profile"]["favorites"];
  enabled: boolean;
}> {
  const cache = readTmdbCache();
  const missing: Array<{ title: string; year: number | null; tmdbId?: number | null }> = [];
  const seen = new Set<string>();

  for (const entry of entries) {
    const key = `${entry.title.trim().toLowerCase()}__${entry.year ?? ""}`;
    const hit = cache[key];
    // Re-fetch if uncached or if an earlier transient error left posterUrl null
    if ((!hit || !hit.posterUrl) && !seen.has(key)) {
      seen.add(key);
      missing.push({ title: entry.title, year: entry.year, tmdbId: entry.tmdbId ?? null });
    }
  }

  for (const fav of favorites) {
    if (!fav.title || fav.title === "Favorite Film") continue;
    const key = `${fav.title.trim().toLowerCase()}__${fav.year ?? ""}`;
    const hit = cache[key];
    if ((!hit || !hit.posterUrl) && !seen.has(key)) {
      seen.add(key);
      missing.push({ title: fav.title, year: fav.year ?? null });
    }
  }

  let enabled = Object.keys(cache).length > 0;

  // Chunk into smaller 40-film requests so mobile networks & tunnels never time out
  const chunkSize = 40;
  for (let i = 0; i < missing.length; i += chunkSize) {
    const chunk = missing.slice(i, i + chunkSize);
    try {
      const res = await fetch("/api/tmdb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ films: chunk }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          enabled: boolean;
          results: Record<string, TmdbResult>;
        };
        enabled = data.enabled;
        if (!data.enabled) break;
        if (data.results) {
          Object.assign(cache, data.results);
          writeTmdbCache(cache);
        }
      }
    } catch {
      // Continue with remaining chunks / cached results
    }
    onProgress?.(Math.min(i + chunk.length, missing.length), missing.length);
  }

  const enriched = entries.map((entry) => {
    const key = `${entry.title.trim().toLowerCase()}__${entry.year ?? ""}`;
    const hit = cache[key];
    if (!hit) return entry;
    return {
      ...entry,
      posterUrl: entry.posterUrl || hit.posterUrl,
      runtime: entry.runtime ?? hit.runtime,
      genres: entry.genres?.length ? entry.genres : hit.genres,
      countries: entry.countries?.length ? entry.countries : hit.countries,
      director: entry.director ?? hit.director,
      directorPhoto: entry.directorPhoto ?? hit.directorPhoto ?? null,
      actors: entry.actors?.some((a) => Boolean(a.photoUrl))
        ? entry.actors
        : hit.actors?.length
        ? hit.actors
        : entry.actors ?? [],
      actresses: entry.actresses?.some((a) => Boolean(a.photoUrl))
        ? entry.actresses
        : hit.actresses?.length
        ? hit.actresses
        : entry.actresses ?? [],
      isTheatrical: entry.isTheatrical ?? hit.isTheatrical ?? null,
    };
  });

  const enrichedFavorites = favorites.map((fav) => {
    const key = `${fav.title.trim().toLowerCase()}__${fav.year ?? ""}`;
    const hit = cache[key];
    return {
      ...fav,
      posterUrl: fav.posterUrl || hit?.posterUrl || null,
    };
  });

  return { entries: enriched, favorites: enrichedFavorites, enabled };
}

const emptySubscribe = () => () => {};
const getClientMaxCalendarYear = () => Math.max(2026, new Date().getFullYear());
const getServerMaxCalendarYear = () => 2026;

export default function HomePage() {
  const { t: en, recapYear, setRecapYear } = useI18n();
  const [view, setView] = useState<ViewMode>("landing");
  const [loadingText, setLoadingText] = useState<string>(en.loading.fetchingLink);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<RecapPayload | null>(null);
  const [scope, setScope] = useState<"year" | "all">("year");
  const [exportOpen, setExportOpen] = useState(false);
  const [allTimeProgress, setAllTimeProgress] = useState<{ done: number; total: number } | null>(null);
  const maxCalendarYear = useSyncExternalStore(
    emptySubscribe,
    getClientMaxCalendarYear,
    getServerMaxCalendarYear
  );
  const allTimeEnrichingRef = React.useRef(false);

  const landingYearOptions = useMemo(() => {
    const top = Math.max(2026, maxCalendarYear, recapYear);
    const list: number[] = [];
    for (let y = top; y >= 2020; y--) {
      list.push(y);
    }
    return list;
  }, [maxCalendarYear, recapYear]);

  const availableYears = useMemo(() => {
    if (!payload) return [];
    const set = new Set<number>();
    for (const e of payload.entries) {
      if (!e.watchedDate) continue;
      const y = Number(e.watchedDate.slice(0, 4));
      if (Number.isInteger(y) && y >= 1990 && y <= 2100) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [payload]);

  // Warm up the Story chunk silently during the 3-2-1 film countdown so transition is instant
  useEffect(() => {
    if (view === "loading") {
      void import("@/components/WrappedStory");
    }
  }, [view]);

  const handleChangeScope = async (nextScope: "year" | "all") => {
    setScope(nextScope);
    if (nextScope !== "all" || !payload || allTimeEnrichingRef.current) return;
    if (payload.source === "demo") return;

    // Enrich any non-2026 All Time films that haven't been fetched from TMDB yet
    const unenriched = payload.entries.filter((e) => !e.posterUrl && !e.genres?.length);
    if (unenriched.length === 0) return;

    allTimeEnrichingRef.current = true;
    const toFetch = unenriched.slice(0, 320);
    setAllTimeProgress({ done: 0, total: toFetch.length });
    try {
      const { entries: enrichedBatch, enabled } = await enrichWithTmdb(
        toFetch,
        [],
        (done, total) => setAllTimeProgress({ done, total })
      );
      if (enabled && enrichedBatch.length > 0) {
        const map = new Map(enrichedBatch.map((e) => [e.id, e]));
        setPayload((prev) =>
          prev
            ? {
                ...prev,
                entries: prev.entries.map((e) => map.get(e.id) ?? e),
                tmdbEnabled: true,
              }
            : prev
        );
      }
    } finally {
      allTimeEnrichingRef.current = false;
      setAllTimeProgress(null);
    }
  };

  const handleChangeYear = async (nextYear: number) => {
    if (!payload) return;
    setRecapYear(nextYear);
    setScope("year");
    setPayload((prev) => (prev ? { ...prev, year: nextYear } : prev));
    if (payload.source === "demo") return;

    const yearEntries = filterEntriesByYear(payload.entries, nextYear, "year");
    const unenriched = yearEntries.filter((e) => !e.posterUrl && !e.genres?.length);
    if (unenriched.length === 0) return;

    const fromStory = view === "story";
    if (fromStory) {
      setLoadingText(en.loading.enrichingTmdb);
      setView("loading");
    } else {
      setAllTimeProgress({ done: 0, total: unenriched.length });
    }

    try {
      const { entries: enrichedBatch, enabled } = await enrichWithTmdb(
        unenriched,
        [],
        (done, total) => {
          if (fromStory) {
            setLoadingText(`${en.loading.enrichingTmdb} (${done}/${total})`);
          } else {
            setAllTimeProgress({ done, total });
          }
        }
      );
      if (enabled && enrichedBatch.length > 0) {
        const map = new Map(enrichedBatch.map((e) => [e.id, e]));
        setPayload((prev) =>
          prev
            ? {
                ...prev,
                entries: prev.entries.map((e) => map.get(e.id) ?? e),
                tmdbEnabled: true,
              }
            : prev
        );
      }
    } finally {
      setAllTimeProgress(null);
      if (fromStory) setView("story");
    }
  };

  const scopedEntries = useMemo(() => {
    if (!payload) return [];
    return filterEntriesByYear(payload.entries, payload.year, scope);
  }, [payload, scope]);

  const stats = useMemo(() => {
    const label = payload
      ? payload.isPartial
        ? "Latest Logs"
        : scope === "all"
        ? "All Time"
        : String(payload.year)
      : String(recapYear);
    return computeStats(scopedEntries, label, {
      partial: Boolean(payload?.isPartial),
      targetYear: payload?.year ?? recapYear,
    });
  }, [scopedEntries, payload, scope, recapYear]);

  const handleSubmitLink = async (input: string) => {
    setError(null);
    setView("loading");
    setLoadingText(en.loading.fetchingLink);

    try {
      const res = await fetch("/api/letterboxd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, year: recapYear }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load that Letterboxd profile.");
      }

      const loaded = data as RecapPayload;
      setLoadingText(en.loading.enrichingTmdb);
      const { entries, favorites, enabled } = await enrichWithTmdb(
        loaded.entries,
        loaded.profile.favorites
      );

      setLoadingText(en.loading.finalizing);
      let activeYear = loaded.year;
      let yearEntries = filterEntriesByYear(entries, activeYear, "year");
      if (yearEntries.length === 0) {
        const detectedYears = Array.from(
          new Set(
            entries
              .map((e) => (e.watchedDate ? Number(e.watchedDate.slice(0, 4)) : NaN))
              .filter((y) => Number.isInteger(y) && y >= 1990 && y <= 2100)
          )
        ).sort((a, b) => b - a);
        if (detectedYears.length > 0) {
          activeYear = detectedYears[0];
          yearEntries = filterEntriesByYear(entries, activeYear, "year");
          setRecapYear(activeYear);
        }
      }
      const targetScope: "year" | "all" = yearEntries.length > 0 ? "year" : "all";
      setPayload({
        ...loaded,
        year: activeYear,
        profile: { ...loaded.profile, favorites },
        entries,
        tmdbEnabled: enabled,
      });
      setScope(targetScope);
      setTimeout(() => setView(loaded.isPartial ? "partial" : "story"), 500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong loading your link."
      );
      setView("landing");
    }
  };

  const handleUploadFile = async (file: File) => {
    setError(null);
    setView("loading");
    setLoadingText(en.loading.parsingZip);

    try {
      const { parseLetterboxdFile } = await import("@/lib/zip-parser");
      const loaded = await parseLetterboxdFile(file, recapYear);
      // Keep the display name / avatar we may already have from link mode
      if (payload && payload.profile.username === loaded.profile.username) {
        loaded.profile = {
          ...loaded.profile,
          displayName:
            loaded.profile.displayName === loaded.profile.username
              ? payload.profile.displayName
              : loaded.profile.displayName,
          avatarUrl: loaded.profile.avatarUrl ?? payload.profile.avatarUrl,
        };
      }
      let activeYear = recapYear;
      let yearEntries = filterEntriesByYear(loaded.entries, activeYear, "year");
      if (yearEntries.length === 0) {
        const detectedYears = Array.from(
          new Set(
            loaded.entries
              .map((e) => (e.watchedDate ? Number(e.watchedDate.slice(0, 4)) : NaN))
              .filter((y) => Number.isInteger(y) && y >= 1990 && y <= 2100)
          )
        ).sort((a, b) => b - a);
        if (detectedYears.length > 0) {
          activeYear = detectedYears[0];
          yearEntries = filterEntriesByYear(loaded.entries, activeYear, "year");
          setRecapYear(activeYear);
        }
      }
      const targetScope: "year" | "all" = yearEntries.length > 0 ? "year" : "all";

      setLoadingText(en.loading.enrichingTmdb);
      const entriesToEnrich =
        targetScope === "year" ? yearEntries : loaded.entries.slice(0, 220);
      const {
        entries: enrichedSubset,
        favorites,
        enabled,
      } = await enrichWithTmdb(entriesToEnrich, loaded.profile.favorites, (done, total) => {
        setLoadingText(`${en.loading.enrichingTmdb} (${done}/${total})`);
      });

      const enrichedMap = new Map(enrichedSubset.map((e) => [e.id, e]));
      const mergedEntries = loaded.entries.map((e) => enrichedMap.get(e.id) ?? e);

      setLoadingText(en.loading.finalizing);
      setPayload({
        ...loaded,
        year: activeYear,
        profile: { ...loaded.profile, favorites },
        entries: mergedEntries,
        tmdbEnabled: enabled,
      });
      setScope(targetScope);
      setTimeout(() => setView("story"), 600);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read that file."
      );
      setView("landing");
    }
  };

  const handleLoadDemo = async () => {
    setError(null);
    setRecapYear(2026);
    setView("loading");
    setLoadingText(en.loading.finalizing);
    const { getDemoRecapData } = await import("@/lib/demo-data");
    const demo = getDemoRecapData();
    const startMs = Date.now();
    try {
      const { entries, favorites, enabled } = await enrichWithTmdb(
        demo.entries,
        demo.profile.favorites
      );
      const elapsed = Date.now() - startMs;
      const remaining = Math.max(0, 1200 - elapsed);
      window.setTimeout(() => {
        setPayload({
          ...demo,
          profile: { ...demo.profile, favorites },
          entries,
          tmdbEnabled: enabled,
        });
        setScope("year");
        setView("story");
      }, remaining);
    } catch {
      window.setTimeout(() => {
        setPayload(demo);
        setScope("year");
        setView("story");
      }, 1200);
    }
  };

  const handleReset = () => {
    allTimeEnrichingRef.current = false;
    setAllTimeProgress(null);
    setPayload(null);
    setError(null);
    setExportOpen(false);
    setView("landing");
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {view === "landing" && (
          <LandingView
            key="landing"
            selectedYear={recapYear}
            yearOptions={landingYearOptions}
            onChangeYear={setRecapYear}
            onSubmitLink={handleSubmitLink}
            onUploadFile={handleUploadFile}
            onLoadDemo={handleLoadDemo}
            error={error}
          />
        )}

        {view === "loading" && (
          <FilmCountdown key="loading" statusText={loadingText} />
        )}

        {view === "partial" && payload && (
          <PartialReelNotice
            key="partial"
            payload={payload}
            onUploadFile={handleUploadFile}
            onContinue={() => setView("story")}
          />
        )}

        {view === "story" && payload && (
          <WrappedStory
            key={`story-${payload.year}`}
            payload={payload}
            entries={scopedEntries}
            stats={stats}
            availableYears={availableYears}
            onChangeYear={handleChangeYear}
            modalOpen={exportOpen}
            onOpenDashboard={() => setView("dashboard")}
            onOpenExport={() => setExportOpen(true)}
            onReset={handleReset}
          />
        )}

        {view === "dashboard" && payload && (
          <DashboardView
            key="dashboard"
            payload={payload}
            entries={scopedEntries}
            stats={stats}
            scope={scope}
            onChangeScope={handleChangeScope}
            availableYears={availableYears}
            onChangeYear={handleChangeYear}
            allTimeProgress={allTimeProgress}
            onReplayStory={() => setView("story")}
            onOpenExport={() => setExportOpen(true)}
            onReset={handleReset}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {exportOpen && payload && (
          <ShareCardModal
            key="share-modal"
            payload={payload}
            stats={stats}
            onClose={() => setExportOpen(false)}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
