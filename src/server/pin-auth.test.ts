import { beforeEach, describe, expect, it } from "vitest";
import { seedCatalog, seedSettings, seedZones } from "@/lib/menu-seed";
import { deviceLabel, MAX_PIN_ATTEMPTS, pinLogin, pinProblem, registerDevice, removeDevice, verifyPinSession } from "./pin-auth";
import type { Store } from "./store";
import { createMemoryStore } from "./store-memory";

const ADMIN = { uid: "u1", email: "gabor@example.com", role: "admin" as const };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
let store: Store;

beforeEach(() => {
  store = createMemoryStore({ catalog: seedCatalog, settings: seedSettings, zones: seedZones });
});

async function setup(pin = "2580") {
  const r = await registerDevice(ADMIN, pin, IPHONE, undefined, store);
  if (!r.ok) throw new Error(r.error);
  return r;
}

describe("pinProblem", () => {
  it("accepts 4–6 digits and rejects easy or malformed PINs", () => {
    expect(pinProblem("2580")).toBeNull();
    expect(pinProblem("739164")).toBeNull();
    expect(pinProblem("123")).not.toBeNull();
    expect(pinProblem("1234567")).not.toBeNull();
    expect(pinProblem("12a4")).not.toBeNull();
    expect(pinProblem("0000")).not.toBeNull();
    expect(pinProblem("1234")).not.toBeNull();
    expect(pinProblem("6543")).not.toBeNull();
  });
});

describe("PIN sign-in", () => {
  it("labels the device and never stores the PIN or the secret in clear", async () => {
    const { device, cookie } = await setup();
    expect(device.label).toBe("iPhone · Safari");
    expect(deviceLabel(null)).toBe("Ismeretlen eszköz");
    const stored = JSON.stringify(await store.getStaffDevice(device.id));
    expect(stored).not.toContain("2580");
    expect(stored).not.toContain(cookie.split(".")[1]);
  });

  it("opens a session with the right PIN on the remembered device", async () => {
    const { cookie } = await setup();
    const r = await pinLogin(cookie, "2580", store);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(await verifyPinSession(r.value, store)).toEqual(ADMIN);
    expect(r.device.lastUsedAt).toBeDefined();
  });

  it("needs the device secret: the PIN alone or a forged cookie does not work", async () => {
    const { cookie, device } = await setup();
    expect((await pinLogin(undefined, "2580", store)).ok).toBe(false);
    const forged = await pinLogin(`${device.id}.${"x".repeat(43)}`, "2580", store);
    expect(forged.ok === false && forged.reason).toBe("no_device");
    expect(cookie).toContain(device.id);
  });

  it("counts wrong PINs and forgets the device after the 5th", async () => {
    const { cookie, device } = await setup();
    for (let i = 1; i < MAX_PIN_ATTEMPTS; i++) {
      const r = await pinLogin(cookie, "9999", store);
      expect(r.ok === false && r.attemptsLeft).toBe(MAX_PIN_ATTEMPTS - i);
    }
    const last = await pinLogin(cookie, "9999", store);
    expect(last.ok === false && last.reason).toBe("locked");
    expect(await store.getStaffDevice(device.id)).toBeNull();
    expect((await pinLogin(cookie, "2580", store)).ok).toBe(false);
  });

  it("resets the wrong-PIN counter after a good login", async () => {
    const { cookie, device } = await setup();
    await pinLogin(cookie, "1111", store);
    await pinLogin(cookie, "2580", store);
    expect((await store.getStaffDevice(device.id))?.failedAttempts).toBe(0);
  });

  it("ends the session when the device is removed, and rejects tampered or expired sessions", async () => {
    const { cookie, device } = await setup();
    const r = await pinLogin(cookie, "2580", store);
    if (!r.ok) throw new Error(r.error);
    const [, payload, mac] = r.value.split(".");
    expect(await verifyPinSession(`p.${payload}.${mac.slice(0, -2)}xx`, store)).toBeNull();
    expect(await verifyPinSession(r.value, store, Date.now() + 31 * 24 * 3600_000)).toBeNull();
    await removeDevice(device.id, store);
    expect(await verifyPinSession(r.value, store)).toBeNull();
  });

  it("replaces the browser's previous device when a new PIN is set", async () => {
    const first = await setup("2580");
    const second = await registerDevice(ADMIN, "1357", IPHONE, first.cookie, store);
    expect(second.ok).toBe(true);
    expect(await store.getStaffDevice(first.device.id)).toBeNull();
    expect((await store.listStaffDevices()).length).toBe(1);
  });
});
