// Data access. Two implementations share one interface:
// - Firestore (production), when Firebase Admin credentials are configured;
// - in-memory with the seed menu, for local development and tests.

import "server-only";
import type {
  Catalog,
  Category,
  DeliveryZone,
  ModifierGroup,
  Order,
  OrderStatus,
  OrderTracking,
  Product,
  PushSubscriptionRecord,
  BlockedPhone,
  StaffDevice,
  StoreSettings,
  VapidKeys,
} from "@/lib/types";

export type NewOrder = Omit<Order, "id" | "number">;

export interface OrderPatch {
  status?: OrderStatus;
  etaMinutes?: number;
  etaAt?: string;
  rejectReason?: string;
  paymentStatus?: Order["paymentStatus"];
  statusHistory?: Order["statusHistory"];
  courier?: string;
  settledAt?: string;
  settledBy?: string;
}

export interface Store {
  readonly kind: "firestore" | "memory";
  getCatalog(): Promise<Catalog>;
  getSettings(): Promise<StoreSettings>;
  getZones(): Promise<DeliveryZone[]>;
  /** Assigns the next order number atomically and writes the public tracking view. */
  createOrder(order: NewOrder): Promise<Order>;
  getOrder(id: string): Promise<Order | null>;
  getTracking(token: string): Promise<OrderTracking | null>;
  listOrdersSince(sinceIso: string): Promise<Order[]>;
  /** Most recent orders from one (normalised) phone number. */
  listOrdersByPhone(phone: string, limit?: number): Promise<Order[]>;
  /** Applies `patch` if `expectedStatus` still holds; returns the new order or null on conflict. */
  updateOrder(id: string, expectedStatus: OrderStatus, patch: OrderPatch): Promise<Order | null>;

  // Admin: menu and settings.
  saveProduct(product: Product): Promise<void>;
  setProductAvailable(id: string, available: boolean): Promise<boolean>;
  deleteProduct(id: string): Promise<void>;
  saveCategory(category: Category): Promise<void>;
  saveModifierGroup(group: ModifierGroup): Promise<void>;
  saveZone(zone: DeliveryZone): Promise<void>;
  updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings>;

  // Phone notifications. The keys are created once and never leave the server.
  getVapidKeys(): Promise<VapidKeys | null>;
  /** Stores `keys` unless keys already exist; returns whichever keys are stored. */
  initVapidKeys(keys: VapidKeys): Promise<VapidKeys>;
  listPushSubscriptions(): Promise<PushSubscriptionRecord[]>;
  savePushSubscription(sub: PushSubscriptionRecord): Promise<void>;
  deletePushSubscription(id: string): Promise<void>;

  // Blocked phone numbers (personal data, so not in the public settings document).
  getBlockedPhone(phone: string): Promise<BlockedPhone | null>;
  listBlockedPhones(): Promise<BlockedPhone[]>;
  blockPhone(entry: BlockedPhone): Promise<void>;
  unblockPhone(phone: string): Promise<void>;

  // PIN sign-in devices and server-only secrets.
  /** Returns the stored secret `name`, creating it from `make()` the first time. */
  getOrInitSecret(name: string, make: () => string): Promise<string>;
  getStaffDevice(id: string): Promise<StaffDevice | null>;
  listStaffDevices(): Promise<StaffDevice[]>;
  saveStaffDevice(device: StaffDevice): Promise<void>;
  deleteStaffDevice(id: string): Promise<void>;
}

let instance: Store | undefined;

export async function getStore(): Promise<Store> {
  if (instance) return instance;
  if (hasFirebaseCredentials()) {
    const { createFirestoreStore } = await import("./store-firestore");
    instance = createFirestoreStore();
  } else {
    const { createMemoryStore } = await import("./store-memory");
    instance = createMemoryStore();
  }
  return instance;
}

export function hasFirebaseCredentials(): boolean {
  return Boolean(
    process.env.FIREBASE_SERVICE_ACCOUNT_KEY ||
      (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) ||
      (process.env.FIRESTORE_EMULATOR_HOST && process.env.FIREBASE_PROJECT_ID),
  );
}
