"use client";

import React, { useEffect, useRef } from "react";

interface TimecodeProps {
  paused?: boolean;
  fps?: number;
  className?: string;
  /** Called with the current frame count (for "FRAME 000123" readouts) */
  onFrame?: (frames: number) => void;
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatTimecode(frames: number, fps: number): string {
  const ff = frames % fps;
  const totalSeconds = Math.floor(frames / fps);
  const ss = totalSeconds % 60;
  const mm = Math.floor(totalSeconds / 60) % 60;
  const hh = Math.floor(totalSeconds / 3600);
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`;
}

/**
 * Film-style running timecode HH:MM:SS:FF.
 * Updates textContent directly via ref so it triggers ZERO React re-renders,
 * and skips work when hidden (e.g. mobile header) or paused.
 */
export function Timecode({
  paused = false,
  fps = 24,
  className = "",
  onFrame,
}: TimecodeProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const pausedRef = useRef(paused);
  const onFrameRef = useRef(onFrame);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;
    let lastFrame = -1;
    const frameMs = 1000 / fps;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      const el = spanRef.current;
      // Skip ticking if paused or hidden via CSS (offsetParent === null)
      if (!pausedRef.current && el && el.offsetParent !== null) {
        elapsed += dt;
        const f = Math.floor(elapsed / frameMs);
        if (f !== lastFrame) {
          lastFrame = f;
          el.textContent = formatTimecode(f, fps);
          onFrameRef.current?.(f);
        }
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fps]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      00:00:00:00
    </span>
  );
}
