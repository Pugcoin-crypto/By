"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { getFirebaseApp } from "@/lib/client/firebase";
import { PinPad, PinSetup } from "./pin-pad";

type PinDevice = { email: string; label: string; pinLength: number };
const pinStatus = () =>
  fetch("/api/admin/pin", { cache: "no-store" })
    .then((r) => r.json() as Promise<{ device: PinDevice | null }>)
    .then((d) => d.device)
    .catch(() => null);

export function LoginForm() {
  const [mode, setMode] = useState<"loading" | "pin" | "password" | "setup">("loading");
  const [device, setDevice] = useState<PinDevice | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const router = useRouter();
  const enter = () => {
    router.replace("/admin");
    router.refresh();
  };

  useEffect(() => {
    let cancelled = false;
    void pinStatus().then((d) => {
      if (cancelled) return;
      setDevice(d);
      setMode(d ? "pin" : "password");
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (mode === "loading") return <Shell>{null}</Shell>;
  if (mode === "pin" && device) {
    return (
      <PinLogin
        device={device}
        onEntered={enter}
        onPassword={(msg) => {
          setNotice(msg);
          setMode("password");
        }}
      />
    );
  }
  if (mode === "setup") {
    return (
      <Shell subtitle="PIN-kód beállítása">
        <PinSetup onDone={enter} onSkip={enter} />
      </Shell>
    );
  }
  return (
    <PasswordLogin
      notice={notice}
      onEntered={async (email) => {
        // Offer a PIN unless this browser already has one for this account.
        const d = await pinStatus();
        if (d && (!email || d.email.toLowerCase() === email.toLowerCase())) enter();
        else setMode("setup");
      }}
    />
  );
}

function Shell({ subtitle = "Személyzeti belépés", children }: { subtitle?: string; children: ReactNode }) {
  return (
    <div className="grid w-full max-w-sm gap-5 rounded-card bg-surface p-6">
      <div>
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark.png" alt="Erden's Kebab" width={900} height={150} className="h-6 w-auto" />
        </h1>
        <p className="mt-2 text-text-custom-2">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function PinLogin({ device, onEntered, onPassword }: { device: PinDevice; onEntered: () => void; onPassword: (notice: string | null) => void }) {
  const firebase = getFirebaseApp();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  const submit = async (value: string) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/pin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin: value }) }).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => ({}))) as { error?: string; reason?: string; customToken?: string | null } | undefined;
    if (!res?.ok) {
      setBusy(false);
      setPin("");
      setShake((x) => x + 1);
      if (data?.reason === "locked" || data?.reason === "no_device" || data?.reason === "no_access") return onPassword(data.error ?? null);
      return setError(data?.error ?? "Nem sikerült a belépés.");
    }
    // Sign the Firebase client in too, so the order board updates live.
    if (firebase && data?.customToken) {
      const { getAuth, signInWithCustomToken } = await import("firebase/auth");
      await signInWithCustomToken(getAuth(firebase), data.customToken).catch(() => undefined);
    }
    onEntered();
  };

  return (
    <Shell subtitle="Add meg a PIN-kódod">
      <p className="-mt-2 text-sm text-white/60">
        {device.email} · {device.label}
      </p>
      <PinPad value={pin} onChange={setPin} length={device.pinLength} onComplete={(v) => void submit(v)} disabled={busy} shake={shake} />
      {error && (
        <p className="text-center text-sm text-red-300" role="alert">
          {error}
        </p>
      )}
      <button type="button" onClick={() => onPassword(null)} className="text-sm text-white/60 underline-offset-2 hover:text-white hover:underline">
        Belépés e-maillel és jelszóval
      </button>
    </Shell>
  );
}

function PasswordLogin({ notice, onEntered }: { notice: string | null; onEntered: (email: string) => Promise<void> }) {
  const firebase = getFirebaseApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      let body: { idToken?: string; password?: string };
      let refreshIdToken: (() => Promise<unknown>) | null = null;
      if (firebase) {
        const { getAuth, signInWithEmailAndPassword } = await import("firebase/auth");
        const cred = await signInWithEmailAndPassword(getAuth(firebase), email, password).catch(() => null);
        if (!cred) throw new Error("Hibás e-mail cím vagy jelszó.");
        body = { idToken: await cred.user.getIdToken() };
        refreshIdToken = () => cred.user.getIdToken(true);
      } else {
        body = { password };
      }
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; refreshToken?: boolean };
      if (!res.ok) throw new Error(data.error ?? "Sikertelen bejelentkezés.");
      // The server just granted the admin role: fetch a token that carries it (live order board).
      if (data.refreshToken && refreshIdToken) await refreshIdToken().catch(() => undefined);
      await onEntered(email);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sikertelen bejelentkezés.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid w-full max-w-sm gap-4 rounded-card bg-surface p-6">
      <div>
        <h1>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/wordmark.png" alt="Erden's Kebab" width={900} height={150} className="h-6 w-auto" />
        </h1>
        <p className="mt-2 text-text-custom-2">Személyzeti belépés</p>
      </div>
      {notice && <p className="rounded-button bg-amber-500/10 px-3 py-2 text-sm text-amber-200">{notice}</p>}
      {firebase && (
        <label className="grid gap-1.5">
          <span className="text-sm text-white/80">E-mail</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 rounded-card border border-white/10 bg-primary px-4 outline-none focus:border-secondary" />
        </label>
      )}
      <label className="grid gap-1.5">
        <span className="text-sm text-white/80">Jelszó</span>
        <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 rounded-card border border-white/10 bg-primary px-4 outline-none focus:border-secondary" />
      </label>
      {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
      <button disabled={busy} className="h-12 rounded-button bg-secondary font-bold text-white disabled:opacity-50">
        {busy ? "Belépés…" : "Belépés"}
      </button>
    </form>
  );
}
