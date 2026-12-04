// PIN sign-in on a remembered device.
//
// After a normal e-mail + password login, staff may set a 4–6 digit PIN for that
// browser. The browser then holds a long-lived httpOnly cookie with a random device
// secret; only that secret plus the right PIN opens a session. A PIN alone (from any
// other browser) is useless, and 5 wrong PINs make the device forget itself.

import "server-only";
import { createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { StaffDevice } from "@/lib/types";
import type { StaffRole, StaffSession } from "./admin-auth";
import { getStore, hasFirebaseCredentials, type Store } from "./store";

const scrypt = promisify(scryptCb) as (pin: string, salt: string, len: number) => Promise<Buffer>;

export const DEVICE_COOKIE = "ek_device";
export const DEVICE_DAYS = 365;
export const PIN_SESSION_DAYS = 30;
export const MAX_PIN_ATTEMPTS = 5;
const PIN_SESSION_PREFIX = "p.";

export const deviceCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: DEVICE_DAYS * 24 * 3600,
};

/** Returns an error message for a PIN that is malformed or too easy to guess, else null. */
export function pinProblem(pin: string): string | null {
  if (!/^\d{4,6}$/.test(pin)) return "A PIN 4–6 számjegy legyen.";
  if (/^(\d)\1+$/.test(pin)) return "Ez túl könnyű PIN (csupa egyforma szám).";
  const d = [...pin].map(Number);
  const steps = d.slice(1).map((x, i) => x - d[i]);
  if (steps.every((s) => s === 1) || steps.every((s) => s === -1)) return "Ez túl könnyű PIN (sorban jövő számok).";
  return null;
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");

async function hashPin(pin: string, salt: string): Promise<string> {
  return (await scrypt(pin, salt, 32)).toString("base64url");
}

function equal(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** A short, human label for the device from its User-Agent. */
export function deviceLabel(userAgent: string | null): string {
  const ua = userAgent ?? "";
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Macintosh|Mac OS X/.test(ua)
          ? "Mac"
          : /Windows/.test(ua)
            ? "Windows"
            : /Linux/.test(ua)
              ? "Linux"
              : "Ismeretlen eszköz";
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\/|CriOS\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : null;
  return browser ? `${os} · ${browser}` : os;
}

/** Splits a device cookie into id + secret and checks the secret. */
export async function deviceFromCookie(value: string | undefined, store?: Store): Promise<StaffDevice | null> {
  if (!value) return null;
  const [id, secret] = value.split(".");
  if (!id || !secret || !/^[A-Za-z0-9_-]{10,40}$/.test(id)) return null;
  const device = await (store ?? (await getStore())).getStaffDevice(id);
  if (!device || !equal(device.secretHash, sha256(secret))) return null;
  return device;
}

/** Remembers this browser for `session` with `pin`. Returns the device cookie value. */
export async function registerDevice(
  session: StaffSession,
  pin: string,
  userAgent: string | null,
  previousCookie?: string,
  store?: Store,
  now = new Date(),
): Promise<{ ok: true; cookie: string; device: StaffDevice } | { ok: false; error: string }> {
  const problem = pinProblem(pin);
  if (problem) return { ok: false, error: problem };
  const s = store ?? (await getStore());
  // Setting a new PIN in the same browser replaces its previous device record.
  const previous = await deviceFromCookie(previousCookie, s);
  if (previous) {
    await s.deleteStaffDevice(previous.id);
    forgetCached(previous.id);
  }
  const id = randomBytes(12).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const salt = randomBytes(16).toString("base64url");
  const device: StaffDevice = {
    id,
    uid: session.uid,
    email: session.email,
    role: session.role,
    label: deviceLabel(userAgent),
    secretHash: sha256(secret),
    pinHash: await hashPin(pin, salt),
    pinSalt: salt,
    pinLength: pin.length,
    failedAttempts: 0,
    createdAt: now.toISOString(),
  };
  await s.saveStaffDevice(device);
  return { ok: true, cookie: `${id}.${secret}`, device };
}

export type PinLoginResult =
  | { ok: true; session: StaffSession; value: string; device: StaffDevice }
  | { ok: false; reason: "no_device" | "wrong" | "locked" | "no_access"; error: string; attemptsLeft?: number };

/** Checks the PIN for the device in `deviceCookie` and opens a 30-day session. */
export async function pinLogin(deviceCookie: string | undefined, pin: string, store?: Store, now = new Date()): Promise<PinLoginResult> {
  const s = store ?? (await getStore());
  const device = await deviceFromCookie(deviceCookie, s);
  if (!device) return { ok: false, reason: "no_device", error: "Ezen az eszközön nincs beállítva PIN. Lépj be e-maillel és jelszóval." };

  if (!/^\d{4,6}$/.test(pin) || !equal(device.pinHash, await hashPin(pin, device.pinSalt))) {
    const failed = device.failedAttempts + 1;
    if (failed >= MAX_PIN_ATTEMPTS) {
      await s.deleteStaffDevice(device.id);
      forgetCached(device.id);
      return { ok: false, reason: "locked", error: "Túl sok hibás PIN. Lépj be e-maillel és jelszóval, utána új PIN-t adhatsz meg." };
    }
    await s.saveStaffDevice({ ...device, failedAttempts: failed });
    const attemptsLeft = MAX_PIN_ATTEMPTS - failed;
    return { ok: false, reason: "wrong", error: `Hibás PIN. Még ${attemptsLeft} próbálkozás.`, attemptsLeft };
  }

  const role = await currentRole(device);
  if (!role) {
    await s.deleteStaffDevice(device.id);
    forgetCached(device.id);
    return { ok: false, reason: "no_access", error: "Ehhez a fiókhoz már nincs admin jogosultság." };
  }
  const updated: StaffDevice = { ...device, role, failedAttempts: 0, lastUsedAt: now.toISOString() };
  await s.saveStaffDevice(updated);
  const session: StaffSession = { uid: device.uid, email: device.email, role };
  const payload = Buffer.from(JSON.stringify({ ...session, dev: device.id, exp: now.getTime() + PIN_SESSION_DAYS * 24 * 3600_000 })).toString(
    "base64url",
  );
  const value = `${PIN_SESSION_PREFIX}${payload}.${await signPin(payload, s)}`;
  return { ok: true, session, value, device: updated };
}

/** True when `value` is a session cookie made by `pinLogin`. */
export const isPinSession = (value: string) => value.startsWith(PIN_SESSION_PREFIX);

/** Verifies a PIN session cookie; it ends early when its device is removed. */
export async function verifyPinSession(value: string, store?: Store, now = Date.now()): Promise<StaffSession | null> {
  if (!isPinSession(value)) return null;
  const [payload, mac] = value.slice(PIN_SESSION_PREFIX.length).split(".");
  if (!payload || !mac) return null;
  const s = store ?? (await getStore());
  if (!equal(mac, await signPin(payload, s))) return null;
  let data: StaffSession & { dev: string; exp: number };
  try {
    data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (typeof data.exp !== "number" || data.exp < now) return null;
  if (!(await deviceExists(data.dev, s, now))) return null;
  return { uid: data.uid, email: data.email, role: data.role };
}

/** The device id inside a PIN session cookie (unverified), for marking "this device". */
export function pinSessionDevice(value: string | undefined): string | null {
  if (!value || !isPinSession(value)) return null;
  try {
    return (JSON.parse(Buffer.from(value.slice(PIN_SESSION_PREFIX.length).split(".")[0], "base64url").toString("utf8")) as { dev?: string }).dev ?? null;
  } catch {
    return null;
  }
}

/** Removes a device; its PIN sessions end within a minute (at once in this process). */
export async function removeDevice(id: string, store?: Store): Promise<void> {
  await (store ?? (await getStore())).deleteStaffDevice(id);
  forgetCached(id);
}

/** Removes all devices of a user (e.g. when their admin access is taken away). */
export async function removeDevicesOf(uid: string, store?: Store): Promise<void> {
  const s = store ?? (await getStore());
  for (const d of (await s.listStaffDevices()).filter((x) => x.uid === uid)) await removeDevice(d.id, s);
}

// Every admin request checks that the session's device still exists; cache that for a minute.
const CACHE_MS = 60_000;
const g = globalThis as unknown as { __ekDeviceCache?: Map<string, number>; __ekPinSecret?: Promise<string> };
const cache = (g.__ekDeviceCache ??= new Map());
function forgetCached(id: string) {
  cache.delete(id);
}
async function deviceExists(id: string, store: Store, now: number): Promise<boolean> {
  const at = cache.get(id);
  if (at !== undefined && now - at < CACHE_MS) return true;
  const exists = !!(await store.getStaffDevice(id));
  if (exists) cache.set(id, now);
  else cache.delete(id);
  return exists;
}

async function signPin(payload: string, store: Store): Promise<string> {
  const secret = process.env.ADMIN_SESSION_SECRET
    ? process.env.ADMIN_SESSION_SECRET
    : await (g.__ekPinSecret ??= store.getOrInitSecret("pin-session", () => randomBytes(32).toString("base64url")).catch((e) => {
        g.__ekPinSecret = undefined;
        throw e;
      }));
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** The user's role right now (Firebase: from their custom claim), or null if access was removed. */
async function currentRole(device: StaffDevice): Promise<StaffRole | null> {
  if (!hasFirebaseCredentials()) return device.role;
  const { getAdminDb } = await import("./store-firestore");
  getAdminDb();
  const { getAuth } = await import("firebase-admin/auth");
  const user = await getAuth()
    .getUser(device.uid)
    .catch(() => null);
  if (!user || user.disabled) return null;
  const role = user.customClaims?.role;
  if (role === "admin" || role === "staff") return role;
  const owner = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return owner && user.email?.toLowerCase() === owner ? "admin" : null;
}

/** Firebase mode: a custom token so the browser's Firebase client (live order board) signs in too. */
export async function firebaseCustomToken(uid: string): Promise<string | null> {
  if (!hasFirebaseCredentials()) return null;
  const { getAdminDb } = await import("./store-firestore");
  getAdminDb();
  const { getAuth } = await import("firebase-admin/auth");
  return getAuth()
    .createCustomToken(uid)
    .catch(() => null);
}
