export const DESKTOP_ZOOM_STORAGE_KEY = 'memo_desktop_zoom';
export const MIN_DESKTOP_ZOOM = 0.6;
export const MAX_DESKTOP_ZOOM = 2.0;
export const DESKTOP_ZOOM_STEP = 0.1;
export const DEFAULT_DESKTOP_ZOOM = 1.0;

export type DesktopZoomAction = 'in' | 'out' | 'reset';
export type DesktopShortcutAction = DesktopZoomAction | 'toggle-fullscreen';

export interface DesktopShortcutEventLike {
  key: string;
  code?: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  getModifierState?: (keyArg: string) => boolean;
}

/**
 * Limita il livello di zoom nell'intervallo sicuro [0.6, 2.0] arrotondato a 1 decimale.
 */
export function clampDesktopZoom(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_DESKTOP_ZOOM;
  const clamped = Math.min(MAX_DESKTOP_ZOOM, Math.max(MIN_DESKTOP_ZOOM, value));
  return Math.round(clamped * 10) / 10;
}

/**
 * Calcola il prossimo livello di zoom dato il valore corrente e l'azione richiesta.
 */
export function getNextZoomLevel(current: number, action: DesktopZoomAction): number {
  const safeCurrent = clampDesktopZoom(current);
  if (action === 'reset') return DEFAULT_DESKTOP_ZOOM;
  const delta = action === 'in' ? DESKTOP_ZOOM_STEP : -DESKTOP_ZOOM_STEP;
  return clampDesktopZoom(safeCurrent + delta);
}

/**
 * Riconosce le scorciatoie desktop dell'app Tauri (Zoom e F11 Fullscreen)
 * evitando di interferire con AltGr (ctrlKey + altKey) usato sulla tastiera
 * italiana per digitare `[` e `]`.
 */
export function classifyDesktopShortcut(e: DesktopShortcutEventLike): DesktopShortcutAction | null {
  const hasAltGr = e.getModifierState?.('AltGraph') === true;

  if (e.key === 'F11' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !hasAltGr) {
    return 'toggle-fullscreen';
  }

  // Richiede Ctrl (Windows/Linux) o Cmd (macOS), MAI Alt/AltGr
  if (!(e.ctrlKey || e.metaKey) || e.altKey || hasAltGr) {
    return null;
  }

  if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
    return 'in';
  }

  if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
    return 'out';
  }

  if ((e.key === '0' || e.code === 'Numpad0') && !e.shiftKey) {
    return 'reset';
  }

  return null;
}
