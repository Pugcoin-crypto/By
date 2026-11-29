import { ArrowRight, ArrowUp, Beef, Clock, Droplets, Leaf, MapPin, Phone, Radar, SlidersHorizontal, Sparkle, Star, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { HomeEffects } from "@/components/home/home-effects";
import {
  Delivery,
  DeliveryFallback,
  FooterHours,
  HeroClosedNote,
  HeroDishes,
  HeroDishesFallback,
  HeroLead,
  HeroLeadFallback,
  LiveMenu,
  LiveMenuFallback,
  StatusPill,
  StatusPillFallback,
} from "@/components/home/live";
import { MarqueeToggle } from "@/components/home/marquee-toggle";
import { Brand, SiteNav } from "@/components/home/site-nav";
import { ADDRESS, GOOGLE_RATING, MAPS_URL } from "@/lib/business";
import { seedSettings } from "@/lib/menu-seed";
import { formatHungarianPhone } from "@/lib/phone";

export const metadata: Metadata = {
  title: "Erden's Kebab · Monor — kebab tál, dürüm, pita | Online rendelés",
  description: "Friss kebab Monoron, kb. 40 perc alatt nálad. Monoron belül ingyenes szállítás, fizetés készpénzzel vagy kártyával a futárnál.",
};

const PHONE = seedSettings.phone;
const PHONE_LABEL = formatHungarianPhone(PHONE);
const ORDER_LABEL = "Étlap és rendelés";
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const FEATURES = [
  { Icon: SlidersHorizontal, title: "Kiveheted, ami nem kell", text: "Saláta, répa, lilakáposzta, hagyma: bármelyiket kiveheted. A csípős és a fokhagymás szósz alapból jár." },
  { Icon: Beef, title: "Csirke vagy borjú", text: "Mindenhez kérhetsz borjúhúst +500 Ft-ért, és ha nagyon éhes vagy, extra húst is." },
  { Icon: Droplets, title: "Hat extra szósz", text: "Andalouse, Hannibal, Curry, Samurai, Tartár és meleg Cheddar sajtszósz." },
  { Icon: Radar, title: "Látod, hol tart", text: "A rendelés után egy oldalon követed, mikor készül és mikor indul. Regisztráció nélkül." },
  { Icon: Wallet, title: "Fizetés a futárnál", text: "Készpénzzel vagy bankkártyával, amikor megérkezik az étel. Online nem kérünk kártyaadatot." },
  { Icon: Leaf, title: "Vega is van", text: "Falafel tálban, dürümben vagy pitában, ugyanazokkal a zöldségekkel és szószokkal." },
];

const STEPS = [
  { title: "Válassz", text: "Tál, dürüm, pita vagy valami ropogós. Keress rá a kedvencedre az étlapon." },
  { title: "Állítsd be", text: "Hús, köret, zöldség, szósz egy helyen, és rögtön látod a végösszeget." },
  { title: "Kövesd", text: "A rendelés után látod, mikor készül és mikor indul el a futár." },
];

const MARQUEE = ["Kebab tál", "Dürüm", "Pita", "Falafel", "Rántott sajt", "Chili Cheese Nuggets", "Pisztáciás baklava", "Ayran"];

function Eyebrow({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <p data-reveal style={d(delay)} className="inline-flex items-center gap-3 text-xs font-semibold tracking-[.3em] text-ember uppercase">
      <span aria-hidden className="size-1.5 rotate-45 bg-ember" />
      {children}
      <span aria-hidden className="size-1.5 rotate-45 bg-ember" />
    </p>
  );
}

const status = (
  <Suspense fallback={<StatusPillFallback />}>
    <StatusPill />
  </Suspense>
);

const primaryBtn = "btn btn-fire inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-base font-semibold text-ink";
const secondaryBtn =
  "btn inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[.04] px-7 py-4 text-base font-medium text-white hover:border-white/30 hover:bg-white/[.08]";

export default function Home() {
  return (
    <div className="home flex flex-1 flex-col font-sans">
      <HomeEffects />
      <SiteNav status={status} phone={PHONE} phoneLabel={PHONE_LABEL} orderLabel={ORDER_LABEL} />

      <main id="top">
        {/* ------------------------------------------------------------ hero */}
        <section className="relative isolate overflow-hidden pt-28 pb-14 sm:pt-36 lg:pb-20">
          <div className="absolute inset-0 -z-10" aria-hidden>
            <div className="blob blob-1" />
            <div className="blob blob-2" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
            <div>
              <div className="rise w-fit">{status}</div>
              <h1 style={d(80)} className="rise rune mt-5 text-5xl leading-[1.05] text-white sm:text-6xl lg:text-7xl">
                Friss kebab
                <br />
                Monoron.
              </h1>
              <Suspense fallback={<HeroLeadFallback />}>
                <HeroLead />
              </Suspense>
              <div style={d(240)} className="rise mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/rendeles" data-ripple className={primaryBtn}>
                  {ORDER_LABEL} <ArrowRight className="size-5" aria-hidden />
                </Link>
                <a href={`tel:${PHONE}`} data-ripple className={secondaryBtn}>
                  <Phone className="size-5" aria-hidden /> {PHONE_LABEL}
                </a>
              </div>
              <Suspense fallback={null}>
                <HeroClosedNote />
              </Suspense>
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                style={d(320)}
                className="rise mt-6 inline-flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] px-4 py-2.5 text-sm text-tertiary transition hover:border-white/25 hover:text-white"
              >
                <span className="flex gap-0.5 text-flame" aria-hidden>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star key={i} className="size-4 fill-current" />
                  ))}
                </span>
                <span>
                  <strong className="font-semibold text-white">{GOOGLE_RATING.score}</strong> · {GOOGLE_RATING.count} értékelés a Google-on
                </span>
              </a>
            </div>

            <Suspense fallback={<HeroDishesFallback />}>
              <HeroDishes />
            </Suspense>
          </div>
        </section>

        {/* ------------------------------------------------------------ marquee */}
        <div className="marquee-wrap relative border-y border-white/5 bg-coal/60 py-4">
          <div aria-hidden className="marquee overflow-hidden">
            <div className="marquee-track rune flex w-max items-center gap-10 text-2xl whitespace-nowrap text-white/80 sm:text-3xl">
              {[...MARQUEE, ...MARQUEE].map((w, i) => (
                <span key={i} className="flex items-center gap-10">
                  <span className={i % 2 ? "text-tertiary" : ""}>{w}</span>
                  <Sparkle className="size-5 text-ember" />
                </span>
              ))}
            </div>
          </div>
          <MarqueeToggle />
        </div>

        {/* ------------------------------------------------------------ menu */}
        <section id="etlap" className="relative scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <Suspense fallback={<LiveMenuFallback intro={menuIntro} />}>
              <LiveMenu intro={menuIntro} />
            </Suspense>
            <div data-reveal className="mt-10 flex flex-col items-center justify-center gap-4 text-center sm:flex-row">
              <Link href="/rendeles" data-ripple className={primaryBtn}>
                {ORDER_LABEL} <ArrowRight className="size-5" aria-hidden />
              </Link>
              <p className="text-sm text-mute">Borjúhús +500 Ft · Extra csirkehús +990 Ft · Extra borjúhús +1&nbsp;200 Ft</p>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ features */}
        <section id="miert" className="relative scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <Eyebrow>Amit érdemes tudni</Eyebrow>
              <h2 data-reveal style={d(80)} className="rune mt-4 text-4xl leading-[1.1] text-white sm:text-5xl">
                Úgy kapod, ahogy kéred
              </h2>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ Icon, title, text }, i) => (
                <article key={title} data-reveal style={d((i % 3) * 80)} className="glass flex gap-4 rounded-3xl p-5 sm:block sm:p-6">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/5 text-tertiary ring-1 ring-white/10">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="block">
                    <h3 className="text-lg font-semibold text-white sm:mt-5">{title}</h3>
                    <p className="mt-1 leading-relaxed text-mute sm:mt-2">{text}</p>
                  </span>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ how it works */}
        <section id="hogyan" className="relative scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div className="max-w-2xl">
              <Eyebrow>Hogyan működik</Eyebrow>
              <h2 data-reveal style={d(80)} className="rune mt-4 text-4xl leading-[1.1] text-white sm:text-5xl">
                Így rendelsz
              </h2>
            </div>
            <ol className="mt-10 grid gap-4 lg:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} data-reveal style={d(i * 120)} className="glass flex gap-5 rounded-3xl p-6">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-ink text-lg font-bold text-tertiary ring-1 ring-tertiary/30">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-lg font-semibold text-white">{s.title}</span>
                    <span className="mt-1 block leading-relaxed text-mute">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------------ photo band */}
        <section aria-label="Frissen a nyársról" className="relative isolate overflow-hidden">
          <div className="relative h-[18rem] overflow-hidden sm:h-[24rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/home/nyars.webp"
              alt="Kebabhús a nyárson"
              width={1206}
              height={350}
              data-parallax
              loading="lazy"
              className="absolute inset-x-0 -top-16 h-[calc(100%+8rem)] w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/55 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/80" />
            <div className="relative mx-auto flex h-full max-w-6xl items-center px-4">
              <div className="max-w-lg">
                <h2 data-reveal className="rune text-4xl leading-[1.1] text-white sm:text-5xl">
                  Frissen a nyársról
                </h2>
                <p data-reveal style={d(100)} className="mt-4 text-lg text-tertiary/80">
                  Csirke vagy borjú, a forgó nyársról szeletelve a tálba, dürümbe vagy pitába.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ delivery + hours */}
        <section id="szallitas" className="relative scroll-mt-24 overflow-x-clip py-16 sm:py-20">
          <Suspense fallback={<DeliveryFallback />}>
            <Delivery />
          </Suspense>
        </section>
      </main>

      {/* ------------------------------------------------------------ footer */}
      <footer id="kapcsolat" className="scroll-mt-24 border-t border-white/5 bg-coal/50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <a href="#top" className="group inline-block" aria-label="Erden's Kebab – az oldal teteje">
              <Brand size="footer" />
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">Kebab tál, dürüm, pita és ropogós falatok Monoron, elvitelre és házhozszállítással.</p>
          </div>
          <div>
            <h2 className="rune text-base tracking-[.15em] text-white">Oldal</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["#etlap", "Étlap"],
                ["#hogyan", "Így rendelsz"],
                ["#szallitas", "Szállítás és nyitvatartás"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="text-mute transition hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="rune text-base tracking-[.15em] text-white">Kapcsolat</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-mute">
              <li>
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 transition hover:text-white">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-secondary" aria-hidden /> {ADDRESS}
                </a>
              </li>
              <li>
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 transition hover:text-white">
                  <Star className="size-4 shrink-0 fill-current text-secondary" aria-hidden /> {GOOGLE_RATING.score} · {GOOGLE_RATING.count} Google-értékelés
                </a>
              </li>
              <li>
                <a href={`tel:${PHONE}`} className="flex items-center gap-2 transition hover:text-white">
                  <Phone className="size-4 shrink-0 text-secondary" aria-hidden /> {PHONE_LABEL}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 size-4 shrink-0 text-secondary" aria-hidden />
                <span>
                  <Suspense fallback="Nyitvatartás betöltése…">
                    <FooterHours />
                  </Suspense>
                </span>
              </li>
            </ul>
          </div>
          <div>
            <h2 className="rune text-base tracking-[.15em] text-white">Rendelés</h2>
            <p className="mt-4 text-sm text-mute">Fizetés készpénzzel vagy kártyával a futárnál.</p>
            <Link href="/rendeles" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-tertiary hover:text-white">
              {ORDER_LABEL} <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="border-t border-white/5">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 pb-24 text-xs text-mute sm:flex-row sm:pb-6">
            <p>© 2026 Erden&apos;s Kebab · Monor</p>
            <a href="#top" className="group inline-flex items-center gap-1.5 transition hover:text-white">
              Vissza a tetejére <ArrowUp className="size-3.5 transition-transform group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const menuIntro = (
  <div className="max-w-xl">
    <Eyebrow>Étlap</Eyebrow>
    <h2 data-reveal style={d(80)} className="rune mt-4 text-4xl leading-[1.1] text-white sm:text-5xl">
      Étlap és árak
    </h2>
    <p data-reveal style={d(160)} className="mt-4 text-lg text-mute">
      Kattints egy ételre, és már a rendelésnél vagy.
    </p>
  </div>
);
