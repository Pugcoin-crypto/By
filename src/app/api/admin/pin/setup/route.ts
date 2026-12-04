import { cookies } from "next/headers";
import { z } from "zod";
import { requireStaff } from "@/server/admin-auth";
import { DEVICE_COOKIE, deviceCookieOptions, registerDevice } from "@/server/pin-auth";
import { parseBody } from "../../_util";

/** Set (or change) the PIN for this browser: { pin }. Needs a signed-in session. */
export async function POST(request: Request) {
  const session = await requireStaff(request);
  if (session instanceof Response) return session;
  const body = await parseBody(request, z.object({ pin: z.string().max(12) }));
  if (body instanceof Response) return body;
  const jar = await cookies();
  const result = await registerDevice(session, body.pin, request.headers.get("user-agent"), jar.get(DEVICE_COOKIE)?.value);
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  jar.set(DEVICE_COOKIE, result.cookie, deviceCookieOptions);
  return Response.json({ id: result.device.id, label: result.device.label });
}
