'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { isTauriRuntime } from '@/utils/runtimeEnv';
import {
  DESKTOP_ZOOM_STORAGE_KEY,
  DEFAULT_DESKTOP_ZOOM,
  clampDesktopZoom,
  getNextZoomLevel,
  classifyDesktopShortcut,
  type DesktopZoomAction,
} from '@/utils/desktopControls';

/**
 * Abilita nell'app desktop Tauri v2:
 * - Zoom con Ctrl/⌘ +, Ctrl/⌘ -, Ctrl/⌘ 0 e Ctrl + rotellina (salvato in localStorage)
 * - Schermo intero nativo con F11
 *
 * Non intercetta nulla quando l'app gira nel browser/PWA (dove il browser
 * gestisce già zoom e F11 nativamente) e non interferisce mai con AltGr.
 */
export function useDesktopControls() {
  const zoomRef = useRef<number>(DEFAULT_DESKTOP_ZOOM);

  useEffect(() => {
    if (typeof window === 'undefined' || !isTauriRuntime()) return;

    let isMounted = true;

    const applyZoom = async (next: number, showFeedback: boolean) => {
      const clamped = clampDesktopZoom(next);
      zoomRef.current = clamped;

      try {
        localStorage.setItem(DESKTOP_ZOOM_STORAGE_KEY, String(clamped));
      } catch {
        // Ignora errori storage in modalità ristretta
      }

      try {
        const { getCurrentWebview } = await import('@tauri-apps/api/webview');
        await getCurrentWebview().setZoom(clamped);
        if (showFeedback && isMounted) {
          toast(`Zoom ${Math.round(clamped * 100)}%`, {
            id: 'desktop-zoom',
            duration: 1400,
          });
        }
      } catch {
        // Ignora eventuali errori webview in chiusura finestra
      }
    };

    const handleZoomAction = (action: DesktopZoomAction) => {
      const next = getNextZoomLevel(zoomRef.current, action);
      void applyZoom(next, true);
    };

    const toggleFullscreen = async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const win = getCurrentWindow();
        const isFs = await win.isFullscreen();
        await win.setFullscreen(!isFs);
      } catch {
        // Ignora eventuali errori window API
      }
    };

    // Ripristina lo zoom salvato all'avvio
    try {
      const rawSaved = localStorage.getItem(DESKTOP_ZOOM_STORAGE_KEY);
      if (rawSaved !== null) {
        const parsed = clampDesktopZoom(Number(rawSaved));
        zoomRef.current = parsed;
        if (parsed !== DEFAULT_DESKTOP_ZOOM) {
          void applyZoom(parsed, false);
        }
      }
    } catch {
      // Usa lo zoom predefinito 100%
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const action = classifyDesktopShortcut(e);
      if (!action) return;

      e.preventDefault();
      if (action === 'toggle-fullscreen') {
        void toggleFullscreen();
      } else {
        handleZoomAction(action);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey || e.altKey || e.getModifierState?.('AltGraph')) return;
      if (e.deltaY === 0) return;
      e.preventDefault();
      handleZoomAction(e.deltaY < 0 ? 'in' : 'out');
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('wheel', handleWheel);
    };
  }, []);
}
