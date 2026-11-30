import "server-only";
import { ArrowRight, Banknote, CreditCard, MapPin, Phone, Route } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { cache } from "react";
import { addDays, localDateKey, localTime } from "@/lib/hours";
import { DAY_NAMES, dayHoursText, statusText, summarizeHours, WEEK_ORDER } from "@/lib/hours-format";
import { ADDRESS_SHORT, MAPS_URL } from "@/lib/business";
import { formatHungarianPhone } from "@/lib/phone";
import { productImage } from "@/lib/product-photos";
import { getPublicMenu } from "@/server/public-menu";
import { HolidayNotice } from "@/components/holiday-notice";
import { huf, productHref } from "./format";
import { MenuShowcase, type ShowcaseTab } from "./menu-showcase";
import type { ReactNode } from "react";

// Live parts of the home page. Each one sits in its own <Suspense>; the menu
// is fetched once per request.

const TIME_ZONE = "Europe/Budapest";

const loadHome = cache(async () => {
  await connection();
  const menu = await getPublicMenu();
  return { menu, now: localTime(new Date(), TIME_ZONE) };
});

/** Categories shown on the home page, in this order, with shorter tab labels. */
const SHOWCASE: { id: string; label: string; categories: string[] }[] = [
  { id: "kebab-tal", label: "Kebab tál", categories: ["kebab-tal"] },
  { id: "durum", label: "Dürüm", categories: ["durum"] },
  { id: "pita", label: "Pita", categories: ["pita"] },
  { id: "ropogos", label: "Ropogós", categories: ["ropogos"] },
  { id: "extrak", label: "Köretek, szószok", categories: ["koretek", "extrak", "szoszok"] },
  { id: "baklava", label: "Baklava", categories: ["baklava"] },
  { id: "italok", label: "Italok", categories: ["italok"] },
];

/** Dishes shown with photo and price in the hero. */
const HERO_DISHES = ["sima-tal", "sima-durum", "chili-cheese-nuggets-tal", "pisztacias-baklava"];



function Pill({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white">
      <span className={`live-dot size-2 rounded-full ${open ? "open bg-emerald-400" : "closed bg-red-400"}`} aria-hidden />
      {children}
    </span>
  );
}

export async function StatusPill() {
  const { menu, now } = await loadHome();
  return <Pill open={menu.store.state.open}>{statusText(menu.store.state, menu.store.weekHours, now)}</Pill>;
}

export function StatusPillFallback() {
  return (
    <span className="flex h-[30px] w-36 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3">
      <span className="size-2 rounded-full bg-white/20" />
    </span>
  );
}

const minPrice = (menu: Awaited<ReturnType<typeof getPublicMenu>>, categoryId: string) => {
  const prices = menu.products.filter((p) => p.categoryId === categoryId && p.available).map((p) => p.price);
  return prices.length ? Math.min(...prices) : undefined;
};

/** Hero lead: delivery time, starting prices, delivery fee and payment, all from live data. */
export async function HeroLead() {
  const { menu } = await loadHome();
  const free = menu.zones.find((z) => z.fee === 0);
  const eta = (free ?? menu.zones[0])?.etaMinutes ?? 40;
  const durum = minPrice(menu, "durum");
  const tal = minPrice(menu, "kebab-tal");
  const prices = [durum && `Dürüm ${huf(durum)}-tól`, tal && `tál ${huf(tal)}-tól`].filter(Boolean).join(", ");
  return (
    <p style={{ "--d": "160ms" } as React.CSSProperties} className="rise mt-6 max-w-xl text-lg leading-relaxed text-mute sm:text-xl">
      <span className="font-semibold text-white">Kb. {eta} perc alatt nálad.</span> {prices && `${prices}.`}{" "}
      {free && `${free.city === "Monor" ? "Monoron" : free.city} belül ingyen szállítunk, `}fizetés készpénzzel vagy kártyával a futárnál.
    </p>
  );
}

export function HeroLeadFallback() {
  return (
    <p className="mt-6 max-w-xl text-lg leading-relaxed text-mute sm:text-xl">
      Monoron belül ingyen szállítunk, fizetés készpénzzel vagy kártyával a futárnál.
    </p>
  );
}

