import { cookies } from "next/headers";
import { z } from "zod";
import { crossOrigin, pinSessionCookieOptions, SESSION_COOKIE } from "@/server/admin-auth";
import { DEVICE_COOKIE, deviceFromCookie, firebaseCustomToken, pinLogin, removeDevice } from "@/server/pin-auth";
import { rateLimit } from "@/server/rate-limit";
import { parseBody } from "../_util";

/** Whether this browser is a remembered device: { device: { email, label, pinLength } | null }. */
export async function GET() {
  const device = await deviceFromCookie((await cookies()).get(DEVICE_COOKIE)?.value);
  return Response.json(
    { device: device ? { email: device.email, label: device.label, pinLength: device.pinLength } : null },
    { headers: { "cache-control": "no-store" } },
  );
}

/** Sign in with the PIN: { pin }. */
export async function POST(request: Request) {
  if (crossOrigin(request)) return Response.json({ error: "Tiltott kérés." }, { status: 403 });
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`pin:${ip}`, 10, 10 * 60_000)) {
    return Response.json({ error: "Túl sok próbálkozás. Várj pár percet." }, { status: 429 });
  }
  const body = await parseBody(request, z.object({ pin: z.string().max(12) }));
  if (body instanceof Response) return body;
  const jar = await cookies();
  const result = await pinLogin(jar.get(DEVICE_COOKIE)?.value, body.pin);
  if (!result.ok) {
    if (result.reason !== "wrong") jar.delete(DEVICE_COOKIE);
    return Response.json({ error: result.error, reason: result.reason, attemptsLeft: result.attemptsLeft }, { status: 401 });
  }
  jar.set(SESSION_COOKIE, result.value, pinSessionCookieOptions);
  return Response.json({ email: result.session.email, role: result.session.role, customToken: await firebaseCustomToken(result.session.uid) });
}

/** "Not me / forget this device": removes the device and its cookie. */
export async function DELETE(request: Request) {
  if (crossOrigin(request)) return Response.json({ error: "Tiltott kérés." }, { status: 403 });
  const jar = await cookies();
  const device = await deviceFromCookie(jar.get(DEVICE_COOKIE)?.value);
  if (device) await removeDevice(device.id);
  jar.delete(DEVICE_COOKIE);
  return new Response(null, { status: 204 });
}
