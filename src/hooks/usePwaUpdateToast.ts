'use client';

import { useEffect, useSyncExternalStore } from 'react';
import {
  VISIBLE_CHECK_COOLDOWN_MS,
  ONLINE_CHECK_COOLDOWN_MS,
  PERIODIC_CHECK_INTERVAL_MS,
  subscribeAppUpdate,
  getAppUpdateSnapshot,
  getServerAppUpdateSnapshot,
  shouldRunAutomaticUpdateCheck,
  registerSwRegistration,
  notifyPwaUpdateReady,
  isUserRequestedReload,
  checkForAppUpdates,
  applyAvailableUpdate,
  type AppUpdateSnapshot,
} from '@/utils/appUpdater';
import { isTauriRuntime } from '@/utils/runtimeEnv';

export { checkForAppUpdates, applyAvailableUpdate };

export function useAppUpdateState(): AppUpdateSnapshot {
  return useSyncExternalStore(
    subscribeAppUpdate,
    getAppUpdateSnapshot,
    getServerAppUpdateSnapshot
  );
}

/**
 * Monitora automaticamente gli aggiornamenti dell'app:
 * - Su PWA / Web: rileva nuovi Service Worker all'avvio, al ritorno in primo piano,
 *   al ripristino della connessione e periodicamente ogni 30 minuti.
 * - Su App Desktop Tauri: controlla automaticamente GitHub Releases via plugin updater.
 * Mostra sempre un avviso discreto senza mai ricaricare/riavviare mentre l'utente studia.
 */
export function usePwaUpdateToast() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let isMounted = true;
    let activeRegistration: ServiceWorkerRegistration | null = null;
    const workerListeners: Array<{ worker: ServiceWorker; listener: () => void }> = [];

    const triggerAutoCheck = (cooldownMs: number) => {
      if (!isMounted) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

      const current = getAppUpdateSnapshot();
      if (current.status === 'available' || current.status === 'downloading') return;
      if (!shouldRunAutomaticUpdateCheck(current.lastCheckedAt, Date.now(), cooldownMs)) return;

      void checkForAppUpdates({ manual: false });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        triggerAutoCheck(VISIBLE_CHECK_COOLDOWN_MS);
      }
    };

    const handleWindowFocus = () => {
      triggerAutoCheck(VISIBLE_CHECK_COOLDOWN_MS);
    };

    const handleOnline = () => {
      triggerAutoCheck(ONLINE_CHECK_COOLDOWN_MS);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('online', handleOnline);

    const periodicTimer = setInterval(() => {
      triggerAutoCheck(PERIODIC_CHECK_INTERVAL_MS - 10_000);
    }, PERIODIC_CHECK_INTERVAL_MS);

    // Modalità App Desktop Tauri: controlla subito dopo un breve avvio
    if (isTauriRuntime()) {
      const startupTimer = setTimeout(() => {
        triggerAutoCheck(0);
      }, 4000);

      return () => {
        isMounted = false;
        clearTimeout(startupTimer);
        clearInterval(periodicTimer);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', handleWindowFocus);
        window.removeEventListener('online', handleOnline);
      };
    }

    // Modalità PWA / Web: aggancia i listener del Service Worker
    if (!('serviceWorker' in navigator)) {
      return () => {
        isMounted = false;
        clearInterval(periodicTimer);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', handleWindowFocus);
        window.removeEventListener('online', handleOnline);
      };
    }

    const handleControllerChange = () => {
      if (isUserRequestedReload()) {
        window.location.reload();
      }
    };

    const handleUpdateFound = () => {
      if (!activeRegistration) return;
      const newWorker = activeRegistration.installing;
      if (!newWorker) return;

      const onStateChange = () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          notifyPwaUpdateReady(newWorker);
        }
      };

      newWorker.addEventListener('statechange', onStateChange);
      workerListeners.push({ worker: newWorker, listener: onStateChange });
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (!isMounted || !reg) return;
        activeRegistration = reg;
        registerSwRegistration(reg);

        if (reg.waiting && navigator.serviceWorker.controller) {
          notifyPwaUpdateReady(reg.waiting);
        }

        reg.addEventListener('updatefound', handleUpdateFound);

        // Esegue un controllo silenzioso iniziale se online (utile sulle PWA tenute aperte a lungo)
        if (navigator.onLine) {
          void reg.update().catch(() => {});
        }
      })
      .catch(() => {
        // Ignora errori in ambienti dove il Service Worker non è disponibile
      });

    return () => {
      isMounted = false;
      clearInterval(periodicTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('online', handleOnline);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      if (activeRegistration) {
        activeRegistration.removeEventListener('updatefound', handleUpdateFound);
      }
      for (const { worker, listener } of workerListeners) {
        worker.removeEventListener('statechange', listener);
      }
    };
  }, []);
}
