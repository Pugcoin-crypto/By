"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";

/** Pause / play for the moving menu ribbon (WCAG 2.2.2). It keeps moving by default, at the owner's request. */
export function MarqueeToggle() {
  const [paused, setPaused] = useState(false);

  return (
    <button
      type="button"
      onClick={(e) => {
        setPaused((p) => !p);
        e.currentTarget.blur();
      }}
      data-paused={paused || undefined}
      aria-pressed={paused}
      aria-label={paused ? "Futószalag indítása" : "Futószalag megállítása"}
      className="marquee-toggle absolute top-1/2 right-3 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/10 bg-ink/80 text-mute transition hover:text-white"
    >
      {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
    </button>
  );
}
