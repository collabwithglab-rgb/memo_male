'use client';

import { useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { compressImageToBase64 } from '../../../utils/imageUtils';
import { extractTextFromImage } from '../../../utils/ocrUtils';

export interface UseEditorMediaOptions {
  insertTextAtCursor: (text: string) => boolean;
}

export function useEditorMedia({ insertTextAtCursor }: UseEditorMediaOptions) {
  const scannerInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handlePaste = useCallback(async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData.items);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (!file) return;
      const toastId = toast.loading('Compressione immagine in corso...');
      try {
        const base64 = await compressImageToBase64(file);
        const inserted = insertTextAtCursor(`\n![Immagine](${base64})\n`);
        if (inserted) {
          toast.success('Immagine incollata!');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Impossibile elaborare l'immagine.";
        toast.error('Errore', { description: msg });
      } finally {
        toast.dismiss(toastId);
      }
    }
  }, [insertTextAtCursor]);

  const handleDrop = useCallback(async (e: React.DragEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.dataTransfer.items);
    const imageItem = items.find((item) => item.type.startsWith('image/'));
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (!file) return;
      const toastId = toast.loading('Compressione immagine in corso...');
      try {
        const base64 = await compressImageToBase64(file);
        const inserted = insertTextAtCursor(`\n![Immagine](${base64})\n`);
        if (inserted) {
          toast.success('Immagine inserita!');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Impossibile elaborare l'immagine.";
        toast.error('Errore', { description: msg });
      } finally {
        toast.dismiss(toastId);
      }
    }
  }, [insertTextAtCursor]);

  const handleScanImage = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const toastId = toast.loading(
      'Analisi OCR locale in corso...',
      { description: 'Al primo utilizzo scarica i dizionari linguistici, poi funziona offline.' }
    );
    try {
      const text = await extractTextFromImage(file);
      if (text) {
        const inserted = insertTextAtCursor(`\n${text}\n`);
        if (inserted) {
          toast.success('Testo estratto con successo!');
        }
      } else {
        toast.error("Nessun testo trovato nell'immagine.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Impossibile estrarre il testo dall'immagine.";
      toast.error('Errore OCR', { description: msg });
    } finally {
      toast.dismiss(toastId);
    }
  }, [insertTextAtCursor]);

  const handleInsertImage = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const toastId = toast.loading('Compressione immagine in corso...');
    try {
      const base64 = await compressImageToBase64(file);
      const inserted = insertTextAtCursor(`\n![Immagine](${base64})\n`);
      if (inserted) {
        toast.success('Immagine inserita!');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Impossibile elaborare l'immagine.";
      toast.error('Errore', { description: msg });
    } finally {
      toast.dismiss(toastId);
    }
  }, [insertTextAtCursor]);

  return {
    scannerInputRef,
    imageInputRef,
    handlePaste,
    handleDrop,
    handleScanImage,
    handleInsertImage,
  };
}
