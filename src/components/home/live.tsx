import "server-only";
import { Banknote, CreditCard, MapPin, Phone, Route } from "lucide-react";
import { connection } from "next/server";
import { cache } from "react";
import { localTime } from "@/lib/hours";
import { DAY_NAMES, dayHoursText, openDayCount, statusText, summarizeHours, WEEK_ORDER } from "@/lib/hours-format";
import { formatHungarianPhone } from "@/lib/phone";
import { productImage } from "@/lib/product-photos";
import { getPublicMenu } from "@/server/public-menu";
import { CountUp } from "./count-up";
import { huf } from "./format";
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
const SHOWCASE: Record<string, string> = {
  "kebab-tal": "Kebab tál",
  durum: "Dürüm",
  pita: "Pita",
  ropogos: "Ropogós",
  baklava: "Baklava",
  italok: "Italok",
};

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
  return <Pill open={menu.store.state.open}>{statusText(menu.store.state, menu.store.openingHours, now)}</Pill>;
}

export function StatusPillFallback() {
  return (
    <span className="flex h-[30px] w-36 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3">
      <span className="size-2 rounded-full bg-white/20" />
    </span>
  );
}

export async function HeroStats() {
  const { menu } = await loadHome();
  const [first] = summarizeHours(menu.store.openingHours);
  const cut = first.lastIndexOf(" ");
  const free = menu.zones.find((z) => z.fee === 0);
  const cheapest = [...menu.zones].sort((a, b) => a.fee - b.fee)[0];
  const stats = [
    { label: first.slice(0, cut), value: first.slice(cut + 1) },
    free ? { label: `${free.city}ban`, value: "0 Ft szállítás" } : { label: "Szállítás", value: cheapest ? `${huf(cheapest.fee)}-tól` : "Átvétel" },
    { label: "Átlagosan", value: `~${(free ?? cheapest)?.etaMinutes ?? 40} perc` },
  ];
  return <StatsList stats={stats} />;
}

export function HeroStatsFallback() {
  return <StatsList stats={[{ label: "Nyitvatartás", value: "…" }, { label: "Szállítás", value: "…" }, { label: "Átlagosan", value: "…" }]} />;
}

function StatsList({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <dl className="rise mt-12 grid max-w-lg grid-cols-3 gap-3 border-t border-white/10 pt-8 sm:gap-4" style={{ "--d": "320ms" } as React.CSSProperties}>
      {stats.map((s) => (
        <div key={s.label}>
          <dt className="text-xs tracking-widest text-mute uppercase">{s.label}</dt>
          <dd className="mt-1 font-display text-base font-semibold whitespace-nowrap text-white sm:text-xl">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export async function LiveMenu({ intro }: { intro: ReactNode }) {
  const { menu } = await loadHome();
  const tabs: ShowcaseTab[] = Object.entries(SHOWCASE)
    .map(([id, label]) => ({
      id,
      label: menu.categories.find((c) => c.id === id) ? label : "",
      items: menu.products
        .filter((p) => p.categoryId === id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          price: p.price,
          badges: p.badges,
          available: p.available,
          photo: productImage(p),
        })),
    }))
    .filter((t) => t.label && t.items.length > 0);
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

export async function Stats() {
  const { menu } = await loadHome();
  const free = menu.zones.find((z) => z.fee === 0);
  const items = [
    { value: menu.products.filter((p) => p.available).length, suffix: "+", label: "tétel az étlapon" },
    { value: menu.zones.length, label: "településre szállítunk" },
    { value: free ? 0 : Math.min(...menu.zones.map((z) => z.fee)), unit: "Ft", label: free ? `szállítás ${free.city}ban` : "legolcsóbb szállítás" },
    { value: openDayCount(menu.store.openingHours), suffix: "/7", label: "nap nyitva" },
  ];
  return (
    <dl className="relative grid grid-cols-2 gap-y-10 lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="flex flex-col-reverse text-center">
          <dt className="mt-2 text-sm tracking-widest text-mute uppercase">{s.label}</dt>
          <dd className="font-display text-5xl font-bold tracking-tight text-white sm:text-6xl">
            <CountUp value={s.value} />
            {s.suffix && <span className="text-ember">{s.suffix}</span>}
            {s.unit && <span className="ml-1 text-3xl text-ember">{s.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export async function Delivery() {
  const { menu, now } = await loadHome();
  const byFee = new Map<number, string[]>();
  for (const z of [...menu.zones].sort((a, b) => a.fee - b.fee)) byFee.set(z.fee, [...(byFee.get(z.fee) ?? []), z.city]);
  const { state, openingHours, phone, minOrderValue } = menu.store;
  const minimum = minOrderValue > 0 ? `A minimum rendelési érték ${huf(minOrderValue)}.` : "Nincs minimum rendelési érték.";

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 lg:grid-cols-[1.15fr_.85fr]">
      <div data-reveal="left" className="glow-card glass relative overflow-hidden rounded-[2rem] p-7 sm:p-10">
        <p className="font-display text-sm font-semibold tracking-[.3em] text-ember uppercase">Szállítás</p>
        <h2 className="mt-4 font-display text-3xl font-bold tracking-[-.03em] text-white sm:text-4xl">Monor és környéke.</h2>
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
                  <span className="self-center font-display text-lg font-semibold text-white">{cities[0]}</span>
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
                className={`shrink-0 rounded-full px-3 py-1 font-display text-sm font-semibold whitespace-nowrap ${fee === 0 ? "bg-emerald-400/10 text-emerald-300" : "bg-ember/10 text-flame"}`}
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
            <h3 className="font-display text-xl font-semibold text-white">Nyitvatartás</h3>
            <Pill open={state.open}>{statusText(state, openingHours, now)}</Pill>
          </div>
          <ul className="mt-5 space-y-1 text-sm">
            {WEEK_ORDER.map((d) => (
              <li
                key={d}
                className={`flex items-center justify-between rounded-xl px-3 py-2 ${d === now.weekday ? "bg-white/[.06] text-white" : "text-mute"}`}
              >
                <span className={d === now.weekday ? "font-semibold" : ""}>
                  {DAY_NAMES[d]}
                  {d === now.weekday && <span className="ml-2 text-[11px] text-flame">ma</span>}
                </span>
                <span className="font-display tabular-nums">{dayHoursText(openingHours, d).replaceAll("–", " – ")}</span>
              </li>
            ))}
          </ul>
        </div>
        <a
          href={`tel:${phone}`}
          className="glow-card glass group flex items-center justify-between rounded-[2rem] p-7 transition-transform duration-500 hover:-translate-y-1 sm:p-8"
        >
          <span>
            <span className="block text-xs tracking-widest text-mute uppercase">Inkább telefonálnál?</span>
            <span className="mt-1 block font-display text-2xl font-semibold text-white">{formatHungarianPhone(phone)}</span>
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
