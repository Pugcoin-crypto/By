"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Badge } from "@/lib/types";
import { huf, productHref } from "./format";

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
  nepszeru: { label: "Népszerű", className: "bg-white/10 text-white ring-white/20" },
  vega: { label: "Vega", className: "bg-emerald-400/10 text-emerald-300 ring-emerald-400/25" },
  csipos: { label: "Csípős", className: "bg-red-500/10 text-red-300 ring-red-400/25" },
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

  const select = (id: string, focus = false) => {
    setCurrent(id);
    const btn = listRef.current?.querySelector<HTMLElement>(`[data-tab="${id}"]`);
    btn?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    if (focus) btn?.focus();
  };

  // Arrow keys, Home and End move between tabs (WAI-ARIA tabs pattern).
  const onKeyDown = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === tab.id);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[(next + tabs.length) % tabs.length].id, true);
  };

  return (
    <>
      <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
        {intro}
        <div className="no-scrollbar relative w-full max-w-full overflow-x-auto lg:w-auto lg:shrink-0">
          <div
            ref={listRef}
            role="tablist"
            aria-label="Kategóriák"
            onKeyDown={onKeyDown}
            className="relative inline-flex rounded-2xl border border-white/10 bg-white/[.03] p-1.5 text-sm font-semibold"
          >
            <span
              aria-hidden
              className="tab-pill absolute top-1.5 left-1.5 h-[calc(100%-12px)] rounded-xl bg-tertiary"
              style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
            />
            {tabs.map((t) => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                role="tab"
                data-tab={t.id}
                aria-selected={t.id === tab.id}
                aria-controls="menu-grid"
                tabIndex={t.id === tab.id ? 0 : -1}
                onClick={() => select(t.id)}
                className={`relative z-10 rounded-xl px-4 py-2.5 whitespace-nowrap transition-colors duration-300 ${
                  t.id === tab.id ? "text-ink" : "text-tertiary hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        id="menu-grid"
        role="tabpanel"
        aria-labelledby={`tab-${tab.id}`}
        key={tab.id}
        className="menu-grid mt-10 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
      >
        {tab.items.map((it, i) => (
          <Link
            key={it.id}
            href={productHref(it.id)}
            style={{ "--i": i } as CSSProperties}
            className={`glass group flex gap-4 rounded-3xl p-4 transition hover:border-tertiary/40 sm:flex-col sm:p-5 ${it.available ? "" : "opacity-60"}`}
          >
            <span className="relative block size-20 shrink-0 overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10 sm:size-24">
              {it.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.photo} alt="" loading="lazy" width={96} height={96} className="size-full object-cover transition-transform duration-500 group-hover:scale-105" />
              )}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-base font-semibold text-white sm:text-lg">{it.name}</span>
                {!it.available && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-semibold text-red-300">Elfogyott</span>}
                {it.badges.map((b) => (
                  <span key={b} className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ${BADGE[b].className}`}>
                    {BADGE[b].label}
                  </span>
                ))}
              </span>
              {it.description && <span className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-mute">{it.description}</span>}
              <span className="mt-3 flex items-center justify-between">
                <span className="text-lg font-bold text-white">{huf(it.price)}</span>
                <span className="grid size-9 place-items-center rounded-xl bg-white/5 text-tertiary transition group-hover:bg-tertiary group-hover:text-ink">
                  <Plus className="size-5" aria-hidden />
                </span>
              </span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
