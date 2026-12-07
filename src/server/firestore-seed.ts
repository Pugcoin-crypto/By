import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import { drinkProducts, retiredDrinkIds, seedCatalog, seedSettings, seedZones } from "@/lib/menu-seed";
import { COLLECTIONS } from "./store-firestore";

/**
 * Writes the starting menu, settings and delivery zones.
 * Without `force` it does nothing when the store settings already exist.
 * Returns true when it wrote anything.
 */
export async function seedFirestore(db: Firestore, force = false): Promise<boolean> {
  const settingsRef = db.collection(COLLECTIONS.settings).doc("store");
  if (!force && (await settingsRef.get()).exists) return false;

  const batch = db.batch();
  for (const c of seedCatalog.categories) batch.set(db.collection(COLLECTIONS.categories).doc(c.id), c);
  for (const p of seedCatalog.products) batch.set(db.collection(COLLECTIONS.products).doc(p.id), p);
  for (const g of seedCatalog.modifierGroups) batch.set(db.collection(COLLECTIONS.modifierGroups).doc(g.id), g);
  for (const z of seedZones) batch.set(db.collection(COLLECTIONS.deliveryZones).doc(z.id), z);
  batch.set(settingsRef, seedSettings);
  await batch.commit();
  return true;
}

/**
 * One-off menu changes for a database that was seeded earlier. Each runs once:
 * its id is recorded in private/migrations, so later admin edits are kept.
 */
export async function migrateFirestore(db: Firestore): Promise<void> {
  const ref = db.collection(COLLECTIONS.private).doc("migrations");
  const done = ((await ref.get()).data() ?? {}) as Record<string, string>;
  if (!done["drinks-2026-12"]) {
    await addDrinkProducts(db);
    await ref.set({ "drinks-2026-12": new Date().toISOString() }, { merge: true });
  }
}

/**
 * 2026-12: one product per drink with its own photo. Adds the new drinks
 * before the remaining drinks of the category, and removes "Üdítő 0,33 l",
 * "Üdítő 0,5 l" and "Ásványvíz", which the new products replace.
 */
async function addDrinkProducts(db: Firestore): Promise<void> {
  const col = db.collection(COLLECTIONS.products);
  const existing = await col.where("categoryId", "==", "italok").get();
  const orders = existing.docs.filter((d) => !retiredDrinkIds.includes(d.id)).map((d) => Number(d.data().sortOrder) || 0);
  const first = orders.length ? Math.min(...orders) : 1000;
  const batch = db.batch();
  drinkProducts.forEach((p, i) => {
    const seeded = seedCatalog.products.find((s) => s.id === p.id)!;
    const doc = col.doc(p.id);
    const old = existing.docs.find((d) => d.id === p.id);
    // An existing product (Ayran) keeps its name, price and availability; only its place changes.
    const sortOrder = first - 1 + (i + 1) / 100;
    batch.set(doc, old ? { sortOrder } : { ...seeded, sortOrder }, { merge: true });
  });
  for (const id of retiredDrinkIds) batch.delete(col.doc(id));
  await batch.commit();
}
