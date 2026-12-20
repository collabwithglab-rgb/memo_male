/**
 * Utility per la protezione e gestione avanzata dello storage del browser.
 * Utilizza la Persistent Storage API (navigator.storage.persist) e navigator.storage.estimate.
 */

export interface StorageEstimateInfo {
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  usageFormatted: string;
  quotaFormatted: string;
  supported: boolean;
}

/**
 * Formatta i byte in formato leggibile (B, KB, MB, GB, TB).
 */
export function formatBytes(bytes: number): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(sizes.length - 1, Math.max(0, Math.floor(Math.log(bytes) / Math.log(k))));
  const val = bytes / Math.pow(k, i);
  const decimals = i === 0 ? (val < 1 && val > 0 ? 1 : 0) : 1;
  return `${val.toFixed(decimals)} ${sizes[i]}`;
}

/**
 * Richiede al browser di rendere persistente lo storage locale (IndexedDB).
 * Previene la cancellazione automatica da parte di Safari/iOS e Chromium in condizioni di basso spazio disco.
 */
export async function requestPersistentStorage(): Promise<{ persisted: boolean; supported: boolean }> {
  if (
    typeof window === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function' ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return { persisted: false, supported: false };
  }
  try {
    const isAlreadyPersisted = await navigator.storage.persisted();
    if (isAlreadyPersisted) {
      return { persisted: true, supported: true };
    }
    const isPersisted = await navigator.storage.persist();
    return { persisted: isPersisted, supported: true };
  } catch (err) {
    console.warn('Errore richiesta persistent storage:', err);
    return { persisted: false, supported: true };
  }
}

/**
 * Controlla se lo storage è attualmente marcato come persistente.
 */
export async function checkPersistentStorage(): Promise<{ persisted: boolean; supported: boolean }> {
  if (
    typeof window === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return { persisted: false, supported: false };
  }
  try {
    const persisted = await navigator.storage.persisted();
    return { persisted, supported: true };
  } catch {
    return { persisted: false, supported: true };
  }
}

/**
 * Restituisce una stima dello spazio utilizzato e della quota disco disponibile.
 */
export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  if (typeof window === 'undefined' || !navigator.storage || !navigator.storage.estimate) {
    return {
      usageBytes: 0,
      quotaBytes: 0,
      percentUsed: 0,
      usageFormatted: 'N/D',
      quotaFormatted: 'N/D',
      supported: false,
    };
  }
  try {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage || 0;
    const quota = estimate.quota || 0;
    const percentUsed = quota > 0 ? (usage / quota) * 100 : 0;
    return {
      usageBytes: usage,
      quotaBytes: quota,
      percentUsed: Math.min(100, Math.round(percentUsed * 10) / 10),
      usageFormatted: formatBytes(usage),
      quotaFormatted: formatBytes(quota),
      supported: true,
    };
  } catch {
    return {
      usageBytes: 0,
      quotaBytes: 0,
      percentUsed: 0,
      usageFormatted: 'N/D',
      quotaFormatted: 'N/D',
      supported: false,
    };
  }
}
