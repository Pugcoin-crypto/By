import { localDate } from "./stats";
import type { Order } from "./types";

export interface CourierDay {
  /** Courier name; "" collects deliveries with no courier set. */
  name: string;
  /** Completed deliveries, oldest first. */
  delivered: Order[];
  /** Still on the way. */
  open: Order[];
  /** Taken out but not delivered (customer not home, refused). Not counted in the money. */
  failed: Order[];
  /** Cash the courier has to hand in. */
  cash: number;
  /** Already paid on the card terminal. */
  card: number;
  total: number;
  /** True when every delivered order is settled (and there is at least one). */
  settled: boolean;
  settledAt?: string;
}

export interface SettlementDay {
  date: string;
  couriers: CourierDay[];
}

/** Groups one local day's deliveries by courier and totals what each has to hand in. */
export function settlementDay(orders: Order[], date: string, timeZone = "Europe/Budapest"): SettlementDay {
  const byCourier = new Map<string, CourierDay>();
  const day = orders
    .filter((o) => o.fulfillment === "delivery" && (o.status === "on_the_way" || o.status === "completed" || o.status === "failed"))
    .filter((o) => localDate(new Date(o.createdAt), timeZone) === date)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const o of day) {
    const name = o.courier ?? "";
    const c = byCourier.get(name) ?? { name, delivered: [], open: [], failed: [], cash: 0, card: 0, total: 0, settled: false };
    if (o.status === "on_the_way") c.open.push(o);
    else if (o.status === "failed") c.failed.push(o);
    else {
      c.delivered.push(o);
      if (o.paymentMethod === "cash") c.cash += o.total;
      else c.card += o.total;
      c.total += o.total;
    }
    byCourier.set(name, c);
  }

  const couriers = [...byCourier.values()].map((c) => {
    const settled = c.delivered.length > 0 && c.open.length === 0 && c.delivered.every((o) => o.settledAt);
    const settledAt = settled ? c.delivered.map((o) => o.settledAt!).sort().at(-1) : undefined;
    return { ...c, settled, settledAt };
  });
  // Named couriers alphabetically, the "no courier" bucket last.
  couriers.sort((a, b) => (a.name === "" ? 1 : b.name === "" ? -1 : a.name.localeCompare(b.name, "hu")));
  return { date, couriers };
}
