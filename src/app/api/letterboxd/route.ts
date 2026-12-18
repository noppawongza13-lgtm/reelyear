import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import type { FilmEntry, ProfileInfo, RecapPayload } from "@/types/recap";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MONTH_MAP: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function extractUsernameFromUrl(rawUrl: string): string | null {
  try {
    const u = new URL(rawUrl);
    if (!u.hostname.includes("letterboxd.com")) return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length === 0) return null;
    const reserved = new Set(["film", "films", "lists", "members", "journal", "list", "tag"]);
    if (reserved.has(parts[0].toLowerCase())) return null;
    return parts[0].toLowerCase();
  } catch {
    return null;
  }
}

async function resolveUsername(rawInput: string): Promise<string> {
  const input = rawInput.trim();
  if (!input) throw new Error("Please enter a Letterboxd link or username.");

  // Plain username
  if (!input.includes("/") && !input.includes(".")) {
    return input.replace(/^@/, "").toLowerCase();
  }

  const normalizedUrl = input.startsWith("http") ? input : `https://${input}`;

  // Handle boxd.it short link redirect
  if (normalizedUrl.includes("boxd.it")) {
    const res = await fetch(normalizedUrl, {
      redirect: "follow",
      headers: { "User-Agent": USER_AGENT },
    });
    const fromFinal = extractUsernameFromUrl(res.url);
    if (fromFinal) return fromFinal;
    throw new Error("Could not resolve a Letterboxd profile from that boxd.it link.");
  }

  const direct = extractUsernameFromUrl(normalizedUrl);
  if (direct) return direct;
  throw new Error("Please provide a valid Letterboxd profile link or username.");
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }
  return res.text();
}

function parseProfile(html: string, username: string): ProfileInfo {
  const $ = cheerio.load(html);
  const displayName =
    $(".person-display-name .displayname").first().text().trim() ||
    $("h1.title-1").first().text().trim() ||
    $("meta[property='og:title']").attr("content")?.replace(/’s profile.*$/i, "").trim() ||
    username;

  const avatarUrl =
    $(".profile-avatar img").attr("src") ||
    $("meta[property='og:image']").attr("content") ||
    null;

  const bio = $(".bio .body-text").first().text().trim() || null;
  const location =
    $(".profile-metadata .metadatum .label").first().text().trim() || null;

  const favorites: ProfileInfo["favorites"] = [];
  $("#favourites ul.poster-list li.poster-container").each((_, el) => {
    const posterDiv = $(el).find("div[data-film-name], div.film-poster");
    const title =
      posterDiv.attr("data-film-name") ||
      $(el).find("img").attr("alt") ||
      "";
    if (!title) return;
    const rawYear = posterDiv.attr("data-film-release-year");
    const year = rawYear ? Number.parseInt(rawYear, 10) : null;
    const link = posterDiv.attr("data-target-link") || posterDiv.attr("data-film-slug");
    const imgSrc = $(el).find("img").attr("src") || null;
    favorites.push({
      title: title.trim(),
      year: year && !Number.isNaN(year) ? year : null,
      posterUrl: imgSrc && !imgSrc.includes("empty-poster") ? imgSrc : null,
      letterboxdUrl: link
        ? `https://letterboxd.com${link.startsWith("/") ? link : `/film/${link}/`}`
        : undefined,
    });
  });

  return { username, displayName, avatarUrl, bio, location, favorites: favorites.slice(0, 4) };
}

