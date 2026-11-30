import type { NextRequest } from "next/server";
import { requireStaff } from "@/server/admin-auth";
import { placeOrder } from "@/server/place-order";
import { getStore } from "@/server/store";

/** Orders created in the last `hours` hours (default 18, max 72), newest first. */
export async function GET(request: NextRequest) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const hours = Math.min(72, Math.max(1, Number(request.nextUrl.searchParams.get("hours")) || 18));
  const since = new Date(Date.now() - hours * 3600_000).toISOString();
  const orders = await (await getStore()).listOrdersSince(since);
  return Response.json({ orders }, { headers: { "Cache-Control": "no-store" } });
}

/** An order taken on the phone: same body as POST /api/orders, plus `etaMinutes`. Starts as accepted. */
export async function POST(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: "Hibás kérés." }, { status: 400 });
  const eta = Number(body.etaMinutes);
  const result = await placeOrder(body, await getStore(), new Date(), {
    by: auth.email || auth.uid,
    etaMinutes: Number.isInteger(eta) && eta >= 5 && eta <= 240 ? eta : undefined,
  });
  if (!result.ok) {
    const { status, error, field, productId } = result;
    return Response.json({ error, field, productId }, { status });
  }
  return Response.json(result.order, { status: 201 });
}
