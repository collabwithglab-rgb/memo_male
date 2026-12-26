import { toast } from 'sonner';
import { APP_NAME, APP_VERSION } from '@/config/appConfig';
import { isTauriRuntime } from '@/utils/runtimeEnv';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'up-to-date'
  | 'unsupported'
  | 'offline'
  | 'error';

export interface AppUpdateSnapshot {
  status: UpdateStatus;
  availableVersion: string | null;
  availableNotes: string | null;
  downloadProgress: number | null;
  lastCheckedAt: number | null;
  source: 'tauri' | 'pwa' | null;
  errorMessage: string | null;
}

export const VISIBLE_CHECK_COOLDOWN_MS = 5 * 60 * 1000; // 5 minuti al ritorno in primo piano
export const ONLINE_CHECK_COOLDOWN_MS = 60 * 1000; // 1 minuto al ritorno online
export const PERIODIC_CHECK_INTERVAL_MS = 30 * 60 * 1000; // 30 minuti in sessione attiva

interface TauriDownloadEvent {
  event: 'Started' | 'Progress' | 'Finished';
  data?: {
    contentLength?: number;
    chunkLength?: number;
  };
}

interface TauriPendingUpdate {
  version: string;
  body?: string | null;
  downloadAndInstall: (onEvent?: (event: TauriDownloadEvent) => void) => Promise<void>;
}

const INITIAL_SNAPSHOT: AppUpdateSnapshot = {
  status: 'idle',
  availableVersion: null,
  availableNotes: null,
  downloadProgress: null,
  lastCheckedAt: null,
  source: null,
  errorMessage: null,
};

let snapshot: AppUpdateSnapshot = { ...INITIAL_SNAPSHOT };
const listeners = new Set<() => void>();

let pendingSwWorker: ServiceWorker | null = null;
let pendingTauriUpdate: TauriPendingUpdate | null = null;
let activeRegistration: ServiceWorkerRegistration | null = null;
let userRequestedReload = false;
let toastShownKey: string | null = null;
let inFlightCheck: Promise<UpdateStatus> | null = null;
let inFlightManualRequested = false;

/**
 * Estrae una breve anteprima leggibile dalle note di rilascio dell'updater (es. markdown)
 * per mostrarla nella notifica di aggiornamento disponibile.
 */
