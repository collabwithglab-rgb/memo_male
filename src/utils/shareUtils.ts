import type { Note, Category } from '../hooks/useNotes';
import { toast } from 'sonner';

export function getSafeFileSlug(title: string): string {
  const cleaned = title
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase()
    .slice(0, 80)
    .replace(/_+$/, '');
  return cleaned || 'appunto';
}

/**
 * Converte una singola nota in un File JSON completo (inclusa la sua categoria se presente)
 * e tenta di condividerlo tramite Web Share API con allegati. Altrimenti avvia il download completo.
 */
export async function shareNoteFile(note: Note, category?: Category): Promise<void> {
  const safeSlug = getSafeFileSlug(note.title);
  const fileName = `memo_male-${safeSlug}.json`;

  const data = {
    app: 'memo_male',
    version: 1,
    exportedAt: Date.now(),
    notes: [note],
    categories: category ? [category] : [],
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const file = new File([blob], fileName, { type: 'application/json' });

  // 1. Prova Web Share API con file completo (Android / iOS / macOS moderni)
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: note.title,
          text: `Ecco i miei appunti su "${note.title}". Aprilo in Memo Male!`,
          files: [file],
        });
        return;
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return;
    }
  }

  // 2. Fallback diretto al download del file JSON completo (zero troncamenti)
  downloadBlob(blob, fileName);
}

/**
 * Esporta la singola nota come documento Markdown (.md) standard,
 * compatibile con Obsidian, Notion, VS Code o qualsiasi editor di testo.
 */
export function exportNoteAsMarkdown(note: Note): void {
  const safeSlug = getSafeFileSlug(note.title);
  const fileName = `${safeSlug}.md`;

  const markdownContent = `# ${note.title}\n\n${note.content}\n`;
  const blob = new Blob([markdownContent], { type: 'text/markdown;charset=utf-8' });

  downloadBlob(blob, fileName, 'Documento Markdown scaricato!');
}

/**
 * Copia l'intero contenuto della nota (titolo + markdown) negli appunti di sistema.
 */
export async function copyNoteToClipboard(note: Note): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const fullText = `# ${note.title}\n\n${note.content}`;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(fullText);
      toast.success('Appunto copiato negli appunti!', {
        description: 'Testo Markdown pronto per essere incollato.',
      });
      return true;
    }
  } catch {
    // Fallback legacy
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = fullText;
    textArea.readOnly = true;
    textArea.setAttribute('aria-hidden', 'true');
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus({ preventScroll: true });
    textArea.select();
    textArea.setSelectionRange(0, fullText.length);
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    if (successful) {
      toast.success('Appunto copiato negli appunti!');
      return true;
    }
  } catch {
    // Fallito
  }

  toast.error('Impossibile copiare negli appunti automaticamente.');
  return false;
}

function downloadBlob(blob: Blob, fileName: string, customSuccessMsg?: string) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  // Revoca dopo 4 secondi per evitare race condition su Safari mobile
  setTimeout(() => URL.revokeObjectURL(url), 4000);

  toast.success(customSuccessMsg || 'File esportato con successo!', {
    description: `${fileName} scaricato sul dispositivo.`,
  });
}
