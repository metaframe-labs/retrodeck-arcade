import { NativeModule, requireNativeModule } from 'expo';

export type PurchaseResult = 'purchased' | 'pending' | 'cancelled' | 'none' | 'unavailable' | 'error';

type Events = {
  onProChanged: (e: { t: number }) => void;
};

declare class RetroBillingNative extends NativeModule<Events> {
  isPro(): boolean;
  isDebuggable(): boolean;
  setProDebug(enabled: boolean): boolean;
  getProPrice(): Promise<string | null>;
  refreshPurchases(): Promise<PurchaseResult>;
  purchasePro(): Promise<PurchaseResult>;
}

const Fallback: RetroBillingNative = {
  isPro: () => false,
  isDebuggable: () => __DEV__,
  setProDebug: () => false,
  getProPrice: async () => null,
  refreshPurchases: async () => 'unavailable',
  purchasePro: async () => 'unavailable',
  addListener: () => ({ remove: () => {} }),
} as unknown as RetroBillingNative;

let mod: RetroBillingNative;
try {
  mod = requireNativeModule<RetroBillingNative>('RetroBilling');
} catch {
  mod = Fallback;
}

export default mod;
