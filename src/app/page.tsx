import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Beef,
  Bike,
  Clock,
  Droplets,
  Flame,
  Leaf,
  MapPin,
  Phone,
  Radar,
  RadioTower,
  ShoppingBag,
  SlidersHorizontal,
  Sparkle,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { HomeEffects } from "@/components/home/home-effects";
import {
  Delivery,
  DeliveryFallback,
  FooterHours,
  HeroStats,
  HeroStatsFallback,
  LiveMenu,
  LiveMenuFallback,
  Stats,
  StatusPill,
  StatusPillFallback,
} from "@/components/home/live";
import { Brand, Logo, SiteNav } from "@/components/home/site-nav";
import { seedSettings } from "@/lib/menu-seed";
import { formatHungarianPhone } from "@/lib/phone";

export const metadata: Metadata = {
  title: "Erden's Kebab · Monor — kebab tál, dürüm, pita | Online rendelés",
};

const PHONE = seedSettings.phone;
const PHONE_LABEL = formatHungarianPhone(PHONE);
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const FEATURES = [
  { Icon: SlidersHorizontal, title: "Teljesen testreszabható", text: "Saláta, répa, lilakáposzta, hagyma: bármelyiket kiveheted. A csípős és a fokhagymás szósz alapból jár." },
  { Icon: Beef, title: "Csirke vagy borjú", text: "Mindenhez választhatsz borjúhúst +500 Ft-ért, és ha nagyon éhes vagy, extra húst is kérhetsz bele." },
  { Icon: Droplets, title: "Hat extra szósz", text: "Andalouse, Hannibal, Curry, Samurai, Tartár és meleg Cheddar sajtszósz. Keverd bátran." },
  { Icon: Radar, title: "Élő rendeléskövetés", text: "Látod, mikor fogadtuk el, mikor készül és mikor indul hozzád. SMS és regisztráció nélkül." },
  { Icon: Wallet, title: "Fizess a futárnál", text: "Készpénzzel vagy bankkártyával, amikor megérkezik az étel. Online nem kérünk kártyaadatot." },
  { Icon: Leaf, title: "Vega is van", text: "Ropogós falafel tálban, dürümben vagy pitában, ugyanazokkal a friss zöldségekkel és szószokkal." },
];

const STEPS = [
  { title: "Válaszd ki", text: "Tál, dürüm, pita vagy valami ropogós? Böngészd az étlapot, és keress rá a kedvencedre." },
  { title: "Szabd testre", text: "Hús, köret, zöldség, szósz: mindent egy helyen állítasz be, és rögtön látod a végösszeget." },
  { title: "Kövesd élőben", text: "A rendelés után kapsz egy követő oldalt: látod, mikor készül és mikor indul el a futár." },
];

const MARQUEE = ["Kebab tál", "Dürüm", "Pita", "Falafel", "Rántott sajt", "Chili Cheese Nuggets", "Pisztáciás baklava", "Ayran"];

