import type { NextRequest } from "next/server";
import { settlementSchema } from "@/lib/admin-schemas";
import { settlementDay } from "@/lib/settlement";
import { localDate } from "@/lib/stats";
import { requireStaff } from "@/server/admin-auth";
import { settleCourierDay } from "@/server/admin-orders";
import { getStore } from "@/server/store";
import { parseBody } from "../_util";

const TZ = "Europe/Budapest";

/** ?date=YYYY-MM-DD (default: today in Budapest) → deliveries of that day grouped by courier. */
export async function GET(request: NextRequest) {
  const auth = await requireStaff(request, "admin");
  if (auth instanceof Response) return auth;
  const raw = request.nextUrl.searchParams.get("date");
  const date = raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : localDate(new Date(), TZ);
  const since = new Date(new Date(`${date}T00:00:00Z`).getTime() - 86_400_000).toISOString();
  const orders = await (await getStore()).listOrdersSince(since);
  return Response.json(settlementDay(orders, date, TZ), { headers: { "Cache-Control": "no-store" } });
}

/** { date, courier } → marks that courier's delivered orders of the day as settled. */
export async function POST(request: Request) {
  const auth = await requireStaff(request, "admin");
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, settlementSchema);
  if (body instanceof Response) return body;
  const result = await settleCourierDay(await getStore(), body.date, body.courier, auth.email || auth.uid, TZ);
  return result.ok ? Response.json(result) : Response.json({ error: result.error }, { status: result.status });
}
