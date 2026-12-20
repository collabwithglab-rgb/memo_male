/**
 * Comprime un'immagine client-side usando Canvas e la restituisce come Data URI WebP
 * (con fallback automatico a JPEG sui browser che non supportano encoding WebP).
 *
 * Sicurezza: cap su dimensione file, tipo MIME, dimensioni 1..4096px, cap pixel totali
 * (sotto il limite Safari ~16Mpx), orientamento EXIF e timeout di sicurezza.
 */
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
const MAX_PIXELS = 15_000_000; // ~15Mpx, sotto il limite canvas Safari iOS (~16.7Mpx)
const MAX_DIMENSION = 4096;
const LOAD_TIMEOUT_MS = 10_000;

interface SettlementState {
  settled: boolean;
}

function encodeCanvasSafely(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  // Fallback JPEG per browser senza encoder WebP (evita PNG non compresso)
  return canvas.toDataURL('image/jpeg', quality);
}

function clampDimensions(rawWidth: number, rawHeight: number, maxWidth: number): { width: number; height: number } {
  let width = rawWidth;
  let height = rawHeight;

  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Dimensioni immagine non valide');
  }

  // Cap lato massimo (<= 4096px)
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  // Cap pixel totali (anti-crash Safari)
  if (width * height > MAX_PIXELS) {
    const scale = Math.sqrt(MAX_PIXELS / (width * height));
    height = Math.max(1, Math.round(height * scale));
    width = Math.max(1, Math.round(width * scale));
  }

  if (width > maxWidth) {
    height = Math.max(1, Math.round((height * maxWidth) / width));
    width = maxWidth;
  }

  return { width, height };
}

export async function compressImageToBase64(file: File, maxWidth = 1000, quality = 0.7): Promise<string> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('La compressione immagini è disponibile solo nel browser.');
  }

  if (file.type && (!file.type.startsWith('image/') || file.type === 'image/svg+xml')) {
    throw new Error('Formato immagine non supportato. Usa PNG, JPEG, WebP o GIF.');
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`Immagine troppo grande (${(file.size / 1024 / 1024).toFixed(1)}MB). Massimo 20MB.`);
  }

  return new Promise((resolve, reject) => {
    const state: SettlementState = { settled: false };

    const timeout = setTimeout(() => {
      if (!state.settled) {
        state.settled = true;
        reject(new Error('Timeout caricamento immagine'));
      }
    }, LOAD_TIMEOUT_MS);

    if ('createImageBitmap' in window) {
      createImageBitmap(file, { imageOrientation: 'from-image' })
        .then((imgBitmap) => {
          if (state.settled) {
            imgBitmap.close();
            return;
          }
          let canvas: HTMLCanvasElement | null = null;
          try {
            const { width, height } = clampDimensions(imgBitmap.width, imgBitmap.height, maxWidth);

            canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              imgBitmap.close();
              state.settled = true;
              clearTimeout(timeout);
              reject(new Error('Impossibile ottenere il contesto 2D dal canvas'));
              return;
            }

            ctx.drawImage(imgBitmap, 0, 0, width, height);
            imgBitmap.close();

            const dataUrl = encodeCanvasSafely(canvas, quality);
            canvas.width = 0;
            canvas.height = 0;

            state.settled = true;
            clearTimeout(timeout);
            resolve(dataUrl);
          } catch (e) {
            if (canvas) {
              canvas.width = 0;
              canvas.height = 0;
            }
            imgBitmap.close();
            if (!state.settled) {
              state.settled = true;
              clearTimeout(timeout);
              reject(e);
            }
          }
        })
        .catch(() => {
          if (!state.settled) {
            loadViaFileReader(file, maxWidth, quality, timeout, state, resolve, reject);
          }
        });
    } else {
      loadViaFileReader(file, maxWidth, quality, timeout, state, resolve, reject);
    }
  });
}

function loadViaFileReader(
  file: File,
  maxWidth: number,
  quality: number,
  timeout: ReturnType<typeof setTimeout>,
  state: SettlementState,
  resolve: (v: string) => void,
  reject: (e: unknown) => void
) {
  const reader = new FileReader();
  reader.onload = (event) => {
    const result = event.target?.result;
    if (typeof result !== 'string') {
      if (!state.settled) {
        state.settled = true;
        clearTimeout(timeout);
        reject(new Error('Lettura file fallita'));
      }
      return;
    }
    if (!state.settled) {
      loadViaImage(result, maxWidth, quality, timeout, state, resolve, reject);
    }
  };
  reader.onerror = () => {
    if (!state.settled) {
      state.settled = true;
      clearTimeout(timeout);
      reject(new Error('Errore nella lettura del file'));
    }
  };
  reader.readAsDataURL(file);
}

function loadViaImage(
  src: string,
  maxWidth: number,
  quality: number,
  timeout: ReturnType<typeof setTimeout>,
  state: SettlementState,
  resolve: (v: string) => void,
  reject: (e: unknown) => void
) {
  const img = new Image();
  img.onload = () => {
    if (state.settled) return;
    let canvas: HTMLCanvasElement | null = null;
    try {
      const { width, height } = clampDimensions(img.width, img.height, maxWidth);

      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        state.settled = true;
        clearTimeout(timeout);
        reject(new Error('Impossibile ottenere il contesto 2D dal canvas'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = encodeCanvasSafely(canvas, quality);
      canvas.width = 0;
      canvas.height = 0;

      state.settled = true;
      clearTimeout(timeout);
      resolve(dataUrl);
    } catch (e) {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
      if (!state.settled) {
        state.settled = true;
        clearTimeout(timeout);
        reject(e);
      }
    }
  };
  img.onerror = () => {
    if (!state.settled) {
      state.settled = true;
      clearTimeout(timeout);
      reject(new Error("Impossibile caricare l'immagine"));
    }
  };
  img.src = src;
}
