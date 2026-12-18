"use client";

import React from "react";
import { motion } from "framer-motion";

interface TicketCardProps {
  children: React.ReactNode;
  className?: string;
  stub?: React.ReactNode;
  stampText?: string;
  headerLeft?: string;
  animateStamp?: boolean;
  showBarcode?: boolean;
  /** Optional custom right-side slot next to the barcode (replaces NO. 02026-35MM) */
  barcodeRight?: React.ReactNode;
  shimmer?: boolean;
  notchBgClass?: string;
  /** Flex-column mode: lets an inner scroll area shrink to fit the screen */
  fill?: boolean;
}

const BARCODE_BARS = [
  [0, 2], [4, 1], [7, 3], [12, 1], [15, 2], [19, 1], [22, 3], [27, 2],
  [31, 1], [34, 2], [38, 3], [43, 1], [46, 2], [50, 1], [53, 3], [58, 2],
  [62, 1], [65, 2], [69, 1], [72, 3], [77, 1], [80, 2], [84, 2], [88, 1],
  [91, 3], [96, 1], [99, 2], [103, 1], [106, 2], [110, 3], [115, 1], [118, 2],
];

export function TicketBarcode({ className = "h-6 w-32" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 24"
      preserveAspectRatio="none"
      className={className}
      aria-hidden="true"
    >
      {BARCODE_BARS.map(([x, w], i) => (
        <rect key={i} x={x} y="0" width={w} height="24" fill="#141414" />
      ))}
    </svg>
  );
}

export function TicketCard({
  children,
  className = "",
  stub,
  stampText,
  headerLeft = "ADMIT ONE · 35MM",
  animateStamp = false,
  showBarcode = false,
  barcodeRight,
  shimmer = false,
  notchBgClass = "bg-[#0E0F12]",
  fill = false,
}: TicketCardProps) {
  return (
    <div
      className={`ticket-paper relative overflow-visible rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.55)] ${
        fill ? "flex min-h-0 flex-col" : ""
      } ${className}`}
    >
      {/* Internal glossy shimmer clipped cleanly to the ticket bounds */}
      {shimmer && (
        <div
          className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl"
          aria-hidden="true"
        >
          <div className="animate-shimmer absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
        </div>
      )}

      {/* Dedicated top ticket header strip for the red stamp — zero overlap, zero clipping */}
      {stampText && (
        <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-[#141414]/12 px-5 py-2.5">
          <span className="font-mono-tech truncate text-[9px] font-semibold tracking-[0.2em] text-[#57524A] uppercase">
            {headerLeft}
          </span>
          <motion.span
            initial={animateStamp ? { scale: 1.9, opacity: 0, rotate: -14 } : false}
            animate={{ scale: 1, opacity: 0.92, rotate: -4 }}
            transition={
              animateStamp
                ? { type: "spring", stiffness: 320, damping: 18, delay: 0.3 }
                : { duration: 0 }
            }
            className="cinema-stamp font-mono-tech shrink-0 rounded bg-[#F2ECE1] px-2.5 py-0.5 text-[9px] font-bold tracking-[0.2em] select-none"
          >
            {stampText}
          </motion.span>
        </div>
      )}

      <div className={`relative z-10 ${fill ? "flex min-h-0 flex-1 flex-col" : ""}`}>
        {children}
      </div>

      {stub && (
        <div className="relative shrink-0">
          <div className="ticket-perforation mx-0 my-0" />
          <div
            className={`pointer-events-none absolute -top-3 -left-3 h-6 w-6 rounded-full ${notchBgClass}`}
            aria-hidden="true"
          />
          <div
            className={`pointer-events-none absolute -top-3 -right-3 h-6 w-6 rounded-full ${notchBgClass}`}
            aria-hidden="true"
          />
          <div className="relative z-10">{stub}</div>
        </div>
      )}

      {showBarcode && !stub && (
        <div className="relative shrink-0">
          <div className="ticket-perforation" />
          <div
            className={`pointer-events-none absolute -top-3 -left-3 h-6 w-6 rounded-full ${notchBgClass}`}
            aria-hidden="true"
          />
          <div
            className={`pointer-events-none absolute -top-3 -right-3 h-6 w-6 rounded-full ${notchBgClass}`}
            aria-hidden="true"
          />
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <TicketBarcode className="h-5 min-w-0 flex-1 max-w-[128px] opacity-85 sm:h-6 sm:max-w-[140px]" />
            {barcodeRight ?? (
              <span className="font-mono-tech shrink-0 whitespace-nowrap text-[9px] font-semibold tracking-[0.16em] text-[#57524A] sm:text-[10px]">
                NO. 02026-35MM
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
