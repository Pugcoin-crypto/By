"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Badge } from "@/lib/types";
import { huf } from "./format";

export interface ShowcaseItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  badges: Badge[];
  available: boolean;
  photo?: string;
}
export interface ShowcaseTab {
  id: string;
  label: string;
  items: ShowcaseItem[];
}

const BADGE: Record<Badge, { label: string; className: string }> = {
  nepszeru: { label: "Népszerű", className: "bg-ember/15 text-flame ring-ember/30" },
  vega: { label: "Vega", className: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/25" },
  csipos: { label: "Csípős", className: "bg-chili/15 text-red-300 ring-chili/30" },
};

export function MenuShowcase({ tabs, intro }: { tabs: ShowcaseTab[]; intro: ReactNode }) {
  const [current, setCurrent] = useState(tabs[0]?.id);
  const listRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ x: 0, w: 0 });

  useLayoutEffect(() => {
    const move = () => {
      const btn = listRef.current?.querySelector<HTMLElement>(`[data-tab="${current}"]`);
      if (btn) setPill({ x: btn.offsetLeft - 6, w: btn.offsetWidth });
    };
    move();
    addEventListener("resize", move);
    document.fonts?.ready.then(move);
    return () => removeEventListener("resize", move);
  }, [current]);

  const tab = tabs.find((t) => t.id === current) ?? tabs[0];
  if (!tab) return null;

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
      {intro}
      <div data-reveal style={{ "--d": "200ms" } as CSSProperties} className="no-scrollbar relative w-full max-w-full overflow-x-auto lg:w-auto lg:shrink-0">
        <div
          ref={listRef}
          role="tablist"
          aria-label="Kategóriák"
          className="relative inline-flex rounded-2xl border border-white/10 bg-white/[.03] p-1.5 font-display text-sm font-semibold backdrop-blur"
        >
          <span
            aria-hidden
            className="tab-pill absolute top-1.5 left-1.5 h-[calc(100%-12px)] rounded-xl bg-gradient-to-r from-tertiary to-[#e9dcc9] shadow-[0_8px_30px_-8px_rgba(210,191,166,.6)]"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              data-tab={t.id}
              aria-selected={t.id === tab.id}
              aria-controls="menu-grid"
              onClick={(e) => {
                setCurrent(t.id);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
              }}
              className={`relative z-10 rounded-xl px-5 py-2.5 whitespace-nowrap transition-colors duration-300 ${
                t.id === tab.id ? "text-ink" : "text-tertiary hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      </div>

      <div id="menu-grid" role="tabpanel" key={tab.id} className="menu-grid mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tab.items.map((it, i) => (
          <Link
            key={it.id}
            href="/rendeles"
            data-tilt="5"
            style={{ "--i": i } as CSSProperties}
            className={`tilt glow-card glass group flex flex-col rounded-3xl p-6 ${it.available ? "" : "opacity-60"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="relative block size-24 shrink-0 overflow-hidden rounded-2xl bg-white/5 shadow-[0_14px_40px_-14px_rgba(210,191,166,.55)] ring-1 ring-white/10">
                {it.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.photo} alt={it.name} loading="lazy" width={96} height={96} className="size-full object-cover transition-transform duration-700 group-hover:scale-110" />
                )}
              </span>
              <span className="flex flex-wrap justify-end gap-1.5">
                {!it.available && <span className="rounded-full bg-red-500/15 px-2.5 py-1 text-[11px] font-semibold text-red-300 ring-1 ring-red-400/30">Elfogyott</span>}
                {it.badges.map((b) => (
                  <span key={b} className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${BADGE[b].className}`}>
                    {BADGE[b].label}
                  </span>
                ))}
              </span>
            </div>
            <h3 className="mt-5 font-display text-xl font-semibold text-white">{it.name}</h3>
            {it.description && <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-mute">{it.description}</p>}
            <div className="mt-5 flex items-center justify-between border-t border-white/5 pt-4">
              <span className="font-display text-xl font-bold text-white">{huf(it.price)}</span>
              <span className="grid size-10 place-items-center rounded-xl bg-white/5 text-tertiary transition-all duration-300 group-hover:bg-gradient-to-br group-hover:from-flame group-hover:to-ember group-hover:text-ink">
                <Plus className="size-5" aria-hidden />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
