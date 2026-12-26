export type AppRuntimeKind = 'desktop-tauri' | 'pwa-standalone' | 'web';

/**
 * Restituisce true quando l'app gira dentro il contenitore desktop nativo Tauri v2.
 */
export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window || '__TAURI__' in window;
}

/**
 * Restituisce true quando l'app gira su macOS (usato per lasciare spazio ai semafori nativi).
 */
export function isMacDesktop(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const platform = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  return /mac/i.test(platform);
}

/**
 * Restituisce true quando l'app è eseguita come PWA installata (standalone su iOS, Android o Desktop).
 */
export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  if (isTauriRuntime()) return false;
  try {
    const mediaStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches;
    const iosStandalone =
      'standalone' in window.navigator &&
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const androidTwa = typeof document !== 'undefined' && document.referrer.startsWith('android-app://');
    return mediaStandalone || iosStandalone || androidTwa;
  } catch {
    return false;
  }
}

export function getAppRuntimeKind(): AppRuntimeKind {
  if (isTauriRuntime()) return 'desktop-tauri';
  if (isStandalonePwa()) return 'pwa-standalone';
  return 'web';
}

export function getAppRuntimeLabel(kind: AppRuntimeKind = getAppRuntimeKind()): string {
  switch (kind) {
    case 'desktop-tauri':
      return 'App Desktop';
    case 'pwa-standalone':
      return 'App installata (PWA)';
    default:
      return 'Browser Web';
  }
}