/** Note under the hero buttons while the shop is closed, so nobody is surprised on the ordering page. */
export async function HeroClosedNote() {
  const { menu } = await loadHome();
  if (menu.store.state.open) return null;
  return (
    <p role="status" className="mt-4 flex items-center gap-2 text-sm text-tertiary">
      <span className="size-2 rounded-full bg-red-400" aria-hidden />
      Most nem fogadunk rendelést, de az étlapot addig is megnézheted.
    </p>
  );
}

/** Four dishes with photo and price; each opens the dish on the ordering page. */
export async function HeroDishes() {
  const { menu } = await loadHome();
  const dishes = HERO_DISHES.map((id) => menu.products.find((p) => p.id === id)).filter((p) => p && productImage(p));
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4">
      {dishes.map((p, i) => (
        <li key={p!.id} className="rise" style={{ "--d": `${200 + i * 80}ms` } as React.CSSProperties}>
          <Link
            href={productHref(p!.id)}
            className="group block overflow-hidden rounded-3xl border border-white/10 bg-white/[.04] transition hover:border-tertiary/40"
          >
            <span className="block aspect-square overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={productImage(p!)}
                alt={p!.name}
                width={222}
                height={222}
                fetchPriority={i < 2 ? "high" : "auto"}
                className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </span>
            <span className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4">
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-white sm:text-base">{p!.name}</span>
                <span className="block text-sm text-tertiary">{huf(p!.price)}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-mute transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HeroDishesFallback() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4" aria-busy="true">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-white/[.04]" />
      ))}
    </div>
  );
}

export async function LiveMenu({ intro }: { intro: ReactNode }) {
  const { menu } = await loadHome();
  const active = new Set(menu.categories.map((c) => c.id));
  const order = new Map(menu.categories.map((c) => [c.id, c.sortOrder]));
  const tabs: ShowcaseTab[] = SHOWCASE.map((t) => ({
    id: t.id,
    label: t.label,
    items: menu.products
      .filter((p) => t.categories.includes(p.categoryId) && active.has(p.categoryId))
      .sort((a, b) => (order.get(a.categoryId) ?? 0) - (order.get(b.categoryId) ?? 0) || a.sortOrder - b.sortOrder)
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        badges: p.badges,
        available: p.available,
        photo: productImage(p),
      })),
  })).filter((t) => t.items.length > 0);
  return <MenuShowcase tabs={tabs} intro={intro} />;
}

export function LiveMenuFallback({ intro }: { intro: ReactNode }) {
  return (
    <>
      {intro}
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Étlap betöltése">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="glass h-72 animate-pulse rounded-3xl" />
        ))}
      </div>
    </>
  );
}

