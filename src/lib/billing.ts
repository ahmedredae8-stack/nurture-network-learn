/**
 * Google Play Billing (Android app only). On the website these calls are no-ops,
 * so the browser experience never breaks.
 * Product IDs must match the ones created in Play Console → Monetize → Products.
 */
import { Capacitor } from "@capacitor/core";

export const PLAY_PRODUCTS = {
  premiumMonthly: "kodo_premium_monthly",
  premiumYearly: "kodo_premium_yearly",
} as const;

export const billingAvailable = () => Capacitor.getPlatform() === "android";

async function plugin() {
  const mod = await import("@capgo/native-purchases");
  return mod;
}

/** Load prices/titles from Google Play for the given subscription IDs. */
export async function getPlayProducts(ids: string[] = Object.values(PLAY_PRODUCTS)) {
  if (!billingAvailable()) return [];
  const { NativePurchases, PURCHASE_TYPE } = await plugin();
  const { products } = await NativePurchases.getProducts({ productIdentifiers: ids, productType: PURCHASE_TYPE.SUBS });
  return products;
}

/** Start the Google Play purchase sheet for a subscription. */
export async function buyPlayProduct(productId: string, planId?: string) {
  if (!billingAvailable()) throw new Error("الشراء متاح من تطبيق أندرويد فقط");
  const { NativePurchases, PURCHASE_TYPE } = await plugin();
  return NativePurchases.purchaseProduct({ productIdentifier: productId, planIdentifier: planId, productType: PURCHASE_TYPE.SUBS, quantity: 1 });
}

/** Restore previous purchases (required by Play policy). */
export async function restorePlayPurchases() {
  if (!billingAvailable()) return;
  const { NativePurchases } = await plugin();
  await NativePurchases.restorePurchases();
}
