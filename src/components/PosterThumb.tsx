"use client";

import React, { useState } from "react";
import { proxyImg } from "@/lib/image-proxy";

interface PosterThumbProps {
  title: string;
  year?: number | null;
  posterUrl?: string | null;
  className?: string;
  aspectClass?: string;
  index?: number;
}

const FALLBACK_PALETTES = [
  "from-[#26201b] via-[#1b1a22] to-[#0f1014]",
  "from-[#162326] via-[#181b24] to-[#0e0f12]",
  "from-[#281b1a] via-[#1a1820] to-[#0e0f12]",
  "from-[#1a221c] via-[#161920] to-[#0f1013]",
  "from-[#241d26] via-[#171820] to-[#0e0f12]",
];

export function PosterThumb({
  title,
  year,
  posterUrl,
  className = "",
  aspectClass = "aspect-[2/3]",
  index = 0,
}: PosterThumbProps) {
  const gradient =
    FALLBACK_PALETTES[Math.abs(index + title.length) % FALLBACK_PALETTES.length];
  const proxiedSrc = proxyImg(posterUrl);

  // 0 = proxied (/api/img), 1 = direct URL retry if proxy flakes on mobile, 2 = styled fallback
  const [stageState, setStageState] = useState<{
    url: string | null | undefined;
    stage: 0 | 1 | 2;
  }>({ url: posterUrl, stage: 0 });
  const stage: 0 | 1 | 2 = stageState.url === posterUrl ? stageState.stage : 0;

  const activeSrc =
    stage === 0 ? proxiedSrc : stage === 1 ? posterUrl ?? null : null;

  if (activeSrc && stage < 2) {
    return (
      <div
        className={`relative overflow-hidden rounded-lg border border-[#F2ECE1]/15 bg-[#16181d] ${aspectClass} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeSrc}
          alt={title}
          draggable={false}
          decoding="async"
          onError={() => {
            if (stage === 0 && posterUrl && posterUrl !== proxiedSrc) {
              setStageState({ url: posterUrl, stage: 1 });
            } else {
              setStageState({ url: posterUrl, stage: 2 });
            }
          }}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-lg border border-[#F2ECE1]/18 bg-gradient-to-br p-1.5 sm:p-2.5 ${gradient} ${aspectClass} ${className}`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="font-mono-tech text-[7px] tracking-[0.14em] text-[#F2ECE1]/45 sm:text-[9px]">
          35MM
        </span>
        {year && (
          <span className="font-mono-tech hidden text-[8px] tracking-[0.1em] text-[#FF8000]/85 sm:inline">
            {year}
          </span>
        )}
      </div>
      <div>
        <p className="font-display line-clamp-3 text-[10px] leading-[1.08] text-[#F2ECE1] sm:text-sm">
          {title}
        </p>
        <div className="mt-1 h-px w-4 bg-[#FF8000]/65 sm:mt-1.5 sm:w-6" />
      </div>
    </div>
  );
}
