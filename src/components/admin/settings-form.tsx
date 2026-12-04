"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { formatHungarianPhone } from "@/lib/phone";
import type { DeliveryZone, StoreSettings } from "@/lib/types";
import { adminFetch } from "./api";
import { PinSetup } from "./pin-pad";
import { Switch } from "./switch";

const DAYS = ["Vasárnap", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat"];
const ORDER = [1, 2, 3, 4, 5, 6, 0]; // show Monday first

export function SettingsForm({ settings, zones }: { settings: StoreSettings; zones: DeliveryZone[] }) {
  const router = useRouter();
  const [s, setS] = useState(settings);
  const [status, setStatus] = useState<Record<string, string>>({});

  const setDay = (day: number, open: string, close: string, closed: boolean) =>
    setS((x) => ({
      ...x,
      openingHours: x.openingHours.map((d, i) => (i === day ? { intervals: closed ? [] : [{ open, close }] } : d)),
    }));

  /** Saves one section's fields only, so the other sections' unsaved edits stay put. */
  const save = async (section: string, body: Partial<StoreSettings>) => {
    setStatus((x) => ({ ...x, [section]: "" }));
    try {
      await adminFetch("/api/admin/settings", { method: "PATCH", body });
      setStatus((x) => ({ ...x, [section]: "Mentve" }));
      router.refresh();
    } catch (e) {
      setStatus((x) => ({ ...x, [section]: e instanceof Error ? e.message : "Hiba" }));
    }
  };
  const saveProps = (section: string, body: () => Partial<StoreSettings>) => ({
    onSave: () => void save(section, body()),
    status: status[section],
  });

  const num = "h-11 w-28 rounded-button bg-surface-2 px-3 text-right tabular-nums";

  return (
    <div className="mx-auto max-w-3xl p-4">
      <h1 className="text-2xl font-bold">Beállítások</h1>

      <Card title="Rendelésfogadás" {...saveProps("pause", () => ({ acceptingOrders: s.acceptingOrders, pauseMessage: s.pauseMessage ?? "" }))}>
        <Switch checked={s.acceptingOrders} onChange={(v) => setS({ ...s, acceptingOrders: v })} label={s.acceptingOrders ? "Fogadunk online rendelést" : "Szünetel"} />
        <label className="grid gap-1.5">
          <span className="text-sm text-white/80">Üzenet szünet idejére</span>
          <input value={s.pauseMessage ?? ""} onChange={(e) => setS({ ...s, pauseMessage: e.target.value })} className="h-11 rounded-button bg-surface-2 px-3" placeholder="Nagy a forgalom, kb. 30 perc múlva újra rendelhetsz." />
        </label>
      </Card>

      <Card title="Nyitvatartás (online rendelés)" {...saveProps("hours", () => ({ openingHours: s.openingHours }))}>
        <div className="grid gap-2">
          {ORDER.map((day) => {
            const iv = s.openingHours[day]?.intervals[0];
            const closed = !iv;
            return (
              <div key={day} className="flex flex-wrap items-center gap-3">
                <span className="w-24">{DAYS[day]}</span>
                <input type="time" disabled={closed} value={iv?.open ?? "10:30"} onChange={(e) => setDay(day, e.target.value, iv?.close ?? "20:00", false)} className="h-10 rounded-button bg-surface-2 px-2 disabled:opacity-30" aria-label={`${DAYS[day]} nyitás`} />
                <span>–</span>
                <input type="time" disabled={closed} value={iv?.close ?? "20:00"} onChange={(e) => setDay(day, iv?.open ?? "10:30", e.target.value, false)} className="h-10 rounded-button bg-surface-2 px-2 disabled:opacity-30" aria-label={`${DAYS[day]} zárás`} />
                <Switch checked={!closed} onChange={(v) => setDay(day, iv?.open ?? "10:30", iv?.close ?? "20:00", !v)} label={closed ? "Zárva" : "Nyitva"} />
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title="Rendelés"
        {...saveProps("order", () => ({ minOrderValue: s.minOrderValue, defaultEtaMinutes: s.defaultEtaMinutes, pickupEtaMinutes: s.pickupEtaMinutes }))}
      >
        <Row label="Minimális rendelési érték (Ft, 0 = nincs)">
          <input type="number" min={0} step={100} value={s.minOrderValue} onChange={(e) => setS({ ...s, minOrderValue: Number(e.target.value) })} className={num} />
        </Row>
        <Row label="Alap kiszállítási idő (perc)">
          <input type="number" min={5} value={s.defaultEtaMinutes} onChange={(e) => setS({ ...s, defaultEtaMinutes: Number(e.target.value) })} className={num} />
        </Row>
        <Row label="Elvitel elkészítési idő (perc)">
          <input type="number" min={5} value={s.pickupEtaMinutes} onChange={(e) => setS({ ...s, pickupEtaMinutes: Number(e.target.value) })} className={num} />
        </Row>
      </Card>

      <Card title="Futárok" {...saveProps("couriers", () => ({ couriers: (s.couriers ?? []).map((c) => c.trim()).filter(Boolean) }))}>
        <p className="-mt-2 text-sm text-text-custom-2">Ha egy rendelés elindul, közülük választod ki, ki viszi. Az Elszámolás oldalon futáronként látod a napot.</p>
        <CourierList couriers={s.couriers ?? []} onChange={(couriers) => setS({ ...s, couriers })} />
      </Card>


      <Card title="Belépés PIN-kóddal">
        <PinDevices />
      </Card>

      <Card title="Tiltott telefonszámok">
        <BlockedPhones />
      </Card>

      <Card title="Szállítási zónák">
        <div className="grid gap-3">
          {zones.map((z) => (
            <ZoneRow key={z.id} zone={z} />
          ))}
        </div>
      </Card>
    </div>
  );
}

function ZoneRow({ zone }: { zone: DeliveryZone }) {
  const [z, setZ] = useState(zone);
  const [status, setStatus] = useState<string | null>(null);
  const save = async () => {
    try {
      await adminFetch(`/api/admin/zones/${z.id}`, { method: "PUT", body: z });
      setStatus("Mentve");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Hiba");
    }
  };
  const num = "h-10 w-24 rounded-button bg-surface-2 px-2 text-right tabular-nums";
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-3">
      <span className="w-36 font-bold">
        {z.postcodes.join(", ")} {z.city}
      </span>
      <label className="flex items-center gap-1 text-sm">
        Díj <input type="number" min={0} step={100} value={z.fee} onChange={(e) => (setZ({ ...z, fee: Number(e.target.value) }), setStatus(null))} className={num} /> Ft
      </label>
      <label className="flex items-center gap-1 text-sm">
        Min. <input type="number" min={0} step={100} value={z.minOrderValue} onChange={(e) => (setZ({ ...z, minOrderValue: Number(e.target.value) }), setStatus(null))} className={num} /> Ft
      </label>
      <label className="flex items-center gap-1 text-sm">
        <input type="number" min={5} value={z.etaMinutes} onChange={(e) => (setZ({ ...z, etaMinutes: Number(e.target.value) }), setStatus(null))} className={num} /> perc
      </label>
      <Switch checked={z.active} onChange={(v) => (setZ({ ...z, active: v }), setStatus(null))} label={z.active ? "Aktív" : "Szünetel"} />
      <button onClick={save} className="h-10 rounded-button bg-surface-2 px-3 text-sm font-bold">
        Mentés
      </button>
      {status && <span className={`text-sm ${status === "Mentve" ? "text-green-400" : "text-red-300"}`}>{status}</span>}
    </div>
  );
}

function Card({ title, children, onSave, status }: { title: string; children: ReactNode; onSave?: () => void; status?: string }) {
  return (
    <section className="mt-6 grid gap-4 rounded-card bg-surface p-4">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
      {onSave && (
        <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <button onClick={onSave} disabled={status === ""} className="h-11 rounded-button bg-secondary px-6 font-bold text-white disabled:opacity-50">
            {status === "" ? "Mentés…" : "Mentés"}
          </button>
          {status && <span className={status === "Mentve" ? "text-green-400" : "text-red-300"}>{status === "Mentve" ? "✓ Mentve" : status}</span>}
        </div>
      )}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-white/80">{label}</span>
      {children}
    </label>
  );
}

function CourierList({ couriers, onChange }: { couriers: string[]; onChange: (c: string[]) => void }) {
  const [name, setName] = useState("");
  const add = () => {
    const n = name.trim();
    if (!n || couriers.some((c) => c.toLowerCase() === n.toLowerCase())) return;
    onChange([...couriers, n]);
    setName("");
  };
  return (
    <div className="grid gap-3">
      {couriers.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {couriers.map((c) => (
            <li key={c} className="flex items-center gap-1 rounded-full bg-surface-2 py-1 pr-1 pl-4 text-sm">
              {c}
              <button
                type="button"
                onClick={() => onChange(couriers.filter((x) => x !== c))}
                aria-label={`${c} törlése`}
                className="grid size-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder="Futár neve"
          maxLength={40}
          className="h-11 flex-1 rounded-button bg-surface-2 px-3"
        />
        <button type="button" onClick={add} className="h-11 rounded-button bg-surface-2 px-4 text-sm font-bold">
          Hozzáadás
        </button>
      </div>
      <p className="text-xs text-text-custom-2">A változás a Mentés gombbal lesz végleges.</p>
    </div>
  );
}

function BlockedPhones() {
  const [list, setList] = useState<{ phone: string; reason?: string; at: string }[] | null>(null);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ blocked: { phone: string; reason?: string; at: string }[] }>("/api/admin/blocked").then(
      (r) => !cancelled && setList(r.blocked),
      () => !cancelled && setList([]),
    );
    return () => {
      cancelled = true;
    };
  }, [version]);

  const run = async (method: "POST" | "DELETE", value: string) => {
    setError(null);
    try {
      await adminFetch("/api/admin/blocked", { method, body: { phone: value } });
      setPhone("");
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hiba");
    }
  };

  return (
    <div className="grid gap-3">
      <p className="-mt-2 text-sm text-text-custom-2">Ezekről a számokról nem lehet online rendelni. A rendelés kártyáján a „Szám tiltása” gombbal is felveheted őket.</p>
      {list === null ? (
        <p className="text-sm text-white/50">Betöltés…</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-white/50">Nincs tiltott szám.</p>
      ) : (
        <ul className="grid gap-2">
          {list.map((b) => (
            <li key={b.phone} className="flex flex-wrap items-center gap-3 rounded-button bg-surface-2 px-3 py-2 text-sm">
              <span className="font-bold tabular-nums">{formatHungarianPhone(b.phone)}</span>
              {b.reason && <span className="text-white/60">{b.reason}</span>}
              <button type="button" onClick={() => run("DELETE", b.phone)} className="ml-auto text-white/60 underline-offset-2 hover:text-white hover:underline">
                Feloldás
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="Telefonszám" className="h-11 flex-1 rounded-button bg-surface-2 px-3" aria-label="Tiltandó telefonszám" />
        <button type="button" onClick={() => phone.trim() && run("POST", phone)} className="h-11 rounded-button bg-surface-2 px-4 text-sm font-bold">
          Tiltás
        </button>
      </div>
      {error && <p className="text-sm text-red-300">{error}</p>}
    </div>
  );
}

type PinDeviceRow = { id: string; email: string; label: string; createdAt: string; lastUsedAt?: string; current: boolean };
const dateFmt = new Intl.DateTimeFormat("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Budapest" });

function PinDevices() {
  const [list, setList] = useState<PinDeviceRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [setup, setSetup] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminFetch<{ devices: PinDeviceRow[] }>("/api/admin/devices")
      .then((d) => !cancelled && setList(d.devices))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : "Hiba"));
    return () => {
      cancelled = true;
    };
  }, [version]);

  const remove = async (id: string) => {
    setError(null);
    try {
      await adminFetch(`/api/admin/devices?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      setVersion((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hiba");
    }
  };

  const hasCurrent = list?.some((d) => d.current);
  const emails = new Set(list?.map((d) => d.email));
  return (
    <div className="grid gap-3">
      <p className="text-sm text-white/70">
        Ezeken az eszközökön elég a PIN-kód a belépéshez. Ha elveszik egy telefon, töröld innen, és ott újra e-mail és jelszó kell.
      </p>
      {list && list.length > 0 && (
        <ul className="grid gap-2">
          {list.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-button bg-surface-2 px-3 py-2 text-sm">
              <span className="font-bold">{d.label}</span>
              {d.current && <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-bold text-green-300">Ez az eszköz</span>}
              {emails.size > 1 && <span className="text-white/60">{d.email}</span>}
              <span className="text-white/50">{d.lastUsedAt ? `utoljára: ${dateFmt.format(new Date(d.lastUsedAt))}` : `beállítva: ${dateFmt.format(new Date(d.createdAt))}`}</span>
              <button type="button" onClick={() => void remove(d.id)} className="ml-auto text-white/60 underline-offset-2 hover:text-white hover:underline">
                Törlés
              </button>
            </li>
          ))}
        </ul>
      )}
      {list && list.length === 0 && <p className="text-sm text-white/50">Még egy eszközön sincs PIN beállítva.</p>}
      {setup ? (
        <div className="rounded-button bg-surface-2 p-4">
          <PinSetup
            onDone={() => {
              setSetup(false);
              setVersion((v) => v + 1);
            }}
            onSkip={() => setSetup(false)}
            skipLabel="Mégse"
          />
        </div>
      ) : (
        <button type="button" onClick={() => setSetup(true)} className="h-11 justify-self-start rounded-button bg-surface-2 px-4 text-sm font-bold">
          {hasCurrent ? "PIN módosítása ezen az eszközön" : "PIN beállítása ezen az eszközön"}
        </button>
      )}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </div>
  );
}
