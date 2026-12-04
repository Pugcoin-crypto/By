import { cookies } from "next/headers";
import { requireStaff } from "@/server/admin-auth";
import { DEVICE_COOKIE, deviceFromCookie, removeDevice } from "@/server/pin-auth";
import { getStore } from "@/server/store";

/** Remembered PIN devices: an admin sees everyone's, staff only their own. */
export async function GET(request: Request) {
  const session = await requireStaff(request);
  if (session instanceof Response) return session;
  const current = await deviceFromCookie((await cookies()).get(DEVICE_COOKIE)?.value);
  const devices = (await (await getStore()).listStaffDevices())
    .filter((d) => session.role === "admin" || d.uid === session.uid)
    .map((d) => ({ id: d.id, email: d.email, label: d.label, createdAt: d.createdAt, lastUsedAt: d.lastUsedAt, current: d.id === current?.id }));
  return Response.json({ devices }, { headers: { "cache-control": "no-store" } });
}

/** Forget a device: ?id=… */
export async function DELETE(request: Request) {
  const session = await requireStaff(request);
  if (session instanceof Response) return session;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const store = await getStore();
  const device = await store.getStaffDevice(id);
  if (!device) return new Response(null, { status: 204 });
  if (session.role !== "admin" && device.uid !== session.uid) return Response.json({ error: "Nincs jogosultság." }, { status: 403 });
  await removeDevice(device.id, store);
  const jar = await cookies();
  if ((await deviceFromCookie(jar.get(DEVICE_COOKIE)?.value, store)) === null && jar.get(DEVICE_COOKIE)?.value?.startsWith(`${id}.`)) {
    jar.delete(DEVICE_COOKIE);
  }
  return new Response(null, { status: 204 });
}
