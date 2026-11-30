import "server-only";
import { nextStatuses } from "@/lib/order-status";
import { settlementDay } from "@/lib/settlement";
import type { Order, OrderStatus } from "@/lib/types";
import type { Store } from "./store";

export type OrderActionResult = { ok: true; order: Order } | { ok: false; status: number; error: string };

export async function changeOrderStatus(
  store: Store,
  id: string,
  input: { from: OrderStatus; to: OrderStatus; etaMinutes?: number; rejectReason?: string; courier?: string },
  by: string,
  now = new Date(),
): Promise<OrderActionResult> {
  const order = await store.getOrder(id);
  if (!order) return { ok: false, status: 404, error: "Nincs ilyen rendelés." };
  if (order.status !== input.from) {
    return { ok: false, status: 409, error: "A rendelés állapota közben megváltozott. Frissítsd a listát." };
  }
  if (!nextStatuses(order.status, order.fulfillment).includes(input.to)) {
    return { ok: false, status: 400, error: "Ez a lépés ebből az állapotból nem lehetséges." };
  }
  if (input.to === "rejected" && !input.rejectReason) {
    return { ok: false, status: 400, error: "Add meg az elutasítás okát." };
  }

  const at = now.toISOString();
  const eta = input.to === "accepted" && input.etaMinutes ? input.etaMinutes : undefined;
  const updated = await store.updateOrder(id, input.from, {
    status: input.to,
    statusHistory: [...order.statusHistory, { status: input.to, at, by }],
    ...(eta ? { etaMinutes: eta, etaAt: new Date(now.getTime() + eta * 60_000).toISOString() } : {}),
    ...(input.to === "rejected" ? { rejectReason: input.rejectReason } : {}),
    ...(input.to === "failed" ? { rejectReason: input.rejectReason || "A vevő nem vette át." } : {}),
    ...(input.to === "completed" ? { paymentStatus: "paid" as const } : {}),
    ...(input.to === "on_the_way" && input.courier ? { courier: input.courier } : {}),
  });
  if (!updated) return { ok: false, status: 409, error: "A rendelés állapota közben megváltozott. Frissítsd a listát." };
  return { ok: true, order: updated };
}

export async function setOrderEta(store: Store, id: string, etaMinutes: number, now = new Date()): Promise<OrderActionResult> {
  const order = await store.getOrder(id);
  if (!order) return { ok: false, status: 404, error: "Nincs ilyen rendelés." };
  if (order.status === "completed" || order.status === "rejected" || order.status === "failed") {
    return { ok: false, status: 400, error: "Lezárt rendelés ideje nem módosítható." };
  }
  const updated = await store.updateOrder(id, order.status, {
    etaMinutes,
    etaAt: new Date(now.getTime() + etaMinutes * 60_000).toISOString(),
  });
  return updated ? { ok: true, order: updated } : { ok: false, status: 409, error: "Próbáld újra." };
}

/** Changes who took a delivery out, until that courier's day is settled. */
export async function setOrderCourier(store: Store, id: string, courier: string): Promise<OrderActionResult> {
  const order = await store.getOrder(id);
  if (!order) return { ok: false, status: 404, error: "Nincs ilyen rendelés." };
  if (order.fulfillment !== "delivery" || !["on_the_way", "completed", "failed"].includes(order.status)) {
    return { ok: false, status: 400, error: "Futárt csak kiszállítás alatt vagy után lehet megadni." };
  }
  if (order.settledAt) return { ok: false, status: 400, error: "Ez a rendelés már el van számolva." };
  const updated = await store.updateOrder(id, order.status, { courier });
  return updated ? { ok: true, order: updated } : { ok: false, status: 409, error: "Próbáld újra." };
}

export type SettleResult = { ok: true; settled: number } | { ok: false; status: number; error: string };

/** Marks one courier's delivered orders of a day as handed in. `courier` "" = orders with no courier. */
export async function settleCourierDay(
  store: Store,
  date: string,
  courier: string,
  by: string,
  timeZone = "Europe/Budapest",
  now = new Date(),
): Promise<SettleResult> {
  const orders = await store.listOrdersSince(new Date(new Date(`${date}T00:00:00Z`).getTime() - 86_400_000).toISOString());
  const mine = settlementDay(orders, date, timeZone).couriers.find((c) => c.name === courier);
  if (!mine) return { ok: false, status: 404, error: "Ezen a napon nincs ilyen futár rendelése." };
  if (mine.open.length) return { ok: false, status: 400, error: `Még ${mine.open.length} rendelés úton van. Előbb zárd le őket.` };
  const at = now.toISOString();
  let settled = 0;
  for (const o of mine.delivered) {
    if (o.settledAt) continue;
    if (await store.updateOrder(o.id, "completed", { settledAt: at, settledBy: by })) settled++;
  }
  return { ok: true, settled };
}
