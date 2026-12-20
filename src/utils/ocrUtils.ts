import type { Worker } from 'tesseract.js';

// Singleton worker con generazione e coda seriale anti-race condition
let _workerPromise: Promise<Worker> | null = null;
let _activeWorker: Worker | null = null;
let _workerGeneration = 0;
let _cleanupHandler: (() => void) | null = null;
let _ocrQueue: Promise<unknown> = Promise.resolve();

const OCR_TIMEOUT_MS = 30_000;
const MAX_OCR_DIMENSION = 1800;

/**
 * Pre-processa l'immagine prima di inviarla a Tesseract:
 * - Normalizza SEMPRE l'orientamento EXIF tramite canvas (anche per immagini <= 1800px)
 * - Esegue downscale bilanciato se supera 1800px per prevenire crash OOM su mobile
 */
async function preprocessImageForOcr(file: File, maxDim = MAX_OCR_DIMENSION): Promise<Blob | File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') return file;

  try {
    if ('createImageBitmap' in window) {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const { width, height } = bitmap;

      if (width <= 0 || height <= 0) {
        bitmap.close();
        return file;
      }

      const scale = Math.min(1, maxDim / width, maxDim / height);
      const targetW = Math.max(1, Math.round(width * scale));
      const targetH = Math.max(1, Math.round(height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        bitmap.close();
        return file;
      }

      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      bitmap.close();

      return new Promise<Blob>((resolve) => {
        canvas.toBlob(
          (blob) => {
            canvas.width = 0;
            canvas.height = 0;
            resolve(blob || file);
          },
          'image/jpeg',
          0.9
        );
      });
    }
  } catch {
    // Fallback trasparente: se il preprocessamento fallisce, usa il file originale
  }

  return file;
}

function detachUnloadListeners() {
  if (typeof window !== 'undefined' && _cleanupHandler) {
    window.removeEventListener('beforeunload', _cleanupHandler);
    window.removeEventListener('pagehide', _cleanupHandler);
    _cleanupHandler = null;
  }
}

/**
 * Termina il worker OCR singleton attivo, rimuove i listener di pagina e rilascia le risorse WASM.
 */
export async function terminateOcrWorker(): Promise<void> {
  _workerGeneration++;
  detachUnloadListeners();

  const workerToTerminate = _activeWorker;
  _activeWorker = null;
  _workerPromise = null;

  if (workerToTerminate) {
    try {
      await workerToTerminate.terminate();
    } catch {
      // Ignora errori di terminazione concorrente
    }
  }
}

async function getWorker(): Promise<Worker> {
  if (!_workerPromise) {
    const myGen = ++_workerGeneration;
    _workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const w = await createWorker('ita+eng');

      // Se terminateOcrWorker() è stato chiamato mentre il worker si stava avviando, terminiamolo subito
      if (myGen !== _workerGeneration) {
        w.terminate().catch(() => {});
        throw new Error('Worker OCR terminato prima del completamento');
      }

      _activeWorker = w;
      if (typeof window !== 'undefined') {
        detachUnloadListeners();
        _cleanupHandler = () => {
          terminateOcrWorker().catch(() => {});
        };
        window.addEventListener('beforeunload', _cleanupHandler, { once: true });
        window.addEventListener('pagehide', _cleanupHandler, { once: true });
      }
      return w;
    })().catch((e) => {
      if (myGen === _workerGeneration) {
        _activeWorker = null;
        _workerPromise = null;
      }
      throw e;
    });
  }
  return _workerPromise;
}

/**
 * Estrae testo da un'immagine via OCR (Tesseract.js) in locale nel browser.
 * Serializza le chiamate concorrenti e applica un timeout globale di 30s incluso il boot del worker.
 */
export async function extractTextFromImage(file: File): Promise<string> {
  // Accetta anche file.type === '' emesso da alcune fotocamere Android
  if (file.type && !file.type.startsWith('image/')) {
    throw new Error("File non valido: richiesto un'immagine");
  }

  const runTask = async (): Promise<string> => {
    const processedBlob = await preprocessImageForOcr(file);
    const imageUrl = URL.createObjectURL(processedBlob);
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    try {
      const result = await Promise.race([
        (async () => {
          const worker = await getWorker();
          return worker.recognize(imageUrl);
        })(),
        new Promise<never>((_, reject) => {
          timeoutId = setTimeout(() => {
            terminateOcrWorker().catch(() => {});
            reject(new Error('OCR timeout: elaborazione interrotta dopo 30 secondi'));
          }, OCR_TIMEOUT_MS);
        }),
      ]);
      return result.data.text.trim();
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      URL.revokeObjectURL(imageUrl);
    }
  };

  const queued = _ocrQueue.then(runTask, runTask);
  _ocrQueue = queued.then(() => undefined, () => undefined);
  return queued;
}
