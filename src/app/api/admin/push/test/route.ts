import { z } from "zod";
import { requireStaff } from "@/server/admin-auth";
import { sendPush, subscriptionId } from "@/server/push";
import { getStore } from "@/server/store";
import { parseBody } from "../../_util";

/** Sends a test notification to the calling device: { endpoint }. */
export async function POST(request: Request) {
  const auth = await requireStaff(request);
  if (auth instanceof Response) return auth;
  const body = await parseBody(request, z.object({ endpoint: z.string().min(1).max(1000) }));
  if (body instanceof Response) return body;
  const result = await sendPush(
    await getStore(),
    { title: "Próba értesítés", body: "Ha ezt látod, az új rendelésekről is szólni fog a telefon. 🔔", url: "/admin", tag: "test" },
    subscriptionId(body.endpoint),
  );
  if (!result.sent) return Response.json({ error: "Nem sikerült elküldeni. Kapcsold ki és be újra az értesítést." }, { status: 502 });
  return Response.json(result);
}