function Eyebrow({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <p data-reveal style={d(delay)} className="inline-flex items-center gap-3 font-display text-sm font-semibold tracking-[.3em] text-ember uppercase">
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

export default function Home() {
  return (
    <div className="home flex flex-1 flex-col font-sans">
      <HomeEffects />
      <SiteNav status={status} phone={PHONE} phoneLabel={PHONE_LABEL} />

      <main id="top">
        {/* ------------------------------------------------------------ hero */}
        <section className="relative isolate overflow-hidden pt-32 pb-20 sm:pt-40 lg:pb-32">
          <div className="absolute inset-0 -z-10" aria-hidden>
            <div className="blob blob-1" />
            <div className="blob blob-2" />
            <div className="blob blob-3" />
            <div className="grid-fade absolute inset-0" />
            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-ink" />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 lg:grid-cols-[1.1fr_.9fr]">
            <div>
              <div className="rise mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1.5 pr-4 pl-1.5 text-xs font-medium text-tertiary backdrop-blur">
                <span className="rounded-full bg-white px-2.5 py-1 font-display font-semibold text-ink">ÚJ</span>
                Mostantól online is rendelhetsz
              </div>
              <h1 style={d(80)} className="rise rune text-[2.6rem] leading-[1.05] text-white sm:text-6xl lg:text-[4.5rem]">
                Kebab, ahogy
                <br />
                <span className="text-fire">Monor szereti.</span>
              </h1>
              <p style={d(160)} className="rise mt-6 max-w-xl text-lg leading-relaxed text-mute sm:text-xl">
                Szaftos csirke- vagy borjúhús, friss zöldség, házi szószok. Rakd össze a sajátodat pár kattintással, és{" "}
                <span className="text-tertiary">Monoron belül ingyen</span> visszük ki. A fizetést a futárnál intézed.
              </p>
              <div style={d(240)} className="rise mt-10 flex flex-col gap-3 sm:flex-row">
                <Link href="/rendeles" data-ripple className="btn btn-fire inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 font-display text-base font-semibold text-ink">
                  <ShoppingBag className="size-5" aria-hidden /> Rendelj most
                </Link>
                <a
                  href="#etlap"
                  data-ripple
                  className="btn group inline-flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[.04] px-7 py-4 font-display text-base font-medium text-white backdrop-blur hover:border-white/25 hover:bg-white/[.08]"
                >
                  Nézd meg az étlapot <ArrowDown className="size-4 transition-transform duration-300 group-hover:translate-y-0.5" aria-hidden />
                </a>
              </div>
              <Suspense fallback={<HeroStatsFallback />}>
                <HeroStats />
              </Suspense>
            </div>

            {/* The restaurant's logo, large, with floating badges */}
            <div style={d(120)} className="rise-scale relative order-first mx-auto w-full max-w-[17rem] sm:max-w-[22rem] lg:order-none lg:max-w-[30rem]">
              <div aria-hidden className="absolute inset-[-12%] -z-10 rounded-full bg-[radial-gradient(circle,rgba(141,114,80,.45),transparent_62%)] blur-2xl" />
              <div aria-hidden className="absolute inset-[4%] -z-10 rotate-45 rounded-[2.5rem] border border-tertiary/15" />
              <div aria-hidden className="absolute inset-[14%] -z-10 rotate-45 rounded-[2rem] border border-tertiary/10" />
              <div className="tilt relative px-6 py-10 sm:py-14" data-tilt="6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/logo.png" alt="Erden's Kebab logó" width={900} height={569} className="w-full drop-shadow-[0_0_40px_rgba(210,191,166,.25)]" />
              </div>

              <div className="float glass absolute top-[18%] -left-10 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-2xl lg:flex xl:-left-24">
                <span className="grid size-8 place-items-center rounded-lg bg-white/10 text-white">
                  <Bike className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[10px] text-mute">Monoron belül</p>
                  <p className="font-display text-sm font-semibold text-white">Ingyenes szállítás</p>
                </div>
              </div>
              <div className="float-2 glass absolute top-2 -right-2 hidden items-center gap-2 rounded-2xl px-3 py-2 shadow-2xl lg:flex xl:-right-10">
                <Flame className="size-4 text-flame" aria-hidden />
                <p className="font-display text-xs font-semibold text-white">Frissen a nyársról</p>
              </div>
              <div className="float-3 glass absolute -right-2 -bottom-6 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-2xl lg:flex xl:-right-16">
                <span className="grid size-8 place-items-center rounded-lg bg-white/10 text-white">
                  <RadioTower className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-[10px] text-mute">Élő követés</p>
                  <p className="font-display text-sm font-semibold text-white">Úton hozzád</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ marquee */}
        <div aria-hidden className="relative border-y border-white/5 bg-coal/60 py-5">
          <div className="marquee overflow-hidden">
            <div className="marquee-track rune flex w-max items-center gap-10 text-2xl whitespace-nowrap text-white/80 sm:text-3xl">
              {[...MARQUEE, ...MARQUEE].map((w, i) => (
                <span key={i} className="flex items-center gap-10">
                  <span className={i % 2 ? "text-fire" : ""}>{w}</span>
                  <Sparkle className="size-5 text-ember" />
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------ features */}
        <section id="miert" className="relative scroll-mt-24 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>Miért az Erden&apos;s</Eyebrow>
              <h2 data-reveal style={d(80)} className="mt-4 rune text-4xl leading-[1.1] text-white sm:text-5xl">
                Minden falat úgy, <span className="text-fire">ahogy te kéred.</span>
              </h2>
              <p data-reveal style={d(160)} className="mt-5 text-lg leading-relaxed text-mute">
                Nem kell telefonon betűzni, mit kérsz bele. Kattints, szabd testre, és kövesd a rendelésed útját.
              </p>
            </div>
            <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ Icon, title, text }, i) => (
                <article
                  key={title}
                  data-reveal
                  style={d((i % 3) * 80)}
                  className="glow-card glass group rounded-3xl p-7 transition-transform duration-500 hover:-translate-y-1"
                >
                  <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-flame/25 to-ember/10 text-flame ring-1 ring-ember/30 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <h3 className="rune mt-6 text-xl text-white">{title}</h3>
                  <p className="mt-2 leading-relaxed text-mute">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ menu */}
        <section id="etlap" className="relative scroll-mt-24 overflow-hidden py-24 sm:py-32">
          <div className="absolute inset-x-0 top-0 -z-10 h-[40rem] bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(141,114,80,.22),transparent)]" aria-hidden />
          <div className="mx-auto max-w-6xl px-4">
            <Suspense fallback={<LiveMenuFallback intro={menuIntro} />}>
              <LiveMenu intro={menuIntro} />
            </Suspense>
            <div data-reveal className="mt-12 flex flex-col items-center justify-center gap-4 text-center sm:flex-row">
              <Link href="/rendeles" data-ripple className="btn btn-fire inline-flex items-center gap-2 rounded-2xl px-7 py-4 font-display font-semibold text-ink">
                Teljes étlap és rendelés <ArrowRight className="size-5" aria-hidden />
              </Link>
              <p className="text-sm text-mute">Borjúhús +500 Ft · Extra csirkehús +990 Ft · Extra borjúhús +1&nbsp;200 Ft</p>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ how it works */}
        <section id="hogyan" className="relative scroll-mt-24 py-24 sm:py-32">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto max-w-2xl text-center">
              <Eyebrow>Hogyan működik</Eyebrow>
              <h2 data-reveal style={d(80)} className="mt-4 rune text-4xl leading-[1.1] text-white sm:text-5xl">
                Három lépés, <span className="text-fire">és már készül.</span>
              </h2>
            </div>
            <ol className="relative mt-16 grid gap-6 lg:grid-cols-3">
              <li aria-hidden className="absolute top-14 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-ember/50 to-transparent lg:block" />
              {STEPS.map((s, i) => (
                <li key={s.title} data-reveal style={d(i * 120)} className="tilt glow-card glass relative rounded-3xl p-8" data-tilt="6">
                  <span className="relative grid size-14 place-items-center rounded-2xl bg-ink font-display text-xl font-bold text-flame ring-1 ring-ember/40">
                    0{i + 1}
                  </span>
                  <h3 className="rune mt-6 text-2xl text-white">{s.title}</h3>
                  <p className="mt-3 leading-relaxed text-mute">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------------ stats */}
        <section aria-label="Számokban" className="relative py-20">
          <div className="mx-auto max-w-6xl px-4">
            <div data-reveal="scale" className="glass relative overflow-hidden rounded-[2rem] px-6 py-12 sm:px-12">
              <div className="absolute -top-20 -left-20 size-72 rounded-full bg-ember/20 blur-3xl" aria-hidden />
              <div className="absolute -right-16 -bottom-24 size-72 rounded-full bg-secondary/30 blur-3xl" aria-hidden />
              <Suspense fallback={<div className="h-40" />}>
                <Stats />
              </Suspense>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ photo band */}
        <section aria-label="Frissen a nyárson" className="relative isolate overflow-hidden">
          <div className="relative h-[22rem] overflow-hidden sm:h-[28rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/home/nyars.webp"
              alt="Kebabhús a nyárson, frissen sütve"
              data-parallax
              loading="lazy"
              className="absolute inset-x-0 -top-16 h-[calc(100%+8rem)] w-full object-cover will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink/95 via-ink/55 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/80" />
            <div className="relative mx-auto flex h-full max-w-6xl items-center px-4">
              <div className="max-w-lg">
                <Eyebrow>Egyenesen a nyársról</Eyebrow>
                <h2 data-reveal style={d(80)} className="mt-4 rune text-4xl leading-[1.1] text-white sm:text-5xl">
                  Lassan sül, <span className="text-fire">vékonyan szeljük.</span>
                </h2>
                <p data-reveal style={d(160)} className="mt-5 text-lg text-tertiary/80">
                  Csirke vagy borjú, egyenesen a forgó nyársról a tálba, dürümbe vagy pitába.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ delivery + hours */}
        <section id="szallitas" className="relative scroll-mt-24 overflow-x-clip py-24 sm:py-32">
          <Suspense fallback={<DeliveryFallback />}>
            <Delivery />
          </Suspense>
        </section>

        {/* ------------------------------------------------------------ CTA */}
        <section className="relative mx-auto w-full max-w-6xl px-4 pb-24 sm:pb-32">
          <div
            data-reveal="scale"
            className="relative overflow-hidden rounded-[2.5rem] border border-tertiary/20 bg-gradient-to-br from-[#1f1b16] via-[#121010] to-ink px-6 py-16 text-center sm:px-16 sm:py-24"
          >
            <div className="absolute inset-0 opacity-70" aria-hidden>
              <div className="absolute top-0 left-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-secondary/35 blur-[100px]" />
              <div className="grid-fade absolute inset-0" />
            </div>
            <div className="relative">
              <span className="float mx-auto mb-8 block w-fit">
                <Logo className="size-20 drop-shadow-[0_0_30px_rgba(210,191,166,.35)]" />
              </span>
              <h2 className="mx-auto max-w-3xl rune text-4xl leading-[1.1] text-white sm:text-6xl">
                Éhes vagy? <span className="text-fire">Mi már gyújtjuk a grillt.</span>
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-lg text-tertiary/80">Rendelj most, és kövesd élőben, ahogy a vacsorád elindul hozzád.</p>
              <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  href="/rendeles"
                  data-ripple
                  className="btn btn-fire inline-flex w-full items-center justify-center gap-2 rounded-2xl px-8 py-4 font-display text-lg font-semibold text-ink sm:w-auto"
                >
                  <ShoppingBag className="size-5" aria-hidden /> Rendelj online
                </Link>
                <a
                  href={`tel:${PHONE}`}
                  data-ripple
                  className="btn inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-8 py-4 font-display text-lg font-medium text-white backdrop-blur hover:bg-white/10 sm:w-auto"
                >
                  <Phone className="size-5" aria-hidden /> Hívj fel
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ------------------------------------------------------------ footer */}
      <footer className="border-t border-white/5 bg-coal/50">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <a href="#top" className="group inline-block" aria-label="Erden's Kebab – az oldal teteje">
              <Brand size="footer" />
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">
              Kebab tál, dürüm, pita és ropogós falatok Monoron, elvitelre és házhozszállítással.
            </p>
          </div>
          <div>
            <h3 className="rune text-base tracking-[.15em] text-white">Oldal</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ["#etlap", "Étlap"],
                ["#miert", "Miért mi"],
                ["#hogyan", "Hogyan működik"],
                ["#szallitas", "Szállítás"],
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
            <h3 className="rune text-base tracking-[.15em] text-white">Kapcsolat</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-mute">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-secondary" aria-hidden /> Monor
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
            <h3 className="rune text-base tracking-[.15em] text-white">Rendelés</h3>
            <p className="mt-4 text-sm text-mute">Online, pár kattintással. Fizetés a futárnál.</p>
            <Link href="/rendeles" data-ripple className="btn btn-fire mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-3 font-display text-sm font-semibold text-ink">
              Rendelj online <ArrowUpRight className="size-4" aria-hidden />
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
    <h2 data-reveal style={d(80)} className="mt-4 rune text-4xl leading-[1.1] text-white sm:text-5xl">
      A kedvencek, <span className="text-fire">egy pillantásra.</span>
    </h2>
    <p data-reveal style={d(160)} className="mt-5 text-lg text-mute">
      A feltéteket, a szószokat és az extrákat a rendelőoldalon állíthatod be.
    </p>
  </div>
);
