'use client';

import React, { useEffect, useState, useSyncExternalStore, useCallback } from 'react';
import { Minus, X } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '@/config/appConfig';
import { isTauriRuntime, isMacDesktop } from '@/utils/runtimeEnv';

const emptySubscribe = () => () => {};

function MaximizeIcon({ isMaximized }: { isMaximized: boolean }) {
  if (isMaximized) {
    return (
      <svg
        width="10"
        height="10"
        viewBox="0 0 10 10"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        aria-hidden="true"
      >
        <path d="M2.5 2.5V1h6.5v6.5H7.5" />
        <rect x="1" y="2.5" width="6.5" height="6.5" />
      </svg>
    );
  }
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="8" height="8" />
    </svg>
  );
}

/**
 * Barra superiore sottile (34px) dedicata all'app desktop Tauri v2.
 * - Windows/Linux: finestra frameless con pulsanti Minimizza / Massimizza / Chiudi integrati.
 * - macOS: lascia spazio ai semafori nativi in overlay mantenendo il drag region sul resto della barra.
 * - Browser / PWA / Fullscreen nativo: non viene renderizzata.
 */
export function DesktopTitleBar() {
  const isTauri = useSyncExternalStore(
    emptySubscribe,
    () => isTauriRuntime(),
    () => false
  );
  const isMac = useSyncExternalStore(
    emptySubscribe,
    () => isMacDesktop(),
    () => false
  );

  const [isMaximized, setIsMaximized] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isTauri) return;

    let disposed = false;
    let unlistenResize: (() => void) | null = null;

    const syncWindowState = async () => {
      try {
        const { getCurrentWindow } = await import('@tauri-apps/api/window');
        const win = getCurrentWindow();

        const updateFlags = async () => {
          const [max, fs] = await Promise.all([
            win.isMaximized().catch(() => false),
            win.isFullscreen().catch(() => false),
          ]);
          if (!disposed) {
            setIsMaximized(max);
            setIsFullscreen(fs);
          }
        };

        await updateFlags();

        const unlisten = await win.onResized(() => {
          void updateFlags();
        });

        if (disposed) {
          unlisten();
        } else {
          unlistenResize = unlisten;
        }
      } catch {
        // Ignora errori window API in chiusura o in ambiente non desktop
      }
    };

    void syncWindowState();

    return () => {
      disposed = true;
      if (unlistenResize) {
        unlistenResize();
        unlistenResize = null;
      }
    };
  }, [isTauri]);

  const handleMinimize = useCallback(async () => {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().minimize();
    } catch {
      // Ignora errori window API
    }
  }, []);

  const handleToggleMaximize = useCallback(async () => {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      await win.toggleMaximize();
      const max = await win.isMaximized();
      setIsMaximized(max);
    } catch {
      // Ignora errori window API
    }
  }, []);

  const handleClose = useCallback(async () => {
    try {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().close();
    } catch {
      // Ignora errori window API
    }
  }, []);

  if (!isTauri || isFullscreen) return null;

  return (
    <header
      aria-label="Barra finestra desktop"
      className="h-[34px] shrink-0 w-full flex items-center bg-background/95 backdrop-blur-md border-b border-gray-200/70 dark:border-neutral-800/80 select-none z-[100] print:hidden"
    >
      {/* Area trascinabile (doppio click = massimizza/ripristina nativo in Tauri v2) */}
      <div
        data-tauri-drag-region
        className={`flex-1 h-full flex items-center gap-2 min-w-0 ${
          isMac ? 'pl-[76px] pr-3' : 'pl-3 pr-2'
        }`}
      >
        <div className="pointer-events-none select-none flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className="w-4 h-4 rounded-[5px] bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 inline-flex items-center justify-center text-[10px] font-black leading-none shrink-0"
          >
            M
          </span>
          <span className="text-xs font-semibold text-gray-800 dark:text-neutral-200 truncate">
            {APP_NAME}
          </span>
          <span className="text-[10px] font-mono text-gray-400 dark:text-neutral-500 shrink-0">
            v{APP_VERSION}
          </span>
        </div>
      </div>

      {/* Controlli finestra nativi custom (solo Windows / Linux; fuori dal drag region) */}
      {!isMac && (
        <div className="flex items-center h-full shrink-0">
          <button
            type="button"
            onClick={() => void handleMinimize()}
            aria-label="Riduci a icona"
            title="Riduci a icona"
            className="w-11 h-full inline-flex items-center justify-center text-gray-600 dark:text-neutral-300 hover:bg-gray-200/80 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button
            type="button"
            onClick={() => void handleToggleMaximize()}
            aria-label={isMaximized ? 'Ripristina finestra' : 'Ingrandisci finestra'}
            title={isMaximized ? 'Ripristina finestra' : 'Ingrandisci finestra'}
            className="w-11 h-full inline-flex items-center justify-center text-gray-600 dark:text-neutral-300 hover:bg-gray-200/80 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <MaximizeIcon isMaximized={isMaximized} />
          </button>
          <button
            type="button"
            onClick={() => void handleClose()}
            aria-label="Chiudi"
            title="Chiudi"
            className="w-11 h-full inline-flex items-center justify-center text-gray-600 dark:text-neutral-300 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}
    </header>
  );
}
