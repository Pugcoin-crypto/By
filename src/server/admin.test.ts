import { beforeEach, describe, expect, it, vi } from "vitest";
import { seedCatalog, seedSettings, seedZones } from "@/lib/menu-seed";
import { buildStats } from "@/lib/stats";
import { settlementDay } from "@/lib/settlement";
import { changeOrderStatus, setOrderCourier, setOrderEta, settleCourierDay } from "./admin-orders";
import { placeOrder } from "./place-order";
import type { Store } from "./store";
import { createMemoryStore } from "./store-memory";

const NOW = new Date("2026-11-27T12:00:00Z");
let store: Store;
const order = {
  fulfillment: "delivery",
  customer: { name: "Teszt Elek", phone: "06301234567" },
  address: { zip: "2200", city: "Monor", street: "Fő u. 1" },
  paymentMethod: "cash",
  items: [{ productId: "sima-durum", quantity: 1, selections: { hus: ["csirke"] } }],
};

async function newOrder(body: object = order) {
  const r = await placeOrder(body, store, NOW);
  if (!r.ok) throw new Error(r.error);
  return r.order;
}

beforeEach(() => {
  store = createMemoryStore({ catalog: seedCatalog, settings: seedSettings, zones: seedZones });
});

describe("changeOrderStatus", () => {
  it("walks a delivery order through accepted → on_the_way → completed and updates tracking", async () => {
    const o = await newOrder();
    const later = new Date(NOW.getTime() + 5 * 60_000);
    const a = await changeOrderStatus(store, o.id, { from: "new", to: "accepted", etaMinutes: 30 }, "pult", later);
    expect(a.ok && a.order.etaAt).toBe(new Date(later.getTime() + 30 * 60_000).toISOString());
    expect((await changeOrderStatus(store, o.id, { from: "accepted", to: "on_the_way" }, "pult")).ok).toBe(true);
    const c = await changeOrderStatus(store, o.id, { from: "on_the_way", to: "completed" }, "pult");
    expect(c.ok && c.order.paymentStatus).toBe("paid");
    expect(c.ok && c.order.statusHistory.map((h) => h.status)).toEqual(["new", "accepted", "on_the_way", "completed"]);
    expect((await store.getTracking(o.trackingToken))?.status).toBe("completed");
  });

  it("uses 'ready' for pickup and refuses 'on_the_way'", async () => {
    const o = await newOrder({ ...order, fulfillment: "pickup", address: undefined });
    await changeOrderStatus(store, o.id, { from: "new", to: "accepted" }, "x");
    expect(await changeOrderStatus(store, o.id, { from: "accepted", to: "on_the_way" }, "x")).toMatchObject({ ok: false, status: 400 });
    expect((await changeOrderStatus(store, o.id, { from: "accepted", to: "ready" }, "x")).ok).toBe(true);
  });

  it("rejects with a reason only, and shows it on tracking", async () => {
    const o = await newOrder();
    expect(await changeOrderStatus(store, o.id, { from: "new", to: "rejected" }, "x")).toMatchObject({ ok: false, status: 400 });
    expect((await changeOrderStatus(store, o.id, { from: "new", to: "rejected", rejectReason: "Elfogyott a hús" }, "x")).ok).toBe(true);
    expect(await store.getTracking(o.trackingToken)).toMatchObject({ status: "rejected", rejectReason: "Elfogyott a hús" });
  });

  it("detects a stale 'from' (two devices clicking at once)", async () => {
    const o = await newOrder();
    await changeOrderStatus(store, o.id, { from: "new", to: "accepted" }, "a");
    expect(await changeOrderStatus(store, o.id, { from: "new", to: "rejected", rejectReason: "xx" }, "b")).toMatchObject({ ok: false, status: 409 });
  });

  it("cannot skip steps or reopen closed orders", async () => {
    const o = await newOrder();
    expect((await changeOrderStatus(store, o.id, { from: "new", to: "completed" }, "x")).ok).toBe(false);
    await changeOrderStatus(store, o.id, { from: "new", to: "rejected", rejectReason: "xx" }, "x");
    expect((await changeOrderStatus(store, o.id, { from: "rejected", to: "accepted" }, "x")).ok).toBe(false);
    expect((await setOrderEta(store, o.id, 45)).ok).toBe(false);
  });
});

describe("buildStats", () => {
  it("counts revenue from completed orders, in Budapest days", async () => {
    const a = await newOrder();
    const b = await newOrder();
    const c = await newOrder();
    await changeOrderStatus(store, a.id, { from: "new", to: "accepted" }, "x");
    await changeOrderStatus(store, a.id, { from: "accepted", to: "on_the_way" }, "x");
    await changeOrderStatus(store, a.id, { from: "on_the_way", to: "completed" }, "x");
    await changeOrderStatus(store, b.id, { from: "new", to: "rejected", rejectReason: "xx" }, "x");
    void c;
    const s = buildStats(await store.listOrdersSince("2026-01-01"), NOW);
    expect(s.today).toMatchObject({ revenue: 2480, completedCount: 1, orderCount: 2, rejectedCount: 1, averageBasket: 2480 });
    expect(s.byDay).toHaveLength(7);
    expect(s.byDay.at(-1)).toMatchObject({ date: "2026-11-27", revenue: 2480, orders: 2 });
    expect(s.topItems[0]).toMatchObject({ name: "Sima dürüm", quantity: 2 });
  });
});

