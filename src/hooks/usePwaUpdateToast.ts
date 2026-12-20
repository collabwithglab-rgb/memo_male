'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

/**
 * Rileva in modo sicuro eventuali aggiornamenti del Service Worker PWA
 * e mostra un toast Sonner discreto ("Nuova versione disponibile — Aggiorna")
 * senza mai forzare un ricaricamento improvviso mentre l'utente scrive.
 */
export function usePwaUpdateToast() {
  const userRequestedReloadRef = useRef(false);
  const toastShownRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let isMounted = true;
    let activeRegistration: ServiceWorkerRegistration | null = null;
    const workerListeners: Array<{ worker: ServiceWorker; listener: () => void }> = [];

    const notifyUpdateReady = (waitingWorker: ServiceWorker) => {
      if (!isMounted || toastShownRef.current) return;
      toastShownRef.current = true;

      toast('Nuova versione disponibile', {
        id: 'pwa-update-available',
        description: 'Aggiorna per caricare le ultime novità e miglioramenti.',
        duration: Infinity,
        action: {
          label: 'Aggiorna',
          onClick: () => {
            userRequestedReloadRef.current = true;
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
          },
        },
      });
    };

    const handleControllerChange = () => {
      if (userRequestedReloadRef.current) {
        window.location.reload();
      }
    };

    const handleUpdateFound = () => {
      if (!activeRegistration) return;
      const newWorker = activeRegistration.installing;
      if (!newWorker) return;

      const onStateChange = () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          notifyUpdateReady(newWorker);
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

        if (reg.waiting && navigator.serviceWorker.controller) {
          notifyUpdateReady(reg.waiting);
        }

        reg.addEventListener('updatefound', handleUpdateFound);
      })
      .catch(() => {
        // Ignora errori in ambienti dove il Service Worker non è disponibile
      });

    return () => {
      isMounted = false;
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
