'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const STORAGE_KEY_INSTALLED = 'memo_pwa_installed';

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
 * Hook per rilevare se l'app è già installata/in modalità standalone,
 * catturare l'evento nativo `beforeinstallprompt` (Chrome/Edge/Android)
 * ed esporre un pulsante installazione stabile senza sparizioni improvvise.
 */
export function usePwaInstallState() {
  const [isInstalled, setIsInstalled] = useState<boolean>(true);
  const [canPromptInstall, setCanPromptInstall] = useState<boolean>(false);
  const [platform, setPlatform] = useState<PwaPlatform>('desktop');
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setPlatform(detectPlatform());

    const checkInstalled = () => {
      try {
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
        const isIosStandalone =
          'standalone' in window.navigator &&
          (window.navigator as unknown as { standalone: boolean }).standalone === true;
        const isAndroidApp = document.referrer.startsWith('android-app://');
        const savedInstalled = localStorage.getItem(STORAGE_KEY_INSTALLED) === 'true';
        return isStandalone || isIosStandalone || isAndroidApp || savedInstalled;
      } catch {
        return false;
      }
    };

    const installed = checkInstalled();
    setIsInstalled(installed);
    if (installed) return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanPromptInstall(true);
    };

    const handleAppInstalled = () => {
      deferredPromptRef.current = null;
      setCanPromptInstall(false);
      setIsInstalled(true);
      try {
        localStorage.setItem(STORAGE_KEY_INSTALLED, 'true');
      } catch {
        // Ignora errori in modalità privata
      }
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
        try {
          localStorage.setItem(STORAGE_KEY_INSTALLED, 'true');
        } catch {
          // Ignora errori storage
        }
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
    try {
      localStorage.setItem(STORAGE_KEY_INSTALLED, 'true');
    } catch {
      // Ignora errori storage
    }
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
