import { z } from "zod";
import { requireStaff } from "@/server/admin-auth";
import { subscriptionId, vapidKeys } from "@/server/push";
import { getStore } from "@/server/store";
import { parseBody } from "../_util";

const subscribeSchema = z.object({
  endpoint: z.url().max(1000).refine((u) => u.startsWith("https://"), "https kell"),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(8).max(100) }),
  device: z.string().trim().max(40).default("Eszköz"),
});

/** The public key the browser needs to subscribe, plus how many devices are on. */
export async function GET(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const store = await getStore();
  const [{ publicKey }, subs] = await Promise.all([vapidKeys(store), store.listPushSubscriptions()]);
  return Response.json({ publicKey, devices: subs.length }, { headers: { "Cache-Control": "no-store" } });
}

/** Registers this device for new-order notifications. */
export async function POST(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, subscribeSchema);
  if (body instanceof Response) return body;
  const id = subscriptionId(body.endpoint);
  await (await getStore()).savePushSubscription({
    id,
    endpoint: body.endpoint,
    keys: body.keys,
    device: body.device,
    by: auth.email || auth.uid,
    createdAt: new Date().toISOString(),
  });
  return Response.json({ id });
}

/** Turns notifications off for one device: { endpoint }. */
export async function DELETE(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, z.object({ endpoint: z.string().min(1).max(1000) }));
  if (body instanceof Response) return body;
  await (await getStore()).deletePushSubscription(subscriptionId(body.endpoint));
  return new Response(null, { status: 204 });
}
