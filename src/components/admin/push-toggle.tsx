"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "./api";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const SW_URL = "/admin-sw.js";

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function deviceName() {
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows";
  return "Eszköz";
}

function base64UrlToBytes(s: string) {
  const b64 = (s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

/** Rejects with a readable message if `p` takes longer than `ms`. */
function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(message)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e: unknown) => (clearTimeout(t), reject(e)),
    );
  });
}

async function registration() {
  return navigator.serviceWorker.register(SW_URL, { scope: "/admin" });
}

/** "Értesítések" button: subscribes this device to new-order Web Push notifications. */
export function PushToggle() {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    if (!supported) {
      // iPhone Safari only exposes push to an app added to the Home Screen.
      queueMicrotask(() => setState(isIos() && !isStandalone() ? "ios-install" : "unsupported"));
      return;
    }
    let cancelled = false;
    registration()
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (cancelled) return;
        if (Notification.permission === "denied") setState("denied");
        else setState(sub ? "on" : "off");
      })
      .catch(() => !cancelled && setState("off"));
    return () => {
      cancelled = true;
    };
  }, []);

  const enable = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const [{ publicKey }, reg] = await Promise.all([adminFetch<{ publicKey: string }>("/api/admin/push"), registration()]);
      await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await withTimeout(
          reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(publicKey) }),
          20_000,
          "A telefon nem válaszolt. Ellenőrizd a netet, és próbáld újra.",
        ));
      const json = sub.toJSON();
      await adminFetch("/api/admin/push", { method: "POST", body: { endpoint: json.endpoint, keys: json.keys, device: deviceName() } });
      setState("on");
      setMessage("Bekapcsolva. Nyomd meg a Próba gombot, hogy lásd, megjön-e.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Nem sikerült bekapcsolni.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const sub = await (await registration()).pushManager.getSubscription();
      if (sub) {
        await adminFetch("/api/admin/push", { method: "DELETE", body: { endpoint: sub.endpoint } });
        await sub.unsubscribe();
      }
      setState("off");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Nem sikerült kikapcsolni.");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const sub = await (await registration()).pushManager.getSubscription();
      if (!sub) return setState("off");
      await adminFetch("/api/admin/push/test", { method: "POST", body: { endpoint: sub.endpoint } });
      setMessage("Elküldve. Pár másodpercen belül meg kell jelennie.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Nem sikerült elküldeni.");
    } finally {
      setBusy(false);
    }
  };

  if (state === "loading" || state === "unsupported") return null;

  const pill = "h-10 rounded-full px-4 text-sm font-bold disabled:opacity-50";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {state === "on" && (
        <>
          <button onClick={disable} disabled={busy} className={`${pill} bg-surface-2 text-green-400`} aria-pressed="true">
            📲 Értesítés: BE
          </button>
          <button onClick={test} disabled={busy} className={`${pill} bg-surface-2 text-white/80`}>
            Próba
          </button>
        </>
      )}
      {state === "off" && (
        <button onClick={enable} disabled={busy} className={`${pill} bg-secondary text-white`}>
          📲 Értesítések bekapcsolása
        </button>
      )}
      {state === "denied" && (
        <span className="text-sm text-red-300">
          Az értesítés le van tiltva. iPhone-on: Beállítások → Értesítések → Erden&apos;s Admin → Értesítések engedélyezése.
        </span>
      )}
      {state === "ios-install" && (
        <button onClick={() => setHelp((h) => !h)} className={`${pill} bg-secondary text-white`} aria-expanded={help}>
          📲 Értesítés a telefonra
        </button>
      )}
      {message && <span className="text-sm text-white/70">{message}</span>}
      {state === "ios-install" && help && (
        <ol className="w-full max-w-md list-decimal rounded-card bg-surface-2 py-3 pr-4 pl-8 text-sm leading-relaxed">
          <li>
            Koppints a Safari alján a <strong>Megosztás</strong> gombra (négyzet felfelé nyíllal).
          </li>
          <li>
            Válaszd a <strong>Főképernyőhöz adás</strong> lehetőséget, majd a <strong>Hozzáadás</strong>-t.
          </li>
          <li>
            Nyisd meg az <strong>Erden&apos;s Admin</strong> ikont a főképernyőn, és lépj be.
          </li>
          <li>
            Ott nyomd meg az <strong>Értesítések bekapcsolása</strong> gombot, és engedélyezd.
          </li>
        </ol>
      )}
    </div>
  );
}
