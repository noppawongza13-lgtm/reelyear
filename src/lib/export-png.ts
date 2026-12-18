import { toPng } from "html-to-image";

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function isWebKitMobileOrSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|Android/i.test(ua);
  return isIOS || isSafari;
}

/**
 * Ensures all webfonts and visible <img> tags inside `el` are completely
 * loaded and decoded before html-to-image clones the DOM tree.
 */
async function waitForAssets(el: HTMLElement): Promise<void> {
  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Ignore fonts API errors
  }

  const imgs = Array.from(el.querySelectorAll("img"));
  await Promise.all(
    imgs.map(async (img) => {
      try {
        if (img.loading === "lazy") {
          img.loading = "eager";
        }
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            window.setTimeout(done, 2500);
          });
        }
        if (typeof img.decode === "function" && img.naturalWidth > 0) {
          await img.decode().catch(() => {});
        }
      } catch {
        // Ignore single-image decode failures
      }
    })
  );
}

export interface ExportNodeOptions {
  pixelRatio?: number;
  backgroundColor?: string;
  /** Reset fixed/inset positioning on the cloned root (needed for fixed 100dvh views) */
  resetRootPosition?: boolean;
}

/**
 * Mobile-safe (iOS Safari, Chrome iOS, Android Chrome, Desktop) wrapper around
 * html-to-image's `toPng`.
 *
 * Fixes the notorious mobile WebKit blank/black-screen bug by:
 * 1. Waiting for webfonts & all <img> elements to decode.
 * 2. Temporarily applying `.export-snapshot` to flatten 3D perspective transforms,
 *    large CSS blur filters, and shimmer overlays that fail inside WebKit SVG
 *    <foreignObject> rasterization.
 * 3. Resetting `position: fixed` on the cloned root so mobile dynamic viewports
 *    don't clip or offset the capture.
 * 4. Running WebKit warmup/stabilization passes so embedded fonts and painted
 *    surfaces are guaranteed to render before canvas drawImage.
 */
export async function exportNodeToPng(
  el: HTMLElement,
  opts: ExportNodeOptions = {}
): Promise<string> {
  await waitForAssets(el);

  el.classList.add("export-snapshot");
  try {
    // Wait two frames so the browser commits the flattened snapshot styles
    await nextFrame();
    await nextFrame();

    const width = el.clientWidth;
    const height = el.clientHeight;
    const webkit = isWebKitMobileOrSafari();
    const ratio = opts.pixelRatio ?? 2;

    const toPngOptions: Parameters<typeof toPng>[1] = {
      includeQueryParams: true,
      pixelRatio: ratio,
      width,
      height,
      backgroundColor: opts.backgroundColor,
      filter: (node) => {
        if (node instanceof HTMLElement) {
          if (node.dataset.exportIgnore === "true") return false;
          if (node.classList.contains("animate-shimmer")) return false;
        }
        return true;
      },
      style: opts.resetRootPosition
        ? {
            position: "relative",
            inset: "auto",
            left: "0",
            top: "0",
            margin: "0",
            transform: "none",
            width: `${width}px`,
            height: `${height}px`,
          }
        : {
            transform: "none",
          },
    };

    let bestUrl = await toPng(el, toPngOptions);

    if (webkit) {
      // iOS Safari / WebKit frequently paints incomplete <foreignObject> content
      // on the first SVG draw before resources finish decoding in the SVG engine.
      await sleep(90);
      const secondUrl = await toPng(el, toPngOptions);
      if (secondUrl.length >= bestUrl.length) {
        const grewSignificantly = secondUrl.length > bestUrl.length * 1.08;
        bestUrl = secondUrl;
        if (grewSignificantly) {
          await sleep(90);
          const thirdUrl = await toPng(el, toPngOptions);
          if (thirdUrl.length >= bestUrl.length) {
            bestUrl = thirdUrl;
          }
        }
      }
    } else if (bestUrl.length < 18000) {
      // Defensive retry on slower mobile GPUs if the first pass came back sparse
      await sleep(90);
      const retryUrl = await toPng(el, toPngOptions);
      if (retryUrl.length > bestUrl.length) {
        bestUrl = retryUrl;
      }
    }

    return bestUrl;
  } finally {
    el.classList.remove("export-snapshot");
  }
}

/**
 * Converts a PNG data URL into a Blob safely on desktop & mobile Safari.
 */
export function dataUrlToPngBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(",");
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: "image/png" });
}

/**
 * Checks whether the current browser supports Web Share Level 2 with PNG files
 * (iOS Safari, Android Chrome, etc. — ideal for 1-tap IG Story / LINE / Photos).
 */
export function canNativeSharePng(): boolean {
  if (typeof navigator === "undefined" || typeof File === "undefined") return false;
  if (typeof navigator.share !== "function" || typeof navigator.canShare !== "function") {
    return false;
  }
  try {
    const probe = new File([new Uint8Array(1)], "reel.png", { type: "image/png" });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/**
 * Opens the native OS Share Sheet with the rendered PNG attached (IG Story,
 * LINE, Save to Photos, etc.), gracefully falling back to download if unsupported.
 */
export async function shareOrDownloadPngDataUrl(
  dataUrl: string,
  filename: string,
  title = "ReelYear"
): Promise<"shared" | "downloaded" | "cancelled"> {
  if (canNativeSharePng()) {
    try {
      const blob = dataUrlToPngBlob(dataUrl);
      const file = new File([blob], filename, { type: "image/png" });
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to normal download on non-abort errors
    }
  }
  downloadPngDataUrl(dataUrl, filename);
  return "downloaded";
}

/**
 * Triggers a reliable PNG file download on both desktop and mobile browsers
 * using a Blob Object URL (avoids mobile Safari issues with large data: URLs).
 */
export function downloadPngDataUrl(dataUrl: string, filename: string): void {
  try {
    const blob = dataUrlToPngBlob(dataUrl);
    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.download = filename;
    link.href = objectUrl;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  } catch {
    // Fallback to direct data URL
    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
