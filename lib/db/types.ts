export type Role = "master" | "staff";
export type Fulfillment = "delivery" | "pickup";
export type CapabilityId =
  | "products.manage" | "users.manage" | "orders.view"
  | "orders.updateStatus" | "pos.create" | "logs.view"
  | "settings.manage";
export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface Settings {
  businessName: string;
  taxRatePercent: number;
  priceIncludesTax: boolean;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  receiptFooter: string;
}
export interface User {
  id: string; name: string; email: string; passwordHash: string;
  role: Role; capabilities: CapabilityId[]; active: boolean;
  createdAt: string; updatedAt: string; lastLoginAt: string | null;
}
export interface AddOn { id: string; label: string; price: number }
export interface ProductVariant { id: string; label: string; price: number }
export interface Product {
  id: string; name: string; categoryId: string;
  price: number; variants: ProductVariant[]; addOns: AddOn[];
  image?: string;
  active: boolean; createdAt: string; updatedAt: string;
}
export type PaymentMethod = "cash" | "card" | "qris";
export interface TransactionLine {
  productId: string; name: string; variantId?: string; variantLabel?: string;
  variantPrice?: number;           // NEW: surcharge for the chosen variant, 0/absent = free
  qty: number; unitPrice: number; addOns: AddOn[]; note?: string;
}
export type TransactionStatus = "pending"|"paid"|"preparing"|"ready"|"completed"|"cancelled";
export interface StatusChange {
  from: TransactionStatus | null; to: TransactionStatus;
  at: string; byUserId: string; byName: string;
}
export interface Transaction {
  id: string; number: string; createdAt: string;
  cashierId: string; cashierName: string;
  items: TransactionLine[]; subtotal: number; total: number;
  fulfillment: Fulfillment;
  taxRatePercent: number;
  priceIncludesTax: boolean;
  taxAmount: number;
  paymentMethod: PaymentMethod; status: TransactionStatus;
  statusHistory: StatusChange[];
}
export type LogAction =
  | "user.login" | "user.login_failed" | "user.logout"
  | "user.create" | "user.update" | "user.delete"
  | "product.create" | "product.update" | "product.delete"
  | "transaction.create" | "transaction.status_change"
  | "category.create" | "category.update" | "category.delete"
  | "settings.update";
export interface ActivityLog {
  id: string; at: string;
  actorId: string | null; actorName: string | null;
  action: LogAction;
  targetType: "user" | "product" | "transaction" | "session" | "category" | "settings" | null;
  targetId: string | null; detail: string;
}
export type Session = { userId: string; loginAt: string } | null;
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const STATUS_TRANSITIONS: Record<TransactionStatus, TransactionStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["preparing"],
  preparing: ["ready"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};
export const CAPABILITIES: { id: CapabilityId; label: string; description: string }[] = [
  { id: "products.manage", label: "Manage products", description: "Create, edit, delete products" },
  { id: "users.manage", label: "Manage users", description: "Create, edit, delete users and assign capabilities" },
  { id: "orders.view", label: "View orders", description: "See transactions and their details" },
  { id: "orders.updateStatus", label: "Update order status", description: "Advance transaction statuses" },
  { id: "pos.create", label: "Create orders (POS)", description: "Ring up manual orders" },
  { id: "logs.view", label: "View activity logs", description: "See the audit log" },
  { id: "settings.manage", label: "Manage settings", description: "Change business, tax, and fulfillment settings" },
];
