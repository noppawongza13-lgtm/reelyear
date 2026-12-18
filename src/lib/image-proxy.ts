const PROXIED_HOSTS = new Set([
  "image.tmdb.org",
  "a.ltrbxd.com",
  "flagcdn.com",
]);

/**
 * Routes external cinema images through our same-origin /api/img proxy so
 * html-to-image (toPng) can render posters, portraits, and flags cleanly
 * without canvas CORS taint errors.
 */
export function proxyImg(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("/") || url.startsWith("data:")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" && PROXIED_HOSTS.has(parsed.hostname)) {
      return `/api/img?url=${encodeURIComponent(url)}`;
    }
    return url;
  } catch {
    return url;
  }
}
