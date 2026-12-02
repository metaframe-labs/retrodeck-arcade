import * as Updates from 'expo-updates';

export interface OtaCheckResult {
  status: 'updated' | 'up_to_date' | 'unavailable' | 'error';
  message: string;
}

/**
 * Checks for an Expo OTA update, downloads it if available, and reloads the app.
 * Gracefully handles development mode and Expo Go where expo-updates is disabled.
 */
export async function checkAndApplyOtaUpdate(lang: 'en' | 'tr'): Promise<OtaCheckResult> {
  const isTr = lang === 'tr';

  if (__DEV__) {
    return {
      status: 'unavailable',
      message: isTr
        ? 'OTA YALNIZCA RELEASE SURUMDE'
        : 'OTA ONLY IN RELEASE BUILD',
    };
  }

  if (!Updates.isEnabled) {
    return {
      status: 'unavailable',
      message: isTr ? 'OTA DEVRE DISI' : 'OTA DISABLED IN BUILD',
    };
  }

  try {
    const check = await Updates.checkForUpdateAsync();
    if (!check.isAvailable) {
      return {
        status: 'up_to_date',
        message: isTr ? 'SISTEM GUNCEL' : 'SYSTEM UP TO DATE',
      };
    }

    const fetchResult = await Updates.fetchUpdateAsync();
    if (fetchResult.isNew) {
      await Updates.reloadAsync();
      return {
        status: 'updated',
        message: isTr ? 'GUNCELLENDI, YENIDEN BASLATILIYOR' : 'UPDATED, RELOADING...',
      };
    }

    return {
      status: 'up_to_date',
      message: isTr ? 'SISTEM GUNCEL' : 'SYSTEM UP TO DATE',
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return {
      status: 'error',
      message: isTr ? `OTA HATA: ${detail.slice(0, 24)}` : `OTA ERR: ${detail.slice(0, 24)}`,
    };
  }
}
