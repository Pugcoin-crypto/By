// Opening hours, evaluated in the restaurant's own time zone regardless of
// where the server runs (Vercel runs in UTC).

import type { SpecialDay, StoreSettings } from "./types";

interface LocalTime {
  weekday: number; // 0 = Sunday
  minutes: number; // minutes since local midnight
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function localTime(now: Date, timeZone: string): LocalTime {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    weekday: WEEKDAYS.indexOf(get("weekday")),
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** "YYYY-MM-DD" of an instant in the given time zone. */
export function localDateKey(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Adds whole days to a "YYYY-MM-DD" key. */
export function addDays(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

type HoursSettings = Pick<StoreSettings, "openingHours" | "timezone" | "specialDays">;

/** The holiday change for a local date, if any. */
export function specialDayFor(settings: Pick<StoreSettings, "specialDays">, dateKey: string): SpecialDay | undefined {
  return settings.specialDays?.find((s) => s.date === dateKey);
}

/** Hours for the next 7 days, indexed by weekday like `openingHours`, with holiday changes applied. */
export function effectiveWeek(settings: HoursSettings, now: Date): StoreSettings["openingHours"] {
  const { weekday } = localTime(now, settings.timezone);
  const today = localDateKey(now, settings.timezone);
  const week = settings.openingHours.map((d) => ({ intervals: [...(d?.intervals ?? [])] }));
  for (let offset = 0; offset < 7; offset++) {
    const special = specialDayFor(settings, addDays(today, offset));
    if (special) week[(weekday + offset) % 7] = { intervals: [...special.intervals] };
  }
  return week;
}

/** Holiday changes from today up to `days` ahead, soonest first. */
export function upcomingSpecialDays(settings: HoursSettings, now: Date, days = 30): SpecialDay[] {
  const from = localDateKey(now, settings.timezone);
  const to = addDays(from, days);
  return (settings.specialDays ?? []).filter((s) => s.date >= from && s.date <= to).sort((a, b) => a.date.localeCompare(b.date));
}

export function isWithinOpeningHours(settings: HoursSettings, now: Date): boolean {
  const { weekday, minutes } = localTime(now, settings.timezone);
  const today = effectiveWeek(settings, now)[weekday]?.intervals ?? [];
  return today.some((iv) => {
    const open = toMinutes(iv.open);
    const close = toMinutes(iv.close);
    // An interval like 18:00–02:00 runs past midnight.
    return close > open ? minutes >= open && minutes < close : minutes >= open || minutes < close;
  });
}

export type StoreState =
  | { open: true }
  | { open: false; reason: "paused" | "closed"; message: string };

export function storeState(settings: StoreSettings, now: Date): StoreState {
  if (!settings.acceptingOrders) {
    return {
      open: false,
      reason: "paused",
      message: settings.pauseMessage || "Jelenleg nem fogadunk online rendelést. Kérjük, próbáld újra később!",
    };
  }
  if (!isWithinOpeningHours(settings, now)) {
    const { weekday } = localTime(now, settings.timezone);
    const today = effectiveWeek(settings, now)[weekday]?.intervals ?? [];
    const special = specialDayFor(settings, localDateKey(now, settings.timezone));
    const hours = today.map((iv) => `${iv.open}–${iv.close}`).join(", ");
    const note = special?.note ? ` ${special.note}` : "";
    return {
      open: false,
      reason: "closed",
      message: hours ? `Most zárva vagyunk. Nyitvatartás ma: ${hours}.${note}` : `Ma zárva vagyunk.${note}`,
    };
  }
  return { open: true };
}