export async function Delivery() {
  const { menu, now } = await loadHome();
  const byFee = new Map<number, string[]>();
  for (const z of [...menu.zones].sort((a, b) => a.fee - b.fee)) byFee.set(z.fee, [...(byFee.get(z.fee) ?? []), z.city]);
  const { state, weekHours, specialDays, phone, minOrderValue } = menu.store;
  // Which weekday rows this week are holiday changes.
  const today = localDateKey(new Date(), TIME_ZONE);
  const specialByWeekday = new Map<number, string>();
  for (let offset = 0; offset < 7; offset++) {
    const s = specialDays.find((x) => x.date === addDays(today, offset));
    if (s) specialByWeekday.set((now.weekday + offset) % 7, s.note || "ünnepi nyitvatartás");
  }
  const minimum = minOrderValue > 0 ? `A minimum rendelési érték ${huf(minOrderValue)}.` : "Nincs minimum rendelési érték.";

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.15fr_.85fr]">
      <div data-reveal="left" className="glow-card glass relative overflow-hidden rounded-[2rem] p-7 sm:p-10">
        <p className="text-sm font-semibold tracking-[.3em] text-ember uppercase">Szállítás</p>
        <h2 className="mt-4 rune text-3xl text-white sm:text-4xl">Monor és környéke.</h2>
        <p className="mt-3 text-mute">{minimum} A díjat a pénztár a címed alapján automatikusan számolja.</p>

        <ul className="mt-8 divide-y divide-white/5">
          {[...byFee].map(([fee, cities]) => (
            <li key={fee} className="flex items-center justify-between gap-4 py-4">
              <span className="flex min-w-0 items-start gap-3">
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-xl ${fee === 0 ? "bg-emerald-400/10 text-emerald-300" : "bg-ember/10 text-flame"}`}
                >
                  {fee === 0 ? <MapPin className="size-4" aria-hidden /> : <Route className="size-4" aria-hidden />}
                </span>
                {cities.length === 1 ? (
                  <span className="self-center text-lg font-semibold text-white">{cities[0]}</span>
                ) : (
                  <span className="flex flex-wrap gap-2">
                    {cities.map((c) => (
                      <span key={c} className="rounded-lg border border-white/10 px-2.5 py-1 text-sm text-tertiary">
                        {c}
                      </span>
                    ))}
                  </span>
                )}
              </span>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap ${fee === 0 ? "bg-emerald-400/10 text-emerald-300" : "bg-ember/10 text-flame"}`}
              >
                {fee === 0 ? "Ingyenes" : huf(fee)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-2xl bg-white/[.03] p-4">
            <Banknote className="size-5 text-tertiary" aria-hidden />
            <span className="text-sm text-tertiary">Készpénz a futárnál</span>
          </div>
          <div className="flex items-center gap-3 rounded-2xl bg-white/[.03] p-4">
            <CreditCard className="size-5 text-tertiary" aria-hidden />
            <span className="text-sm text-tertiary">Bankkártya a futárnál</span>
          </div>
        </div>
      </div>

      <div data-reveal="right" className="flex flex-col gap-6">
        <div className="glow-card glass rounded-[2rem] p-7 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="rune text-xl text-white">Nyitvatartás</h3>
            <Pill open={state.open}>{statusText(state, weekHours, now)}</Pill>
          </div>
          {specialDays.length > 0 && <HolidayNotice days={specialDays} />}
          <ul className="mt-5 space-y-1 text-sm">
            {WEEK_ORDER.map((d) => (
              <li
                key={d}
                className={`flex items-center justify-between rounded-xl px-3 py-2 ${d === now.weekday ? "bg-white/[.06] text-white" : "text-mute"}`}
              >
                <span className={d === now.weekday ? "font-semibold" : ""}>
                  {DAY_NAMES[d]}
                  {d === now.weekday && <span className="ml-2 text-[11px] text-flame">ma</span>}
                  {specialByWeekday.has(d) && <span className="ml-2 text-[11px] text-ember">✦ {specialByWeekday.get(d)}</span>}
                </span>
                <span className="tabular-nums">{dayHoursText(weekHours, d).replaceAll("–", " – ")}</span>
              </li>
            ))}
          </ul>
        </div>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="glow-card glass group flex items-center justify-between rounded-[2rem] p-7 transition-transform duration-500 hover:-translate-y-1 sm:p-8"
        >
          <span>
            <span className="block text-xs tracking-widest text-mute uppercase">Elvitelre is, itt vagyunk</span>
            <span className="mt-1 block text-xl font-semibold text-white">{ADDRESS_SHORT}</span>
          </span>
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-flame transition-transform duration-500 group-hover:scale-110">
            <MapPin className="size-5" aria-hidden />
          </span>
        </a>
        <a
          href={`tel:${phone}`}
          className="glow-card glass group flex items-center justify-between rounded-[2rem] p-7 transition-transform duration-500 hover:-translate-y-1 sm:p-8"
        >
          <span>
            <span className="block text-xs tracking-widest text-mute uppercase">Inkább telefonálnál?</span>
            <span className="mt-1 block text-2xl font-semibold text-white">{formatHungarianPhone(phone)}</span>
          </span>
          <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-flame to-ember text-ink transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12">
            <Phone className="size-5" aria-hidden />
          </span>
        </a>
      </div>
    </div>
  );
}

export function DeliveryFallback() {
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.15fr_.85fr]" aria-busy="true">
      <div className="glass h-[28rem] animate-pulse rounded-[2rem]" />
      <div className="glass h-[28rem] animate-pulse rounded-[2rem]" />
    </div>
  );
}

export async function FooterHours() {
  const { menu } = await loadHome();
  return <>{summarizeHours(menu.store.openingHours).join(", ")}</>;
}
