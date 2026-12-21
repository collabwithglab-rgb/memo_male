'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { isStandalonePwa, isTauriRuntime } from '@/utils/runtimeEnv';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export type PwaPlatform = 'ios' | 'android' | 'desktop';

function detectPlatform(): PwaPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIos) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

/**
 * Hook per rilevare se l'app è già installata (PWA standalone o Desktop Tauri),
 * catturare l'evento nativo `beforeinstallprompt` (Chrome/Edge/Android)
 * e gestire l'installazione 1-click senza bloccare reinstallazioni future.
 */
export function usePwaInstallState() {
  const [isInstalled, setIsInstalled] = useState<boolean>(true);
  const [canPromptInstall, setCanPromptInstall] = useState<boolean>(false);
  const [platform, setPlatform] = useState<PwaPlatform>('desktop');
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());

    // Se gira già nell'app Desktop Tauri o come PWA standalone, nascondi il prompt PWA
    if (isTauriRuntime() || isStandalonePwa()) {
      setIsInstalled(true);
      return;
    }

    setIsInstalled(false);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanPromptInstall(true);
      setIsInstalled(false);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanPromptInstall(false);
      setIsInstalled(true);
    };

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        deferredPromptRef.current = null;
        setCanPromptInstall(false);
        setIsInstalled(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery.addEventListener?.('change', handleMediaChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  const triggerNativeInstall = useCallback(async (): Promise<boolean> => {
    const promptEvent = deferredPromptRef.current;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      deferredPromptRef.current = null;
      setCanPromptInstall(false);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const markAsInstalled = useCallback(() => {
    setIsInstalled(true);
    setCanPromptInstall(false);
  }, []);

  return {
    isInstalled,
    isVisible: !isInstalled,
    canPromptInstall,
    platform,
    triggerNativeInstall,
    markAsInstalled,
  };
}
