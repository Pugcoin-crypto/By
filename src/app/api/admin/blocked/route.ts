import { z } from "zod";
import { normalizeHungarianPhone } from "@/lib/phone";
import { requireStaff } from "@/server/admin-auth";
import { getStore } from "@/server/store";
import { parseBody } from "../_util";

const phoneSchema = z.object({ phone: z.string().trim().min(6).max(30), reason: z.string().trim().max(120).optional() });

/** Blocked numbers, newest first. */
export async function GET(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  return Response.json({ blocked: await (await getStore()).listBlockedPhones() }, { headers: { "Cache-Control": "no-store" } });
}

/** Block a number from ordering online: { phone, reason? }. Any staff member may do it during service. */
export async function POST(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, phoneSchema);
  if (body instanceof Response) return body;
  const phone = normalizeHungarianPhone(body.phone);
  if (!phone) return Response.json({ error: "Érvénytelen telefonszám." }, { status: 400 });
  await (await getStore()).blockPhone({
    phone,
    ...(body.reason ? { reason: body.reason } : {}),
    by: auth.email || auth.uid,
    at: new Date().toISOString(),
  });
  return Response.json({ phone });
}

/** Lift a block: { phone }. Admin only. */
export async function DELETE(request: Request) {
  const auth = await requireStaff(request, "admin");
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, phoneSchema.pick({ phone: true }));
  if (body instanceof Response) return body;
  const phone = normalizeHungarianPhone(body.phone);
  if (!phone) return Response.json({ error: "Érvénytelen telefonszám." }, { status: 400 });
  await (await getStore()).unblockPhone(phone);
  return new Response(null, { status: 204 });
}
