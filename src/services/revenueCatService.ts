import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RetroBilling from '../../modules/retro-billing';

const DEBUG_REVOKED_STORAGE_KEY = 'retrodeck_pro_debug_revoked';
const UNLOCK_ALL_PRO_FOR_BUILD = false;

export interface SubscriptionStatus {
  isPro: boolean;
  activeSubscriptions: string[];
  expirationDate: string | null;
  customerInfo: null;
}

export type ProPackageType = 'weekly' | 'monthly' | 'yearly' | 'lifetime';

export interface ProPackageInfo {
  type: ProPackageType;
  title: string;
  priceString: string;
  badge?: string;
  description?: string;
}

class BillingService {
  private isConfigured = false;
  private debugRevoked = false;
  private listeners: ((status: SubscriptionStatus) => void)[] = [];
  private nativeSub: { remove: () => void } | null = null;
  private currentStatus: SubscriptionStatus = {
    isPro: UNLOCK_ALL_PRO_FOR_BUILD,
    activeSubscriptions: UNLOCK_ALL_PRO_FOR_BUILD ? ['retrodeck_pro_build_unlock'] : [],
    expirationDate: null,
    customerInfo: null,
  };

  private cachedPackages: ProPackageInfo[] = [
    {
      type: 'lifetime',
      title: 'LIFETIME PRO',
      priceString: '...',
      badge: 'ONE-TIME',
      description: 'One-time payment for forever Pro access',
    },
  ];

  private syncStatus(owned: boolean): void {
    const rawPro = owned || UNLOCK_ALL_PRO_FOR_BUILD;
    const isPro = this.debugRevoked ? false : rawPro;
    this.currentStatus = {
      isPro,
      activeSubscriptions: isPro ? ['lifetime'] : [],
      expirationDate: null,
      customerInfo: null,
    };
    this.listeners.forEach((listener) => listener(this.currentStatus));
  }

  /**
   * Initializes native Google Play Billing (v8.3.0) and refreshes ownership + price.
   */
  public async initialize(): Promise<void> {
    if (this.isConfigured) return;
    this.isConfigured = true;

    try {
      const revoked = await AsyncStorage.getItem(DEBUG_REVOKED_STORAGE_KEY);
      if (revoked === '1') {
        this.debugRevoked = true;
      }
    } catch {
      // Ignore storage read error
    }

    if (Platform.OS !== 'android') {
      this.syncStatus(false);
      return;
    }

    try {
      this.syncStatus(RetroBilling.isPro());

      this.nativeSub = RetroBilling.addListener('onProChanged', () => {
        this.syncStatus(RetroBilling.isPro());
      });

      await RetroBilling.refreshPurchases();
      this.syncStatus(RetroBilling.isPro());
    } catch (error) {
      console.warn('[RetroBilling] Initialization error:', error);
    }
  }

  public async checkProEntitlement(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        await RetroBilling.refreshPurchases();
        this.syncStatus(RetroBilling.isPro());
      } catch (error) {
        console.warn('[RetroBilling] Error checking entitlement:', error);
      }
    }
    return this.currentStatus.isPro;
  }

  public getStatus(): SubscriptionStatus {
    return this.currentStatus;
  }

  /**
   * DEBUG / DEV: Reset / Revoke Pro state locally for testing.
   */
  public async resetProDebug(): Promise<SubscriptionStatus> {
    this.debugRevoked = true;
    AsyncStorage.setItem(DEBUG_REVOKED_STORAGE_KEY, '1').catch(() => {});
    if (Platform.OS === 'android') {
      try {
        RetroBilling.setProDebug(false);
      } catch {
        // Ignore on non-debuggable builds
      }
    }
    this.syncStatus(false);
    return this.currentStatus;
  }

  public subscribe(listener: (status: SubscriptionStatus) => void): () => void {
    this.listeners.push(listener);
    listener(this.currentStatus);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /**
   * Fetches the live localized price for the one-time "lifetime" product from Google Play.
   */
  public async getPackages(): Promise<ProPackageInfo[]> {
    if (Platform.OS === 'android') {
      try {
        const price = await RetroBilling.getProPrice();
        if (price) {
          this.cachedPackages = [
            {
              type: 'lifetime',
              title: 'LIFETIME PRO',
              priceString: price,
              badge: 'ONE-TIME',
              description: 'One-time payment for forever Pro access',
            },
          ];
        }
      } catch (e) {
        console.warn('[RetroBilling] Could not fetch live price:', e);
      }
    }
    return this.cachedPackages;
  }

  public getCachedPackages(): ProPackageInfo[] {
    return this.cachedPackages;
  }

  /**
   * Launches Google Play Billing one-time purchase flow for "lifetime".
   */
  public async purchasePackageByType(
    _type: ProPackageType = 'lifetime'
  ): Promise<{ success: boolean; isPro: boolean; userCancelled?: boolean }> {
    this.debugRevoked = false;
    AsyncStorage.removeItem(DEBUG_REVOKED_STORAGE_KEY).catch(() => {});

    if (UNLOCK_ALL_PRO_FOR_BUILD) {
      this.syncStatus(true);
      return { success: true, isPro: true };
    }

    if (Platform.OS !== 'android') {
      return { success: false, isPro: false };
    }

    const result = await RetroBilling.purchasePro();
    if (result === 'purchased') {
      this.syncStatus(true);
      return { success: true, isPro: true };
    }
    if (result === 'cancelled') {
      return { success: false, isPro: this.currentStatus.isPro, userCancelled: true };
    }
    return { success: false, isPro: this.currentStatus.isPro };
  }

  /**
   * Re-checks Google Play ownership and restores Pro if already owned.
   */
  public async restorePurchases(): Promise<SubscriptionStatus> {
    this.debugRevoked = false;
    AsyncStorage.removeItem(DEBUG_REVOKED_STORAGE_KEY).catch(() => {});

    if (UNLOCK_ALL_PRO_FOR_BUILD) {
      this.syncStatus(true);
      return this.currentStatus;
    }

    if (Platform.OS === 'android') {
      const result = await RetroBilling.refreshPurchases();
      this.syncStatus(result === 'purchased' || RetroBilling.isPro());
    }
    return this.currentStatus;
  }

  public async presentPaywall(): Promise<boolean> {
    const res = await this.purchasePackageByType('lifetime');
    return res.isPro;
  }

  public async presentPaywallIfNeeded(): Promise<boolean> {
    if (this.currentStatus.isPro) return true;
    return this.presentPaywall();
  }

  public async presentCustomerCenter(): Promise<void> {
    await this.restorePurchases();
  }
}

export const revenueCatService = new BillingService();