export function formatUpdateNotesPreview(body?: string | null, maxLength = 120): string | null {
  if (!body) return null;
  const firstLine = body
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:#{1,6}\s+|[-*•]\s+|\d+\.\s+)/, '').trim())
    .find((line) => line.length > 0);
  if (!firstLine) return null;
  if (firstLine.length <= maxLength) return firstLine;
  return `${firstLine.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

function emit(patch: Partial<AppUpdateSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribeAppUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAppUpdateSnapshot(): AppUpdateSnapshot {
  return snapshot;
}

export function getServerAppUpdateSnapshot(): AppUpdateSnapshot {
  return INITIAL_SNAPSHOT;
}

/**
 * Funzione pura per determinare se ha senso eseguire un controllo automatico
 * rispettando il cooldown minimo.
 */
export function shouldRunAutomaticUpdateCheck(
  lastCheckedAt: number | null,
  now: number,
  cooldownMs: number
): boolean {
  if (!Number.isFinite(now) || !Number.isFinite(cooldownMs) || cooldownMs < 0) {
    return false;
  }
  if (lastCheckedAt === null || !Number.isFinite(lastCheckedAt)) {
    return true;
  }
  return now - lastCheckedAt >= cooldownMs;
}

export function isUserRequestedReload(): boolean {
  return userRequestedReload;
}

export function registerSwRegistration(reg: ServiceWorkerRegistration | null) {
  activeRegistration = reg;
}

export function notifyPwaUpdateReady(waitingWorker: ServiceWorker, forceToast = false) {
  pendingSwWorker = waitingWorker;
  emit({
    status: 'available',
    source: 'pwa',
    availableVersion: null,
    availableNotes: null,
    errorMessage: null,
  });

  const key = 'pwa-waiting';
  if (!forceToast && toastShownKey === key) return;
  toastShownKey = key;

  toast('Nuova versione disponibile', {
    id: 'pwa-update-available',
    description: 'Aggiorna per caricare le ultime novità e miglioramenti.',
    duration: Infinity,
    action: {
      label: 'Aggiorna',
      onClick: () => {
        void applyAvailableUpdate();
      },
    },
  });
}

function notifyTauriUpdateReady(update: TauriPendingUpdate, forceToast = false) {
  pendingTauriUpdate = update;
  const trimmedNotes = update.body?.trim() || null;
  emit({
    status: 'available',
    source: 'tauri',
    availableVersion: update.version,
    availableNotes: trimmedNotes,
    downloadProgress: null,
    errorMessage: null,
  });

  const key = `tauri-${update.version}`;
  if (!forceToast && toastShownKey === key) return;
  toastShownKey = key;

  const preview = formatUpdateNotesPreview(trimmedNotes);
  toast(`Nuova versione disponibile (v${update.version})`, {
    id: 'tauri-update-available',
    description: preview ?? `Installa l'aggiornamento dell'app desktop ${APP_NAME}.`,
    duration: Infinity,
    action: {
      label: 'Installa e riavvia',
      onClick: () => {
        void applyAvailableUpdate();
      },
    },
  });
}

/**
 * Applica l'aggiornamento pronto (PWA Service Worker o Tauri Desktop).
 */
export async function applyAvailableUpdate(): Promise<void> {
  if (pendingTauriUpdate && isTauriRuntime()) {
    const update = pendingTauriUpdate;
    let totalBytes = 0;
    let downloadedBytes = 0;

    emit({
      status: 'downloading',
      downloadProgress: 0,
      errorMessage: null,
    });

    const toastId = toast.loading(`Download aggiornamento v${update.version}...`, {
      id: 'app-update-progress',
    });

    try {
      await update.downloadAndInstall((event) => {
        if (event.event === 'Started') {
          totalBytes = event.data?.contentLength ?? 0;
          downloadedBytes = 0;
          emit({ downloadProgress: 0 });
        } else if (event.event === 'Progress') {
          downloadedBytes += event.data?.chunkLength ?? 0;
          if (totalBytes > 0) {
            const pct = Math.min(99, Math.round((downloadedBytes / totalBytes) * 100));
            emit({ downloadProgress: pct });
            toast.loading(`Download aggiornamento v${update.version} (${pct}%)...`, {
              id: toastId,
            });
          }
        } else if (event.event === 'Finished') {
          emit({ downloadProgress: 100 });
          toast.loading(`Installazione v${update.version} in corso...`, {
            id: toastId,
          });
        }
      });

      toast.success(`Aggiornamento v${update.version} installato!`, {
        id: toastId,
        description: 'Riavvio automatico in corso...',
      });

      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Errore durante il download o l\'installazione.';
      emit({
        status: 'error',
        downloadProgress: null,
        errorMessage: message,
      });
      toast.error('Impossibile completare l\'aggiornamento', {
        id: toastId,
        description: 'Riprova più tardi oppure scarica l\'installer da GitHub Releases.',
      });
    }
    return;
  }

  if (pendingSwWorker) {
    userRequestedReload = true;
    const worker = pendingSwWorker;

    // Fallback se il browser attiva il worker senza notificare subito controllerchange
    const onStateChange = () => {
      if (worker.state === 'activated' && userRequestedReload) {
        worker.removeEventListener('statechange', onStateChange);
        window.location.reload();
      }
    };
    worker.addEventListener('statechange', onStateChange);
    worker.postMessage({ type: 'SKIP_WAITING' });
  }
}

async function waitForInstallingWorker(worker: ServiceWorker, timeoutMs = 8000): Promise<boolean> {
  if (worker.state === 'installed') return true;
  if (worker.state === 'redundant') return false;

  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ready: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.removeEventListener('statechange', onStateChange);
      resolve(ready);
    };

    const onStateChange = () => {
      if (worker.state === 'installed') finish(true);
      else if (worker.state === 'redundant' || worker.state === 'activated') finish(false);
    };

    const timer = setTimeout(() => finish(false), timeoutMs);
    worker.addEventListener('statechange', onStateChange);
  });
}

async function runUpdateCheck(manual: boolean): Promise<UpdateStatus> {
  if (typeof window === 'undefined') return 'unsupported';
  const shouldNotifyUser = () => manual || inFlightManualRequested;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    emit({ status: 'offline', errorMessage: null });
    if (shouldNotifyUser()) {
      toast.info('Sei offline', {
        description: 'Connettiti a internet per verificare eventuali aggiornamenti.',
      });
    }
    return 'offline';
  }

  // Se c'è già un aggiornamento pronto, mostralo subito senza ri-controllare
  if (pendingTauriUpdate && isTauriRuntime()) {
    notifyTauriUpdateReady(pendingTauriUpdate, shouldNotifyUser());
    return 'available';
  }
  if (pendingSwWorker) {
    notifyPwaUpdateReady(pendingSwWorker, shouldNotifyUser());
    return 'available';
  }

  emit({ status: 'checking', errorMessage: null });

  // 1) App Desktop nativa Tauri v2
  if (isTauriRuntime()) {
    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      const update = await check();
      const now = Date.now();

      if (update) {
        emit({ lastCheckedAt: now });
        notifyTauriUpdateReady(update as unknown as TauriPendingUpdate, shouldNotifyUser());
        return 'available';
      }

      emit({
        status: 'up-to-date',
        availableVersion: null,
        availableNotes: null,
        lastCheckedAt: now,
        source: 'tauri',
        errorMessage: null,
      });

      if (shouldNotifyUser()) {
        toast.success(`${APP_NAME} è già aggiornata`, {
          description: `Stai usando l'ultima versione desktop disponibile (v${APP_VERSION}).`,
        });
      }
      return 'up-to-date';
    } catch (err) {
      const notify = shouldNotifyUser();
      const message = err instanceof Error ? err.message : 'Controllo aggiornamenti non riuscito';
      emit({
        status: notify ? 'error' : 'idle',
        lastCheckedAt: Date.now(),
        source: 'tauri',
        errorMessage: notify ? message : null,
      });
      if (notify) {
        toast.info('Nessun aggiornamento disponibile al momento', {
          description: `Versione attuale: v${APP_VERSION}. Riprova più tardi.`,
        });
      }
      return notify ? 'error' : 'idle';
    }
  }

  // 2) PWA / Web tramite Service Worker
  if (!('serviceWorker' in navigator)) {
    emit({
      status: 'unsupported',
      lastCheckedAt: Date.now(),
      source: 'pwa',
      errorMessage: null,
    });
    if (shouldNotifyUser()) {
      toast.info('Aggiornamenti gestiti dal browser', {
        description: `Versione in uso: v${APP_VERSION}. Ricarica la pagina per ottenere l'ultima build.`,
      });
    }
    return 'unsupported';
  }

  try {
    const reg = activeRegistration ?? (await navigator.serviceWorker.getRegistration()) ?? null;
    activeRegistration = reg;

    if (!reg) {
      emit({
        status: 'unsupported',
        lastCheckedAt: Date.now(),
        source: 'pwa',
        errorMessage: null,
      });
      if (shouldNotifyUser()) {
        toast.success(`${APP_NAME} v${APP_VERSION}`, {
          description: 'Gli aggiornamenti automatici offline sono attivi nella versione pubblicata/PWA.',
        });
      }
      return 'unsupported';
    }

    if (reg.waiting && navigator.serviceWorker.controller) {
      emit({ lastCheckedAt: Date.now() });
      notifyPwaUpdateReady(reg.waiting, shouldNotifyUser());
      return 'available';
    }

    await reg.update();

    if (reg.waiting && navigator.serviceWorker.controller) {
      emit({ lastCheckedAt: Date.now() });
      notifyPwaUpdateReady(reg.waiting, shouldNotifyUser());
      return 'available';
    }

    if (reg.installing && navigator.serviceWorker.controller) {
      const installed = await waitForInstallingWorker(reg.installing);
      if (installed) {
        const readyWorker = reg.waiting ?? reg.installing;
        if (readyWorker) {
          emit({ lastCheckedAt: Date.now() });
          notifyPwaUpdateReady(readyWorker, shouldNotifyUser());
          return 'available';
        }
      }
    }

    emit({
      status: 'up-to-date',
      availableVersion: null,
      availableNotes: null,
      lastCheckedAt: Date.now(),
      source: 'pwa',
      errorMessage: null,
    });

    if (shouldNotifyUser()) {
      toast.success(`${APP_NAME} è già aggiornata`, {
        description: `Stai usando l'ultima versione disponibile (v${APP_VERSION}).`,
      });
    }
    return 'up-to-date';
  } catch (err) {
    const notify = shouldNotifyUser();
    const message = err instanceof Error ? err.message : 'Controllo non riuscito';
    emit({
      status: notify ? 'error' : 'idle',
      lastCheckedAt: Date.now(),
      source: 'pwa',
      errorMessage: notify ? message : null,
    });
    if (notify) {
      toast.error('Impossibile controllare gli aggiornamenti', {
        description: 'Verifica la connessione e riprova fra qualche istante.',
      });
    }
    return notify ? 'error' : 'idle';
  }
}

/**
 * Controlla se è disponibile una nuova versione dell'app (PWA o Tauri Desktop).
 */
export function checkForAppUpdates(options: { manual?: boolean } = {}): Promise<UpdateStatus> {
  const manual = Boolean(options.manual);
  if (inFlightCheck) {
    if (manual) inFlightManualRequested = true;
    return inFlightCheck;
  }

  inFlightManualRequested = manual;
  inFlightCheck = runUpdateCheck(manual).finally(() => {
    inFlightCheck = null;
    inFlightManualRequested = false;
  });
  return inFlightCheck;
}

/**
 * Solo per i test unitari: ripristina lo stato interno del modulo.
 */
export function __resetAppUpdaterForTests() {
  snapshot = { ...INITIAL_SNAPSHOT };
  pendingSwWorker = null;
  pendingTauriUpdate = null;
  activeRegistration = null;
  userRequestedReload = false;
  toastShownKey = null;
  inFlightCheck = null;
  inFlightManualRequested = false;
  listeners.clear();
}
