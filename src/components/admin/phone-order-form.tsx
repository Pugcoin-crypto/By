"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { lineKey } from "@/lib/client/cart-store";
import { normalizeHungarianPhone } from "@/lib/phone";
import { describeModifiers, formatHuf, priceLine, PricingError } from "@/lib/pricing";
import type { PricedLine, Product } from "@/lib/types";
import { useMenu } from "../order/menu-context";
import { ProductSheet } from "../order/product-sheet";
import { adminFetch } from "./api";

const ETA_CHOICES = [20, 30, 45, 60, 90];

interface Line {
  key: string;
  productId: string;
  selections: Record<string, string[]>;
  quantity: number;
}

/** Order taken on the phone: pick items, fill in the customer, and it lands on the board as accepted. */
export function PhoneOrderForm() {
  const router = useRouter();
  const { menu, index } = useMenu();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Product | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [fulfillment, setFulfillment] = useState<"delivery" | "pickup">("delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [zoneId, setZoneId] = useState(menu.zones[0]?.id ?? "");
  const [street, setStreet] = useState("");
  const [floor, setFloor] = useState("");
  const [door, setDoor] = useState("");
  const [bell, setBell] = useState("");
  const [note, setNote] = useState("");
  const [payment, setPayment] = useState<"cash" | "card_on_delivery">("cash");
  const zone = menu.zones.find((z) => z.id === zoneId);
  const [eta, setEta] = useState<number>(zone?.etaMinutes ?? 40);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const priced = useMemo(
    () =>
      lines.map((l) => {
        try {
          return { line: l, priced: priceLine(l, index) as PricedLine };
        } catch (e) {
          return { line: l, error: e instanceof PricingError ? e.message : "Nem rendelhető" };
        }
      }),
    [lines, index],
  );
  const subtotal = priced.reduce((s, r) => s + (r.priced?.lineTotal ?? 0), 0);
  const fee = fulfillment === "delivery" ? (zone?.fee ?? 0) : 0;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menu.categories
      .map((c) => ({
        category: c,
        products: menu.products
          .filter((p) => p.categoryId === c.id && (!q || p.name.toLowerCase().includes(q)))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
      .filter((g) => g.products.length > 0);
  }, [menu, query]);

  const add = (productId: string, selections: Record<string, string[]>, quantity: number) => {
    const key = lineKey(productId, selections);
    setLines((ls) => {
      const found = ls.find((l) => l.key === key);
      if (found) return ls.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l));
      return [...ls, { key, productId, selections, quantity }];
    });
  };
  const setQty = (key: string, q: number) =>
    setLines((ls) => (q <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, q) } : l))));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!lines.length) return setError("Adj hozzá legalább egy tételt.");
    if (name.trim().length < 2) return setError("Add meg a vevő nevét.");
    if (!normalizeHungarianPhone(phone)) return setError("Adj meg egy érvényes telefonszámot.");
    if (fulfillment === "delivery" && street.trim().length < 3) return setError("Add meg az utcát és a házszámot.");
    setBusy(true);
    try {
      await adminFetch("/api/admin/orders", {
        method: "POST",
        body: {
          fulfillment,
          customer: { name: name.trim(), phone },
          ...(fulfillment === "delivery" && zone
            ? {
                address: {
                  zip: zone.postcodes[0],
                  city: zone.city,
                  street: street.trim(),
                  ...(floor.trim() ? { floor: floor.trim() } : {}),
                  ...(door.trim() ? { door: door.trim() } : {}),
                  ...(bell.trim() ? { bell: bell.trim() } : {}),
                },
              }
            : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
          paymentMethod: payment,
          items: lines.map(({ productId, selections, quantity }) => ({ productId, selections, quantity })),
          etaMinutes: eta,
        },
      });
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nem sikerült menteni.");
      setBusy(false);
    }
  };

  const input = "h-11 w-full rounded-button bg-surface-2 px-3 outline-none focus:ring-2 focus:ring-secondary";

  return (
    <div className="storefront mx-auto grid max-w-6xl gap-6 p-4 pb-28 lg:grid-cols-[1fr_24rem] lg:pb-4">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">📞 Telefonos rendelés</h1>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Keresés…" className={`${input} max-w-60`} aria-label="Termék keresése" />
        </div>
        <div className="mt-4 grid gap-5">
          {visible.map(({ category, products }) => (
            <div key={category.id}>
              <h2 className="mb-2 text-sm font-bold tracking-wide text-text-custom-2 uppercase">{category.name}</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!p.available}
                    onClick={() => setOpen(p)}
                    className="flex min-h-14 flex-col items-start justify-center rounded-button border border-white/10 bg-surface px-3 py-2 text-left hover:border-white/30 disabled:opacity-40"
                  >
                    <span className="text-sm font-bold">{p.name}</span>
                    <span className="text-xs text-text-custom-2 tabular-nums">{p.available ? formatHuf(p.price) : "Elfogyott"}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <form id="phone-order-form" onSubmit={submit} noValidate className="grid h-fit scroll-mt-28 gap-4 rounded-card bg-surface p-4 lg:sticky lg:top-28">
        <Block title="Tételek">
          {priced.length === 0 && <p className="text-sm text-white/50">Koppints egy termékre a listában.</p>}
          <ul className="grid gap-2">
            {priced.map((r) => (
              <li key={r.line.key} className="flex items-start gap-2 text-sm">
                <div className="flex-1">
                  <p className="font-bold">{r.priced?.name ?? r.line.productId}</p>
                  {r.priced && r.priced.modifiers.length > 0 && <p className="text-xs text-text-custom-2">{describeModifiers(r.priced).join(" · ")}</p>}
                  {r.error && <p className="text-xs text-red-300">{r.error}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => setQty(r.line.key, r.line.quantity - 1)} className="size-8 rounded-full bg-surface-2" aria-label="Kevesebb">
                    −
                  </button>
                  <span className="w-6 text-center tabular-nums">{r.line.quantity}</span>
                  <button type="button" onClick={() => setQty(r.line.key, r.line.quantity + 1)} className="size-8 rounded-full bg-surface-2" aria-label="Több">
                    +
                  </button>
                </div>
                <span className="w-20 text-right tabular-nums">{r.priced ? formatHuf(r.priced.lineTotal) : ""}</span>
              </li>
            ))}
          </ul>
        </Block>

        <div className="grid grid-cols-2 gap-1 rounded-button bg-surface-2 p-1" role="radiogroup" aria-label="Átvételi mód">
          {(
            [
              ["delivery", "Kiszállítás"],
              ["pickup", "Elvitel"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={fulfillment === v}
              onClick={() => (setFulfillment(v), setEta(v === "delivery" ? (zone?.etaMinutes ?? 40) : 20))}
              className={`h-10 rounded-button text-sm font-bold ${fulfillment === v ? "bg-tertiary text-black" : "text-white/70"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <Block title="Vevő">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Név" className={input} aria-label="Vevő neve" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="Telefonszám" className={input} aria-label="Telefonszám" />
        </Block>

        {fulfillment === "delivery" && (
          <Block title="Cím">
            <select
              value={zoneId}
              onChange={(e) => {
                setZoneId(e.target.value);
                setEta(menu.zones.find((z) => z.id === e.target.value)?.etaMinutes ?? eta);
              }}
              className={input}
              aria-label="Település"
            >
              {menu.zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.city} {z.fee ? `(+${formatHuf(z.fee)})` : "(ingyenes)"}
                </option>
              ))}
            </select>
            <input value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Utca, házszám" className={input} aria-label="Utca, házszám" />
            <div className="grid grid-cols-3 gap-2">
              <input value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="Emelet" className={input} aria-label="Emelet" />
              <input value={door} onChange={(e) => setDoor(e.target.value)} placeholder="Ajtó" className={input} aria-label="Ajtó" />
              <input value={bell} onChange={(e) => setBell(e.target.value)} placeholder="Csengő" className={input} aria-label="Kapucsengő" />
            </div>
          </Block>
        )}

        <Block title="Fizetés">
          <div className="grid grid-cols-2 gap-1 rounded-button bg-surface-2 p-1" role="radiogroup" aria-label="Fizetési mód">
            {(
              [
                ["cash", "Készpénz"],
                ["card_on_delivery", "Kártya"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={payment === v}
                onClick={() => setPayment(v)}
                className={`h-10 rounded-button text-sm font-bold ${payment === v ? "bg-tertiary text-black" : "text-white/70"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </Block>

        <Block title={fulfillment === "delivery" ? "Kiszállítás kb." : "Elkészül kb."}>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Elkészítési idő">
            {ETA_CHOICES.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={eta === m}
                onClick={() => setEta(m)}
                className={`h-9 rounded-full px-3 text-sm font-bold ${eta === m ? "bg-tertiary text-black" : "bg-surface-2 text-white/70"}`}
              >
                {m}′
              </button>
            ))}
          </div>
        </Block>

        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder="Megjegyzés (nem kötelező)" className={`${input} h-auto py-2`} aria-label="Megjegyzés" />

        <div className="grid gap-1 border-t border-white/10 pt-3 text-sm">
          <Row label="Tételek" value={formatHuf(subtotal)} />
          {fulfillment === "delivery" && <Row label="Szállítás" value={fee ? formatHuf(fee) : "ingyenes"} />}
          <Row label="Összesen" value={formatHuf(subtotal + fee)} strong />
        </div>
        {error && (
          <p className="rounded-button bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="h-12 rounded-button bg-secondary font-bold text-white disabled:opacity-50">
          {busy ? "Mentés…" : "Rendelés rögzítése"}
        </button>
      </form>

      {lines.length > 0 && (
        <button
          type="button"
          onClick={() => document.getElementById("phone-order-form")?.scrollIntoView({ behavior: "smooth" })}
          className="fixed inset-x-4 bottom-4 z-30 flex h-14 items-center justify-between rounded-button bg-secondary px-5 font-bold text-white shadow-lg lg:hidden"
        >
          <span>
            {lines.reduce((n, l) => n + l.quantity, 0)} tétel · {formatHuf(subtotal + fee)}
          </span>
          <span>Tovább ↓</span>
        </button>
      )}

      {open && <ProductSheet product={open} onClose={() => setOpen(null)} onAdded={() => setOpen(null)} onAdd={add} />}
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <h2 className="text-xs font-bold tracking-wide text-text-custom-2 uppercase">{title}</h2>
      {children}
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <p className={`flex justify-between ${strong ? "text-base font-bold" : "text-white/80"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}