function parseDiaryPage(html: string, targetYear: number): { entries: FilmEntry[]; hasNext: boolean } {
  const $ = cheerio.load(html);
  const entries: FilmEntry[] = [];
  let currentMonth = "";
  let currentYear = String(targetYear);

  $("tr.diary-entry-row").each((idx, row) => {
    const $row = $(row);
    const monthText = $row.find("td.td-calendar .month").text().trim().toLowerCase();
    const yearText = $row.find("td.td-calendar .year").text().trim();
    if (monthText && MONTH_MAP[monthText.slice(0, 3)]) {
      currentMonth = MONTH_MAP[monthText.slice(0, 3)];
    }
    if (yearText && /^\d{4}$/.test(yearText)) {
      currentYear = yearText;
    }

    const dayRaw = $row.find("td.td-day a").text().trim();
    const day = dayRaw ? dayRaw.padStart(2, "0") : "";
    let watchedDate: string | null = null;
    const dayHref = $row.find("td.td-day a").attr("href") || "";
    const dateFromHref = dayHref.match(/\/for\/(\d{4})\/(\d{2})\/(\d{2})\//);
    if (dateFromHref) {
      watchedDate = `${dateFromHref[1]}-${dateFromHref[2]}-${dateFromHref[3]}`;
    } else if (currentMonth && day) {
      watchedDate = `${currentYear}-${currentMonth}-${day}`;
    }

    const posterDiv = $row.find("td.td-film-details div.film-poster");
    const title =
      $row.find("td.td-film-details h3.headline-3 a").text().trim() ||
      posterDiv.attr("data-film-name") ||
      "";
    if (!title) return;

    const releaseText = $row.find("td.td-released span").text().trim();
    const releaseYear = releaseText ? Number.parseInt(releaseText, 10) : null;

    // Rating class e.g. "rated-9" => 4.5
    let rating: number | null = null;
    const ratingSpan = $row.find("td.td-rating .rating");
    const ratingClass = ratingSpan.attr("class") || "";
    const ratingMatch = ratingClass.match(/rated-(\d+)/);
    if (ratingMatch) {
      rating = Number.parseInt(ratingMatch[1], 10) / 2;
    } else {
      const hiddenVal = $row.find("td.td-rating input.rateit-field").attr("value");
      if (hiddenVal && Number.parseFloat(hiddenVal) > 0) {
        rating = Number.parseFloat(hiddenVal) / 2;
      }
    }

    const rewatch =
      $row.find("td.td-rewatch").length > 0 &&
      !$row.find("td.td-rewatch").hasClass("icon-status-off");
    const liked = $row.find("td.td-like .icon-liked").length > 0;
    const filmHref = $row.find("td.td-film-details h3.headline-3 a").attr("href") || "";
    const slug = posterDiv.attr("data-film-slug") || undefined;

    entries.push({
      id: `lb-${watchedDate || idx}-${title}-${idx}`,
      title,
      year: releaseYear && !Number.isNaN(releaseYear) ? releaseYear : null,
      watchedDate,
      rating,
      rewatch,
      liked,
      review: null,
      slug,
      letterboxdUrl: filmHref ? `https://letterboxd.com${filmHref}` : undefined,
    });
  });

  const hasNext = $("a.next").length > 0;
  return { entries, hasNext };
}

function parseRssDisplayName(xml: string): string | null {
  const $ = cheerio.load(xml, { xmlMode: true });
  const title = $("channel > title").first().text().trim();
  const name = title.replace(/^Letterboxd\s*-\s*/i, "").trim();
  return name || null;
}

function parseRssFeed(xml: string, targetYear: number): FilmEntry[] {
  const $ = cheerio.load(xml, { xmlMode: true });
  const entries: FilmEntry[] = [];

  $("item").each((idx, item) => {
    const $item = $(item);
    const link = $item.find("link").text().trim();
    const guid = $item.find("guid").text().trim();
    // Skip list entries
    if (guid.includes("letterboxd-list")) return;

    const title =
      $item.find("letterboxd\\:filmTitle").text().trim() ||
      $item.find("filmTitle").text().trim();
    if (!title) return;

    const yearRaw =
      $item.find("letterboxd\\:filmYear").text().trim() ||
      $item.find("filmYear").text().trim();
    const watchedDate =
      $item.find("letterboxd\\:watchedDate").text().trim() ||
      $item.find("watchedDate").text().trim() ||
      null;

    // Only keep diary logs from the target year (skip undated items too)
    if (!watchedDate || !watchedDate.startsWith(`${targetYear}-`)) return;

    const ratingRaw =
      $item.find("letterboxd\\:memberRating").text().trim() ||
      $item.find("memberRating").text().trim();
    const rating = ratingRaw ? Number.parseFloat(ratingRaw) : null;

    const rewatchRaw =
      $item.find("letterboxd\\:rewatch").text().trim() ||
      $item.find("rewatch").text().trim();
    const rewatch = rewatchRaw.toLowerCase() === "yes";

    const likeRaw =
      $item.find("letterboxd\\:memberLike").text().trim() ||
      $item.find("memberLike").text().trim();
    const liked = likeRaw.toLowerCase() === "yes";

    const tmdbRaw =
      $item.find("tmdb\\:movieId").text().trim() ||
      $item.find("movieId").text().trim();
    const tmdbId = tmdbRaw ? Number.parseInt(tmdbRaw, 10) : null;

    const description = $item.find("description").text().trim();
    let posterUrl: string | null = null;
    let review: string | null = null;
    if (description) {
      const desc$ = cheerio.load(description);
      posterUrl = desc$("img").attr("src") || null;
      desc$("img").remove();
      const text = desc$.text().replace(/\s+/g, " ").trim();
      if (text && !/^Watched on /i.test(text)) {
        review = text;
      }
    }

    entries.push({
      id: `rss-${idx}-${title}`,
      title,
      year: yearRaw ? Number.parseInt(yearRaw, 10) : null,
      watchedDate,
      rating: rating && !Number.isNaN(rating) ? rating : null,
      rewatch,
      liked,
      review,
      tmdbId: tmdbId && !Number.isNaN(tmdbId) ? tmdbId : null,
      posterUrl,
      letterboxdUrl: link || undefined,
    });
  });

  return entries;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { input?: string; year?: number };
    const year = body.year ?? 2026;
    const username = await resolveUsername(body.input ?? "");
    const warnings: string[] = [];

    let profile: ProfileInfo = {
      username,
      displayName: username,
      avatarUrl: null,
      bio: null,
      location: null,
      favorites: [],
    };

    try {
      const profileHtml = await fetchHtml(`https://letterboxd.com/${username}/`);
      profile = parseProfile(profileHtml, username);
    } catch {
      // Profile page is often protected; display name is recovered from RSS below
    }

    const allEntries: FilmEntry[] = [];
    let diaryWorked = false;

    try {
      const maxPages = 10;
      for (let page = 1; page <= maxPages; page++) {
        const diaryUrl =
          page === 1
            ? `https://letterboxd.com/${username}/films/diary/for/${year}/`
            : `https://letterboxd.com/${username}/films/diary/for/${year}/page/${page}/`;
        const html = await fetchHtml(diaryUrl);
        const { entries, hasNext } = parseDiaryPage(html, year);
        if (page === 1 && entries.length > 0) diaryWorked = true;
        allEntries.push(...entries);
        if (!hasNext || entries.length === 0) break;
      }
    } catch {
      // Will fall back to RSS below
    }

    // Try RSS to supplement reviews/posters or serve as full fallback
    let rssEntries: FilmEntry[] = [];
    try {
      const rssXml = await fetchHtml(`https://letterboxd.com/${username}/rss/`);
      rssEntries = parseRssFeed(rssXml, year);
      const rssName = parseRssDisplayName(rssXml);
      if (rssName && profile.displayName === username) {
        profile = { ...profile, displayName: rssName };
      }
    } catch {
      // Ignore RSS failure if diary already succeeded
    }

    if (diaryWorked && allEntries.length > 0) {
      // Merge RSS reviews & posters into matching diary entries when available
      const rssByKey = new Map<string, FilmEntry>();
      for (const r of rssEntries) {
        rssByKey.set(`${r.title.toLowerCase()}__${r.watchedDate ?? ""}`, r);
        if (!rssByKey.has(r.title.toLowerCase())) {
          rssByKey.set(r.title.toLowerCase(), r);
        }
      }
      for (const entry of allEntries) {
        const match =
          rssByKey.get(`${entry.title.toLowerCase()}__${entry.watchedDate ?? ""}`) ||
          rssByKey.get(entry.title.toLowerCase());
        if (match) {
          if (!entry.review && match.review) entry.review = match.review;
          if (!entry.posterUrl && match.posterUrl) entry.posterUrl = match.posterUrl;
          if (!entry.tmdbId && match.tmdbId) entry.tmdbId = match.tmdbId;
        }
      }

      const payload: RecapPayload = {
        source: "link",
        year,
        profile,
        entries: allEntries,
        warnings,
        hasFullArchive: false,
      };
      return NextResponse.json(payload);
    }

    if (rssEntries.length > 0) {
      // Letterboxd protects diary/profile pages from automated requests, so the
      // public RSS feed (latest 50 activity items, no pagination) is the only
      // reachable source. Flag the payload as partial so the UI can say so.
      const dates = rssEntries
        .map((e) => e.watchedDate)
        .filter((d): d is string => Boolean(d))
        .sort();
      warnings.push(
        `Link mode can only read your latest public RSS feed (${rssEntries.length} logs${
          dates.length ? `, ${dates[0]} → ${dates[dates.length - 1]}` : ""
        }). Upload your Letterboxd .zip export for the complete year.`
      );
      const payload: RecapPayload = {
        source: "rss-fallback",
        year,
        profile,
        entries: rssEntries,
        warnings,
        hasFullArchive: false,
        isPartial: true,
        feedRange: dates.length
          ? { from: dates[0], to: dates[dates.length - 1] }
          : null,
      };
      return NextResponse.json(payload);
    }

    return NextResponse.json(
      {
        error:
          "Letterboxd blocked automated access for this profile right now. Try uploading your .zip export instead (Settings → Data → Export Your Data).",
      },
      { status: 502 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load Letterboxd profile.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
