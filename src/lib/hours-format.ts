// Human-readable opening hours for the public pages (Hungarian).

import type { StoreSettings } from "./types";

export const DAY_NAMES = ["Vasárnap", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat"];
/** Monday first, the way Hungarians list a week. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

type Hours = StoreSettings["openingHours"];

export function dayHoursText(hours: Hours, day: number): string {
  const iv = hours[day]?.intervals ?? [];
  return iv.length ? iv.map((i) => `${i.open}–${i.close}`).join(", ") : "Zárva";
}

/** Groups consecutive days with the same hours: ["Hétfő–Szombat 10:30–20:00", "Vasárnap zárva"]. */
export function summarizeHours(hours: Hours): string[] {
  const groups: { from: number; to: number; text: string }[] = [];
  for (const d of WEEK_ORDER) {
    const text = dayHoursText(hours, d);
    const last = groups.at(-1);
    if (last && last.text === text) last.to = d;
    else groups.push({ from: d, to: d, text });
  }
  if (groups.length === 1) return [groups[0].text === "Zárva" ? "Zárva" : `Minden nap ${groups[0].text}`];
  return groups.map((g) => {
    const days = g.from === g.to ? DAY_NAMES[g.from] : `${DAY_NAMES[g.from]}–${DAY_NAMES[g.to]}`;
    return g.text === "Zárva" ? `${days} zárva` : `${days} ${g.text}`;
  });
}

export const openDayCount = (hours: Hours) => hours.filter((d) => d.intervals.length > 0).length;

const ON_DAY = ["vasárnap", "hétfőn", "kedden", "szerdán", "csütörtökön", "pénteken", "szombaton"];
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Short live status, e.g. "Nyitva · 20:00-ig" or "Zárva · hétfőn 10:30-tól". */
export function statusText(
  state: { open: boolean; reason?: "paused" | "closed" },
  hours: Hours,
  now: { weekday: number; minutes: number },
): string {
  const today = hours[now.weekday]?.intervals ?? [];
  if (state.open) {
    const current = today.find((i) => toMin(i.open) <= now.minutes) ?? today[0];
    return current ? `Nyitva · ${current.close}-ig` : "Nyitva";
  }
  if (state.reason === "paused") return "Most nem fogadunk rendelést";
  const later = today.find((i) => toMin(i.open) > now.minutes);
  if (later) return `Zárva · ma ${later.open}-kor nyitunk`;
  for (let k = 1; k <= 7; k++) {
    const d = (now.weekday + k) % 7;
    const first = hours[d]?.intervals[0];
    if (first) return `Zárva · ${k === 1 ? "holnap" : ON_DAY[d]} ${first.open}-tól`;
  }
  return "Zárva";
}
