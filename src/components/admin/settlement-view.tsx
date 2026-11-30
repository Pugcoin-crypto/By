"use client";

import { useCallback, useEffect, useState } from "react";
import { formatHuf } from "@/lib/pricing";
import type { CourierDay, SettlementDay } from "@/lib/settlement";
import type { Order } from "@/lib/types";
import { adminFetch } from "./api";

const timeFmt = new Intl.DateTimeFormat("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("hu-HU", { year: "numeric", month: "long", day: "numeric", weekday: "long", timeZone: "UTC" });

function shiftDay(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function deliveredAt(o: Order) {
  const at = [...o.statusHistory].reverse().find((h) => h.status === "completed")?.at ?? o.createdAt;
  return timeFmt.format(new Date(at));
}

export function SettlementView({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const [data, setData] = useState<SettlementDay | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    try {
      setData(await adminFetch<SettlementDay>(`/api/admin/settlement?date=${d}`));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nem sikerült betölteni.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    adminFetch<SettlementDay>(`/api/admin/settlement?date=${date}`).then(
      (d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      },
      (e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Nem sikerült betölteni."),
    );
    return () => {
      cancelled = true;
    };
  }, [date]);
  const shown = data?.date === date ? data : null;

  return (
    <div className="mx-auto max-w-4xl p-4 print:max-w-none print:p-0 print:text-black">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Futár-elszámolás</h1>
          <p className="mt-1 text-sm text-text-custom-2 print:text-black">{dayFmt.format(new Date(`${date}T12:00:00Z`))}</p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button onClick={() => setDate(shiftDay(date, -1))} className="h-10 rounded-button bg-surface-2 px-3 text-sm font-bold" aria-label="Előző nap">
            ←
          </button>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-10 rounded-button bg-surface-2 px-2"
            aria-label="Nap"
          />
          <button
            onClick={() => setDate(shiftDay(date, 1))}
            disabled={date >= today}
            className="h-10 rounded-button bg-surface-2 px-3 text-sm font-bold disabled:opacity-30"
            aria-label="Következő nap"
          >
            →
          </button>
          <button onClick={() => window.print()} className="h-10 rounded-button bg-surface-2 px-3 text-sm font-bold">
            🖨 Nyomtatás
          </button>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      {!shown && !error && <p className="mt-6 text-white/60">Betöltés…</p>}
      {shown && shown.couriers.length === 0 && (
        <p className="mt-6 rounded-card border border-dashed border-white/10 p-8 text-center text-white/50">Ezen a napon nem volt kiszállítás.</p>
      )}
      <div className="mt-6 grid gap-6">
        {shown?.couriers.map((c) => (
          <CourierCard key={c.name} date={date} c={c} onSettled={() => void load(date)} />
        ))}
      </div>
    </div>
  );
}

function CourierCard({ date, c, onSettled }: { date: string; c: CourierDay; onSettled: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const settle = async () => {
    setBusy(true);
    setError(null);
    try {
      await adminFetch("/api/admin/settlement", { method: "POST", body: { date, courier: c.name } });
      onSettled();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hiba");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-w-0 rounded-card bg-surface p-4 print:break-inside-avoid print:border print:border-black print:bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">🛵 {c.name || "Nincs futár megadva"}</h2>
        {c.settled ? (
          <span className="rounded-full bg-green-500/15 px-3 py-1 text-sm font-bold text-green-400 print:text-black">
            ✓ Elszámolva {c.settledAt && timeFmt.format(new Date(c.settledAt))}
          </span>
        ) : (
          <button
            onClick={settle}
            disabled={busy || c.open.length > 0 || c.delivered.length === 0}
            className="h-11 rounded-button bg-secondary px-5 font-bold text-white disabled:opacity-40 print:hidden"
          >
            Lezárás: leadta a pénzt
          </button>
        )}
      </header>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Leadandó készpénz" value={formatHuf(c.cash)} strong />
        <Stat label="Kártyás (terminálon)" value={formatHuf(c.card)} />
        <Stat label="Kiszállított cím" value={`${c.delivered.length} db`} />
      </div>

      {c.open.length > 0 && (
        <p className="mt-4 rounded-button bg-secondary/15 px-3 py-2 text-sm">
          Még {c.open.length} rendelés úton van ({c.open.map((o) => o.number).join(", ")}). Lezárás előtt jelöld őket teljesítettnek a Rendelések oldalon.
        </p>
      )}
      {c.failed.length > 0 && (
        <div className="mt-4 rounded-button bg-red-500/10 px-3 py-2 text-sm">
          <p className="font-bold text-red-300">Sikertelen kiszállítás ({c.failed.length} db, nincs benne az összegben)</p>
          <ul className="mt-1 grid gap-0.5 text-white/80">
            {c.failed.map((o) => (
              <li key={o.id}>
                {o.number} · {o.address ? `${o.address.city}, ${o.address.street}` : "–"} · {formatHuf(o.total)}
                {o.rejectReason && <span className="text-white/60"> · {o.rejectReason}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}

      {c.delivered.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-text-custom-2 uppercase print:text-black">
              <tr>
                <th className="py-2 pr-3 font-semibold">Szám</th>
                <th className="py-2 pr-3 font-semibold">Idő</th>
                <th className="py-2 pr-3 font-semibold">Cím</th>
                <th className="py-2 pr-3 font-semibold">Fizetés</th>
                <th className="py-2 text-right font-semibold">Összeg</th>
              </tr>
            </thead>
            <tbody>
              {c.delivered.map((o) => (
                <tr key={o.id} className="border-t border-white/10 print:border-black/30">
                  <td className="py-2 pr-3 font-bold whitespace-nowrap">{o.number}</td>
                  <td className="py-2 pr-3 tabular-nums">{deliveredAt(o)}</td>
                  <td className="py-2 pr-3">{o.address ? `${o.address.city}, ${o.address.street}` : "–"}</td>
                  <td className="py-2 pr-3">{o.paymentMethod === "cash" ? "Kp." : "Kártya"}</td>
                  <td className="py-2 text-right whitespace-nowrap tabular-nums">{formatHuf(o.total)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-white/20 font-bold print:border-black">
                <td colSpan={4} className="py-2">Összesen</td>
                <td className="py-2 text-right whitespace-nowrap tabular-nums">{formatHuf(c.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-button p-3 ${strong ? "col-span-2 bg-secondary/20 sm:col-span-1" : "bg-surface-2"} print:bg-white`}>
      <p className="text-xs text-text-custom-2 print:text-black">{label}</p>
      <p className={`mt-1 tabular-nums ${strong ? "text-2xl font-bold" : "text-lg font-semibold"}`}>{value}</p>
    </div>
  );
}
