import "server-only";
import { createHash } from "node:crypto";
import webpush, { WebPushError } from "web-push";
import { formatHuf } from "@/lib/pricing";
import type { Order, PushSubscriptionRecord, VapidKeys } from "@/lib/types";
import type { Store } from "./store";

/** Contact the push services see (Apple requires an https: or mailto: subject). */
const SUBJECT = process.env.PUSH_SUBJECT || "https://erdens-rendeles.onrender.com";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export const subscriptionId = (endpoint: string) => createHash("sha256").update(endpoint).digest("base64url");

/** VAPID keys are generated on first use and kept in the database, so no env setup is needed. */
export async function vapidKeys(store: Store): Promise<VapidKeys> {
  return (await store.getVapidKeys()) ?? store.initVapidKeys(webpush.generateVAPIDKeys());
}

export function newOrderPayload(order: Order): PushPayload {
  const kind = order.fulfillment === "delivery" ? `Kiszállítás · ${order.address?.city ?? ""}`.trim() : "Elvitel";
  const items = order.items.reduce((n, i) => n + i.quantity, 0);
  return {
    title: `Új rendelés ${order.number}`,
    body: `${formatHuf(order.total)} · ${kind} · ${items} tétel`,
    url: "/admin",
    tag: `order-${order.id}`,
  };
}

/** Sends to every registered device (or only `only`); forgets devices the push service says are gone. */
export async function sendPush(store: Store, payload: PushPayload, only?: string): Promise<{ sent: number; failed: number }> {
  const subs = (await store.listPushSubscriptions()).filter((s) => !only || s.id === only);
  if (!subs.length) return { sent: 0, failed: 0 };
  const keys = await vapidKeys(store);
  const body = JSON.stringify(payload);
  const results = await Promise.all(subs.map((s) => sendOne(store, s, body, keys)));
  const sent = results.filter(Boolean).length;
  return { sent, failed: results.length - sent };
}

async function sendOne(store: Store, sub: PushSubscriptionRecord, body: string, keys: VapidKeys): Promise<boolean> {
  try {
    await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, body, {
      vapidDetails: { subject: SUBJECT, ...keys },
      TTL: 15 * 60,
      urgency: "high",
      timeout: 10_000,
    });
    return true;
  } catch (e) {
    if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
      await store.deletePushSubscription(sub.id);
    } else {
      console.error("push failed", sub.device, e instanceof WebPushError ? e.statusCode : e);
    }
    return false;
  }
}

export async function notifyNewOrder(store: Store, order: Order) {
  try {
    await sendPush(store, newOrderPayload(order));
  } catch (e) {
    console.error("new-order push failed", e);
  }
}