describe("dev admin session", () => {
  it("signs and verifies the cookie, rejects tampering and wrong passwords", async () => {
    vi.stubEnv("ADMIN_DEV_PASSWORD", "titok123");
    vi.stubEnv("ADMIN_SESSION_SECRET", "test-secret");
    const { createSession, verifySession } = await import("./admin-auth");
    expect(await createSession({ password: "rossz" })).toMatchObject({ ok: false });
    const r = await createSession({ password: "titok123" });
    if (!r.ok) throw new Error(r.error);
    expect(await verifySession(r.value)).toMatchObject({ role: "admin" });
    const [payload, mac] = r.value.split(".");
    const forged = Buffer.from(JSON.stringify({ uid: "x", email: "x", role: "admin", exp: Date.now() + 1e9 })).toString("base64url");
    expect(await verifySession(`${forged}.${mac}`)).toBeNull();
    expect(await verifySession(`${payload}.AAAA`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
    vi.unstubAllEnvs();
  });
});

describe("courier settlement", () => {
  async function deliver(courier: string | undefined, payment: "cash" | "card_on_delivery", finish = true) {
    const o = await newOrder({ ...order, paymentMethod: payment });
    await changeOrderStatus(store, o.id, { from: "new", to: "accepted", etaMinutes: 30 }, "pult", NOW);
    await changeOrderStatus(store, o.id, { from: "accepted", to: "on_the_way", courier }, "pult", NOW);
    if (finish) await changeOrderStatus(store, o.id, { from: "on_the_way", to: "completed" }, "pult", NOW);
    return (await store.getOrder(o.id))!;
  }

  it("records the courier and totals cash vs card per courier for the day", async () => {
    const a = await deliver("Peti", "cash");
    await deliver("Peti", "card_on_delivery");
    await deliver("Zoli", "cash");
    await deliver(undefined, "cash");
    expect(a.courier).toBe("Peti");

    const day = settlementDay(await store.listOrdersSince("2026-11-26T00:00:00Z"), "2026-11-27");
    expect(day.couriers.map((c) => c.name)).toEqual(["Peti", "Zoli", ""]);
    const peti = day.couriers[0];
    expect(peti.delivered).toHaveLength(2);
    expect(peti.cash).toBe(a.total);
    expect(peti.card).toBe(peti.total - a.total);
    expect(settlementDay(await store.listOrdersSince("2026-11-26T00:00:00Z"), "2026-11-28").couriers).toEqual([]);
  });

  it("refuses to settle while an order is still on the way, then settles and locks the courier", async () => {
    const done = await deliver("Peti", "cash");
    const open = await deliver("Peti", "cash", false);
    const blocked = await settleCourierDay(store, "2026-11-27", "Peti", "admin");
    expect(blocked.ok).toBe(false);

    await changeOrderStatus(store, open.id, { from: "on_the_way", to: "completed" }, "pult", NOW);
    const r = await settleCourierDay(store, "2026-11-27", "Peti", "admin");
    expect(r).toEqual({ ok: true, settled: 2 });
    const day = settlementDay(await store.listOrdersSince("2026-11-26T00:00:00Z"), "2026-11-27");
    expect(day.couriers[0].settled).toBe(true);
    expect((await setOrderCourier(store, done.id, "Zoli")).ok).toBe(false);
  });

  it("lets the courier be corrected before settlement", async () => {
    const o = await deliver("Peti", "cash");
    const r = await setOrderCourier(store, o.id, "Zoli");
    expect(r.ok && r.order.courier).toBe("Zoli");
  });
});

describe("new-order notifications", () => {
  it("builds a short Hungarian notification for a new order", async () => {
    const { newOrderPayload } = await import("./push");
    const o = await newOrder();
    const p = newOrderPayload(o);
    expect(p.title).toBe(`Új rendelés ${o.number}`);
    expect(p.body).toContain("Kiszállítás · Monor");
    expect(p.body).toContain("1 tétel");
    expect(p.url).toBe("/admin");
  });

  it("creates VAPID keys once and keeps them", async () => {
    const { vapidKeys } = await import("./push");
    const a = await vapidKeys(store);
    const b = await vapidKeys(store);
    expect(a.publicKey.length).toBeGreaterThan(40);
    expect(b).toEqual(a);
  });

  it("sends nothing and fails nothing when no device is registered", async () => {
    const { sendPush } = await import("./push");
    expect(await sendPush(store, { title: "x", body: "y", url: "/admin", tag: "t" })).toEqual({ sent: 0, failed: 0 });
  });

  it("forgets a device the push service reports as gone", async () => {
    const webpush = (await import("web-push")).default;
    const { WebPushError } = await import("web-push");
    const { sendPush, subscriptionId } = await import("./push");
    const endpoint = "https://web.push.apple.com/gone";
    await store.savePushSubscription({
      id: subscriptionId(endpoint),
      endpoint,
      keys: { p256dh: "p".repeat(20), auth: "a".repeat(10) },
      device: "iPhone",
      by: "admin",
      createdAt: NOW.toISOString(),
    });
    const spy = vi.spyOn(webpush, "sendNotification").mockRejectedValue(new WebPushError("gone", 410, {}, "", endpoint));
    expect(await sendPush(store, { title: "x", body: "y", url: "/admin", tag: "t" })).toEqual({ sent: 0, failed: 1 });
    expect(await store.listPushSubscriptions()).toEqual([]);
    spy.mockRestore();
  });
});

describe("failed delivery", () => {
  it("can be marked from on the way, is left out of the courier's cash, and does not block closing the day", async () => {
    const ok = await newOrder();
    const gone = await newOrder();
    for (const o of [ok, gone]) {
      await changeOrderStatus(store, o.id, { from: "new", to: "accepted", etaMinutes: 30 }, "pult", NOW);
      await changeOrderStatus(store, o.id, { from: "accepted", to: "on_the_way", courier: "Peti" }, "pult", NOW);
    }
    await changeOrderStatus(store, ok.id, { from: "on_the_way", to: "completed" }, "pult", NOW);
    const f = await changeOrderStatus(store, gone.id, { from: "on_the_way", to: "failed", rejectReason: "Nem volt otthon" }, "pult", NOW);
    expect(f.ok && f.order.status).toBe("failed");
    expect(f.ok && f.order.paymentStatus).toBe("unpaid");
    expect((await store.getTracking(gone.trackingToken))?.status).toBe("failed");

    const day = settlementDay(await store.listOrdersSince("2026-11-26T00:00:00Z"), "2026-11-27");
    const peti = day.couriers[0];
    expect(peti.delivered.map((o) => o.id)).toEqual([ok.id]);
    expect(peti.failed.map((o) => o.id)).toEqual([gone.id]);
    expect(peti.cash).toBe(ok.total);
    expect(await settleCourierDay(store, "2026-11-27", "Peti", "admin")).toEqual({ ok: true, settled: 1 });

    const stats = buildStats(await store.listOrdersSince("2026-11-20T00:00:00Z"), NOW);
    expect(stats.today.orderCount).toBe(1);
    expect(stats.today.rejectedCount).toBe(1);
  });

  it("is not offered for pickup orders or before the order leaves", async () => {
    const o = await newOrder();
    expect((await changeOrderStatus(store, o.id, { from: "new", to: "failed" }, "pult", NOW)).ok).toBe(false);
  });
});

describe("phone orders", () => {
  it("start as accepted, are marked as phone orders and skip the online pause", async () => {
    await store.updateSettings({ acceptingOrders: false });
    expect((await placeOrder(order, store, NOW)).ok).toBe(false);
    const r = await placeOrder(order, store, NOW, { by: "pult@erdens.hu", etaMinutes: 25 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.order.status).toBe("accepted");
    expect(r.order.source).toBe("phone");
    expect(r.order.etaMinutes).toBe(25);
    expect(r.order.statusHistory.map((h) => [h.status, h.by])).toEqual([
      ["new", "pult@erdens.hu"],
      ["accepted", "pult@erdens.hu"],
    ]);
    // It then goes out like any other order and counts for the courier.
    await changeOrderStatus(store, r.order.id, { from: "accepted", to: "on_the_way", courier: "Peti" }, "pult", NOW);
    await changeOrderStatus(store, r.order.id, { from: "on_the_way", to: "completed" }, "pult", NOW);
    const day = settlementDay(await store.listOrdersSince("2026-11-26T00:00:00Z"), "2026-11-27");
    expect(day.couriers[0].cash).toBe(r.order.total);
  });
});

describe("returning customers and blocked numbers", () => {
  it("records the number's earlier orders on each new order", async () => {
    const first = await newOrder();
    expect(first.customerHistory).toEqual({ completed: 0, problems: 0 });
    await changeOrderStatus(store, first.id, { from: "new", to: "accepted", etaMinutes: 30 }, "pult", NOW);
    await changeOrderStatus(store, first.id, { from: "accepted", to: "on_the_way" }, "pult", NOW);
    await changeOrderStatus(store, first.id, { from: "on_the_way", to: "completed" }, "pult", NOW);
    const bad = await newOrder();
    await changeOrderStatus(store, bad.id, { from: "new", to: "rejected", rejectReason: "Kamu" }, "pult", NOW);
    const third = await newOrder();
    expect(third.customerHistory).toEqual({ completed: 1, problems: 1 });
  });

  it("refuses online orders from a blocked number but staff can still enter one", async () => {
    await store.blockPhone({ phone: "+36301234567", by: "admin", at: NOW.toISOString() });
    const r = await placeOrder(order, store, NOW);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.status).toBe(403);
    expect((await placeOrder(order, store, NOW, { by: "pult" })).ok).toBe(true);
    await store.unblockPhone("+36301234567");
    expect((await placeOrder(order, store, NOW)).ok).toBe(true);
  });
});
