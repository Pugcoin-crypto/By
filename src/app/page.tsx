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
import { Logo, SiteNav } from "@/components/home/site-nav";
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
    <p data-reveal style={d(delay)} className="font-display text-sm font-semibold tracking-[.3em] text-ember uppercase">
      {children}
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
                <span className="rounded-full bg-gradient-to-r from-flame to-ember px-2.5 py-1 font-display font-semibold text-ink">ÚJ</span>
                Mostantól online is rendelhetsz
              </div>
              <h1 style={d(80)} className="rise font-display text-[2.75rem] leading-[1.02] font-bold tracking-[-.035em] text-white sm:text-6xl lg:text-[5.25rem]">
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

            {/* Phone mockup of the real ordering page */}
            <div style={d(200)} className="rise-scale relative mx-auto w-full max-w-[22rem] lg:max-w-none">
              <div className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(circle,rgba(255,122,26,.35),transparent_65%)] blur-2xl" />
              <div className="tilt relative mx-auto w-[18.5rem] sm:w-[20rem]" data-tilt="8">
                <div className="rounded-[2.6rem] border border-white/15 bg-gradient-to-b from-[#2a221b] to-[#0f0c09] p-2.5 shadow-[0_40px_120px_-30px_rgba(255,122,26,.55)]">
                  <div className="relative overflow-hidden rounded-[2.1rem] bg-ink">
                    <div className="absolute top-2 left-1/2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
                    <div className="px-4 pt-11 pb-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[10px] tracking-[.25em] text-mute uppercase">Erden&apos;s · Monor</p>
                          <p className="font-display text-lg font-semibold text-white">Mit ennél ma?</p>
                        </div>
                        <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-[10px] font-medium text-emerald-300">
                          <span className="size-1.5 rounded-full bg-emerald-400" />
                          Online
                        </span>
                      </div>
                      <div className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto text-[11px] font-medium">
                        <span className="shrink-0 rounded-full bg-tertiary px-3 py-1.5 text-ink">Kebab tál</span>
                        <span className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-tertiary/80">Dürüm</span>
                        <span className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-tertiary/80">Pita</span>
                        <span className="shrink-0 rounded-full bg-white/5 px-3 py-1.5 text-tertiary/80">Italok</span>
                      </div>
                      <div className="relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#3a2a1c] via-[#22180f] to-[#120d09] p-4">
                        <div className="absolute -top-6 -right-6 size-28 rounded-full bg-ember/30 blur-2xl" />
                        <div className="relative h-28 overflow-hidden rounded-xl">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="/home/sima-tal-wide.webp" alt="Sima kebab tál hasábburgonyával és szósszal" className="size-full scale-105 object-cover" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                          <span className="steam" style={{ left: "38%", top: 20 }} />
                          <span className="steam" style={{ left: "52%", top: 12, animationDelay: "1.2s" }} />
                          <span className="steam" style={{ left: "64%", top: 22, animationDelay: "2.4s" }} />
                        </div>
                        <div className="relative mt-2 flex items-end justify-between">
                          <div>
                            <p className="font-display text-base font-semibold text-white">Sima tál</p>
                            <p className="text-[11px] text-mute">Csirke · hasábburgonya · fokhagymás</p>
                          </div>
                          <p className="font-display text-base font-bold whitespace-nowrap text-flame">3&nbsp;380&nbsp;Ft</p>
                        </div>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center justify-between rounded-xl bg-white/[.04] px-3 py-2.5">
                          <span className="text-xs text-tertiary">Borjúhús</span>
                          <span className="text-[11px] font-medium text-flame">+500 Ft</span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-white/[.04] px-3 py-2.5">
                          <span className="text-xs text-tertiary">Cheddar sajtszósz</span>
                          <span className="text-[11px] font-medium text-flame">+480 Ft</span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-flame via-ember to-chili px-4 py-3 text-ink">
                        <span className="font-display text-sm font-semibold">Kosárba</span>
                        <span className="font-display text-sm font-bold">4&nbsp;360&nbsp;Ft</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="float glass absolute top-[29%] -left-6 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-2xl sm:flex lg:-left-40">
                  <span className="grid size-8 place-items-center rounded-lg bg-emerald-400/15 text-emerald-300">
                    <Bike className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[10px] text-mute">Monoron belül</p>
                    <p className="font-display text-sm font-semibold text-white">Ingyenes szállítás</p>
                  </div>
                </div>
                <div className="float-2 glass absolute top-6 -right-4 hidden items-center gap-2 rounded-2xl px-3 py-2 shadow-2xl sm:flex lg:-right-14">
                  <Flame className="size-4 text-flame" aria-hidden />
                  <p className="font-display text-xs font-semibold text-white">Frissen sütve</p>
                </div>
                <div className="float-3 glass absolute -right-6 bottom-20 hidden items-center gap-2.5 rounded-2xl px-3.5 py-2.5 shadow-2xl sm:flex lg:-right-20">
                  <span className="grid size-8 place-items-center rounded-lg bg-ember/15 text-flame">
                    <RadioTower className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[10px] text-mute">Élő követés</p>
                    <p className="font-display text-sm font-semibold text-white">Úton hozzád</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ marquee */}
        <div aria-hidden className="relative border-y border-white/5 bg-coal/60 py-5">
          <div className="marquee overflow-hidden">
            <div className="marquee-track flex w-max items-center gap-10 font-display text-2xl font-semibold tracking-tight whitespace-nowrap text-white/80 uppercase sm:text-3xl">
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
              <h2 data-reveal style={d(80)} className="mt-4 font-display text-4xl font-bold tracking-[-.03em] text-white sm:text-5xl">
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
                  <h3 className="mt-6 font-display text-xl font-semibold text-white">{title}</h3>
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
              <h2 data-reveal style={d(80)} className="mt-4 font-display text-4xl font-bold tracking-[-.03em] text-white sm:text-5xl">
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
                  <h3 className="mt-6 font-display text-2xl font-semibold text-white">{s.title}</h3>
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
                <h2 data-reveal style={d(80)} className="mt-4 font-display text-4xl leading-[1.05] font-bold tracking-[-.03em] text-white sm:text-5xl">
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
            className="relative overflow-hidden rounded-[2.5rem] border border-ember/30 bg-gradient-to-br from-[#2b1a0d] via-[#1a110a] to-ink px-6 py-16 text-center sm:px-16 sm:py-24"
          >
            <div className="absolute inset-0 opacity-70" aria-hidden>
              <div className="absolute top-0 left-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-ember/40 blur-[100px]" />
              <div className="grid-fade absolute inset-0" />
            </div>
            <div className="relative">
              <span className="float mx-auto mb-6 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-flame via-ember to-chili text-ink shadow-[0_20px_60px_-10px_rgba(255,122,26,.8)]">
                <Flame className="size-8" strokeWidth={2.2} aria-hidden />
              </span>
              <h2 className="mx-auto max-w-3xl font-display text-4xl leading-[1.05] font-bold tracking-[-.035em] text-white sm:text-6xl">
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
            <a href="#top" className="group flex items-center gap-2.5">
              <Logo />
              <span className="font-display text-lg font-bold tracking-[.18em] text-white uppercase">Erden&apos;s</span>
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-mute">
              Kebab tál, dürüm, pita és ropogós falatok Monoron, elvitelre és házhozszállítással.
            </p>
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold tracking-[.2em] text-white uppercase">Oldal</h3>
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
            <h3 className="font-display text-sm font-semibold tracking-[.2em] text-white uppercase">Kapcsolat</h3>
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
            <h3 className="font-display text-sm font-semibold tracking-[.2em] text-white uppercase">Rendelés</h3>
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
    <h2 data-reveal style={d(80)} className="mt-4 font-display text-4xl font-bold tracking-[-.03em] text-white sm:text-5xl">
      A kedvencek, <span className="text-fire">egy pillantásra.</span>
    </h2>
    <p data-reveal style={d(160)} className="mt-5 text-lg text-mute">
      A feltéteket, a szószokat és az extrákat a rendelőoldalon állíthatod be.
    </p>
  </div>
);
