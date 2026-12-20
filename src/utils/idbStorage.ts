import { get, set, del } from 'idb-keyval';
import type { StateStorage } from 'zustand/middleware';
import { toast } from 'sonner';

// Coda di serializzazione per prevenire race condition su scritture concorrenti in IndexedDB
let writeQueue: Promise<void> = Promise.resolve();
let lastQuotaToastAt = 0;

function enqueueOperation<T>(op: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(op, op);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name;
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED';
}

function notifyQuotaError() {
  const now = Date.now();
  if (now - lastQuotaToastAt > 10_000) {
    lastQuotaToastAt = now;
    try {
      toast.error('Spazio di archiviazione esaurito', {
        description: 'Esporta un backup e libera spazio eliminando appunti o immagini pesanti.',
      });
    } catch {}
  }
}

// Adapter personalizzato per far usare IndexedDB a Zustand con serializzazione e anti split-brain
export const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === 'undefined') return null;
    return enqueueOperation(async () => {
      let idbVal: unknown = undefined;
      try {
        idbVal = await get(name);
      } catch (e) {
        console.warn('Errore lettura da IndexedDB (tentativo fallback localStorage):', e);
      }

      let fallbackVal: string | null = null;
      try {
        fallbackVal = localStorage.getItem(name);
      } catch {}

      // Se esiste un fallback di emergenza più recente perché IDB era fallito, promuovilo in IDB
      if (fallbackVal !== null) {
        try {
          await set(name, fallbackVal);
          localStorage.removeItem(name);
        } catch {}
        return fallbackVal;
      }

      return typeof idbVal === 'string' ? idbVal : null;
    });
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (typeof window === 'undefined') return;
    return enqueueOperation(async () => {
      try {
        await set(name, value);
        // Pulisci eventuali copie stale nel fallback localStorage per evitare split-brain
        try {
          localStorage.removeItem(name);
        } catch {}
      } catch (e) {
        console.error('Errore scrittura in IndexedDB (tentativo fallback localStorage):', e);
        if (isQuotaError(e)) {
          notifyQuotaError();
        }
        try {
          localStorage.setItem(name, value);
        } catch (localErr) {
          console.error('Fallito anche il fallback localStorage per:', name, localErr);
          if (isQuotaError(localErr)) {
            notifyQuotaError();
          }
        }
      }
    });
  },

  removeItem: async (name: string): Promise<void> => {
    if (typeof window === 'undefined') return;
    return enqueueOperation(async () => {
      try {
        await del(name);
      } catch (e) {
        console.error('Errore cancellazione da IndexedDB:', e);
      }
      try {
        localStorage.removeItem(name);
      } catch {}
    });
  },
};
