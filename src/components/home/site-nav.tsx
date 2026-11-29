"use client";

import { ArrowUpRight, Menu, Phone, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

const LINKS = [
  { href: "#etlap", label: "Étlap" },
  { href: "#miert", label: "Miért mi" },
  { href: "#hogyan", label: "Hogyan működik" },
  { href: "#szallitas", label: "Szállítás" },
];

export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/emblem.png" alt="" width={320} height={314} className={`${className} object-contain transition-transform duration-500 group-hover:scale-105`} />
  );
}

/** Emblem + "ERDEN'S KEBAB" lettering from the logo. */
export function Brand({ size = "nav" }: { size?: "nav" | "footer" }) {
  return (
    <span className="flex items-center gap-3">
      <Logo className={size === "nav" ? "size-9" : "size-12"} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/wordmark.png"
        alt="Erden's Kebab"
        width={900}
        height={150}
        className={size === "nav" ? "h-[15px] w-auto sm:h-[18px]" : "h-5 w-auto"}
      />
    </span>
  );
}

export function SiteNav({ status, phone, phoneLabel }: { status: ReactNode; phone: string; phoneLabel: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(scrollY > 20);
      setPastHero(scrollY > innerHeight * 0.8);
      let current = "";
      document.querySelectorAll("main section[id]").forEach((s) => {
        if (s.getBoundingClientRect().top < 140) current = s.id;
      });
      setActive(current);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = matchMedia("(min-width: 768px)");
    const onMq = () => mq.matches && setOpen(false);
    addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.body.style.overflow = "";
      removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div className="mx-auto mt-3 max-w-6xl px-4">
          <nav
            className={`glass flex items-center justify-between gap-4 rounded-2xl px-4 py-3 transition-all duration-500 sm:px-5 ${
              scrolled || open ? "bg-[rgba(14,11,8,.78)] shadow-[0_20px_60px_-20px_rgba(0,0,0,.8)]" : ""
            }`}
          >
            <a href="#top" className="group" aria-label="Erden's Kebab – az oldal teteje">
              <Brand />
            </a>

            <ul className="hidden items-center gap-1 font-display text-sm font-medium md:flex">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className={`rounded-full px-4 py-2 transition hover:bg-white/5 hover:text-white ${
                      active === l.href.slice(1) ? "bg-white/5 text-white" : "text-tertiary/80"
                    }`}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2">
              <span className="hidden lg:flex">{status}</span>
              <Link
                href="/rendeles"
                data-ripple
                className="btn btn-fire hidden items-center gap-1.5 rounded-xl px-4 py-2.5 font-display text-sm font-semibold text-ink sm:inline-flex"
              >
                Rendelj online <ArrowUpRight className="size-4" aria-hidden />
              </Link>
              <button
                onClick={() => setOpen((o) => !o)}
                className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-white transition hover:bg-white/10 md:hidden"
                aria-label={open ? "Menü bezárása" : "Menü megnyitása"}
                aria-expanded={open}
                aria-controls="mobile-menu"
              >
                {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
              </button>
            </div>
          </nav>
        </div>
      </header>

      <div
        id="mobile-menu"
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-0 z-40 bg-ink/90 backdrop-blur-2xl transition-[opacity,visibility] duration-300 md:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <div className="flex h-full flex-col justify-between px-6 pt-28 pb-10">
          <ul className="space-y-2 font-display text-4xl font-semibold text-white">
            {LINKS.map((l, i) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  style={{ transitionDelay: `${60 * (i + 1)}ms` }}
                  className={`block py-2 transition duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div
            style={{ transitionDelay: "300ms" }}
            className={`space-y-3 transition duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"}`}
          >
            <div className="flex justify-center">{status}</div>
            <Link
              href="/rendeles"
              data-ripple
              className="btn btn-fire flex w-full items-center justify-center gap-2 rounded-2xl py-4 font-display text-lg font-semibold text-ink"
            >
              Rendelj online <ArrowUpRight className="size-5" aria-hidden />
            </Link>
            <a href={`tel:${phone}`} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/10 py-4 font-display text-lg text-white">
              <Phone className="size-5" aria-hidden /> {phoneLabel}
            </a>
          </div>
        </div>
      </div>

      {/* Mobile: quick order button once the hero is out of view. */}
      <Link
        href="/rendeles"
        data-ripple
        tabIndex={pastHero && !open ? 0 : -1}
        aria-hidden={!(pastHero && !open)}
        className={`btn btn-fire fixed inset-x-4 bottom-4 z-40 flex items-center justify-center gap-2 rounded-2xl py-4 font-display font-semibold text-ink transition-all duration-500 sm:hidden ${
          pastHero && !open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-24 opacity-0"
        }`}
      >
        <ShoppingBag className="size-5" aria-hidden /> Rendelj online
      </Link>
    </>
  );
}
