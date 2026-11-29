import { Phone } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/home/site-nav";
import { seedSettings } from "@/lib/menu-seed";
import { formatHungarianPhone } from "@/lib/phone";

// Ordering pages share the home page's look: dark backdrop with a soft bronze
// glow, glass header with the logo.
export default function OrderLayout({ children }: { children: ReactNode }) {
  return (
    <div className="home storefront relative isolate flex flex-1 flex-col">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="blob blob-1" />
        <div className="blob blob-2" />
        <div className="grid-fade absolute inset-0" />
      </div>
      <header className="mx-auto w-full max-w-3xl px-4 pt-3">
        <nav className="glass glass-blur flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <Link href="/" className="group" aria-label="Erden's Kebab – főoldal">
            <Brand />
          </Link>
          <a
            href={`tel:${seedSettings.phone}`}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-tertiary transition hover:bg-white/10 hover:text-white"
          >
            <Phone className="size-4" aria-hidden />
            <span className="hidden sm:inline">{formatHungarianPhone(seedSettings.phone)}</span>
            <span className="sm:hidden">Hívás</span>
          </a>
        </nav>
      </header>
      {children}
    </div>
  );
}
