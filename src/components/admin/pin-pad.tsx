"use client";

import { useCallback, useEffect, useState } from "react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

/**
 * Number pad for a 4–6 digit PIN. With `length` it submits by itself when full;
 * without it (choosing a new PIN) the parent shows its own "Tovább" button.
 */
export function PinPad({
  value,
  onChange,
  length,
  onComplete,
  disabled,
  shake,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  shake?: number;
}) {
  const max = length ?? 6;
  const press = useCallback(
    (k: string) => {
      if (disabled) return;
      if (k === "⌫") return onChange(value.slice(0, -1));
      if (!/^\d$/.test(k) || value.length >= max) return;
      const next = value + k;
      onChange(next);
      if (length && next.length === length) onComplete?.(next);
    },
    [disabled, length, max, onChange, onComplete, value],
  );

  // A hardware keyboard works too (computer at the counter).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
      else if (e.key === "Enter" && !length && value.length >= 4) onComplete?.(value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press, length, value, onComplete]);

  return (
    <div className="grid justify-items-center gap-6">
      <div key={shake} className={`flex h-5 items-center gap-3 ${shake ? "animate-[pin-shake_.35s]" : ""}`} aria-live="polite" aria-label={`${value.length} számjegy megadva`}>
        {Array.from({ length: length ?? Math.max(4, value.length) }, (_, i) => (
          <span key={i} className={`size-4 rounded-full border-2 transition-colors ${i < value.length ? "border-tertiary bg-tertiary" : "border-white/30"}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k, i) =>
          k === "" ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => press(k)}
              aria-label={k === "⌫" ? "Törlés" : k}
              className="grid size-18 place-items-center rounded-full bg-surface-2 text-2xl font-bold tabular-nums transition-colors select-none hover:bg-white/15 active:bg-white/25 disabled:opacity-40"
            >
              {k}
            </button>
          ),
        )}
      </div>
      <style>{`@keyframes pin-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}`}</style>
    </div>
  );
}

/** Choose a PIN (enter twice) and save it for this browser. */
export function PinSetup({ onDone, onSkip, skipLabel = "Most nem" }: { onDone: () => void; onSkip?: () => void; skipLabel?: string }) {
  const [first, setFirst] = useState<string | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  const next = async (v: string) => {
    if (v.length < 4) return setError("Legalább 4 számjegy kell.");
    setError(null);
    if (first === null) {
      setFirst(v);
      setPin("");
      return;
    }
    if (v !== first) {
      setFirst(null);
      setPin("");
      setShake((x) => x + 1);
      return setError("A két PIN nem egyezik. Kezdjük újra.");
    }
    setBusy(true);
    const res = await fetch("/api/admin/pin/setup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin: v }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setBusy(false);
      setFirst(null);
      setPin("");
      setShake((x) => x + 1);
      return setError(data.error ?? "Nem sikerült menteni.");
    }
    onDone();
  };

  return (
    <div className="grid gap-5 text-center">
      <div>
        <p className="font-bold">{first === null ? "Válassz egy 4–6 jegyű PIN-kódot" : "Add meg még egyszer"}</p>
        <p className="mt-1 text-sm text-text-custom-2">Ezen az eszközön legközelebb elég lesz a PIN, nem kell e-mail és jelszó.</p>
      </div>
      <PinPad value={pin} onChange={setPin} disabled={busy} shake={shake} onComplete={(v) => void next(v)} />
      {error && (
        <p className="text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      <button type="button" disabled={busy || pin.length < 4} onClick={() => void next(pin)} className="h-12 rounded-button bg-secondary font-bold text-white disabled:opacity-40">
        {busy ? "Mentés…" : first === null ? "Tovább" : "PIN mentése"}
      </button>
      {onSkip && (
        <button type="button" onClick={onSkip} className="text-sm text-white/60 underline-offset-2 hover:text-white hover:underline">
          {skipLabel}
        </button>
      )}
    </div>
  );
}
