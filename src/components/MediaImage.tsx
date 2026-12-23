"use client";

import React, { useState } from "react";
import { Newspaper } from "lucide-react";
import { cn, getFallbackMediaUrl } from "@/lib/format";

interface MediaImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({ src, alt, className, fallbackLabel }: MediaImageProps) {
  const [attempt, setAttempt] = useState<0 | 1 | 2>(src ? 0 : 2);
  const fallbackSrc = getFallbackMediaUrl(src);

  const activeSrc =
    attempt === 0 ? src : attempt === 1 && fallbackSrc ? fallbackSrc : null;

  if (!activeSrc || attempt === 2) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center bg-slate-100 text-slate-400 select-none p-2 text-center",
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Newspaper className="w-5 h-5 opacity-70" />
        {fallbackLabel && (
          <span className="text-[10px] font-semibold uppercase mt-1 opacity-80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={cn("object-cover", className)}
      onError={() => {
        if (attempt === 0 && fallbackSrc) setAttempt(1);
        else setAttempt(2);
      }}
    />
  );
}
