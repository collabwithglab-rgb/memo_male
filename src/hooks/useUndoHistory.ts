import { useState, useRef, useCallback, useEffect } from 'react';

export interface HistoryEntry {
  content: string;
  timestamp: number;
  /** Breve anteprima del contenuto per il pannello storico */
  preview: string;
}

interface HistoryState {
  stack: HistoryEntry[];
  index: number;
}

const MAX_HISTORY = 50;
const SNAPSHOT_DEBOUNCE_MS = 1000;
// Soglia oltre la quale non memorizziamo snapshot nella history (immagini base64 multi-MB).
// Evita memory bomb: 50 snapshot × 5MB = 250MB in memoria.
const MAX_CONTENT_SIZE_FOR_HISTORY = 500_000; // 500KB

/**
 * Genera una breve anteprima del contenuto.
 * ⚡ Ottimizzazione: campiona preventivamente i primi 300 caratteri
 * per evitare di eseguire regex globali su interi documenti da centinaia di KB ad ogni tasto.
 */
export function makePreview(content: string): string {
  if (!content) return '(vuoto)';
  const sample = content.length > 300 ? content.slice(0, 300) : content;
  const clean = sample
    .replace(/^#+\s+/gm, '')
    .replace(/\*\*|__|~~|==|```|`/g, '')
    .replace(/\{[a-zA-Z-]+\}/g, '')
    .replace(/\[([^\]]*)\]/g, '$1')
    .trim();
  if (clean.length <= 80) return clean || '(vuoto)';
  return clean.substring(0, 80) + '…';
}

/**
 * Hook per gestire lo stack undo/redo del contenuto dell'editor.
 * 
 * - Utilizza uno stateRef sincronizzato per consentire ad undo, redo e restore
 *   di operare in modo deterministico e atomico senza dipendere dai tempi
 *   di scheduling/batching asincrono di React 18/19.
 * - Gestisce il reset automatico al cambio di documento (noteId).
 */
export function useUndoHistory(initialContent: string = '', noteId?: string) {
  const [state, setState] = useState<HistoryState>(() => ({
    stack: [{ content: initialContent, timestamp: Date.now(), preview: makePreview(initialContent) }],
    index: 0,
  }));

  // Ref sincronizzato per accesso sincrono immediato
  const stateRef = useRef<HistoryState>(state);
  
  // Sincronizzazione passiva con le regole di React 19 (senza mutare ref durante il render)
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Ref per il debounce: tiene traccia dell'ultimo timestamp di push effettivo
  const lastPushTime = useRef(0);

  /**
   * Resetta completamente lo stack (es. cambio nota).
   */
  const resetHistory = useCallback((newInitialContent: string) => {
    const entry: HistoryEntry = {
      content: newInitialContent,
      timestamp: Date.now(),
      preview: makePreview(newInitialContent),
    };
    const nextState = { stack: [entry], index: 0 };
    stateRef.current = nextState;
    setState(nextState);
    lastPushTime.current = 0;
  }, []);

  // Monitora il cambio di noteId per evitare memory leak o contaminazione dello storico
  const prevNoteIdRef = useRef(noteId);
  useEffect(() => {
    if (noteId && prevNoteIdRef.current !== noteId) {
      prevNoteIdRef.current = noteId;
      resetHistory(initialContent);
    }
  }, [noteId, initialContent, resetHistory]);

  /**
   * Registra un nuovo snapshot nel history stack.
   * force=true: crea immediatamente un nuovo snapshot (azioni toolbar).
   * force=false: applica debounce (digitazione carattere per carattere).
   */
  const pushHistory = useCallback((content: string, force: boolean = false) => {
    // Contenuti troppo grandi (es. immagini base64) non vengono memorizzati nella history
    // per evitare memory bomb.
    if (content.length > MAX_CONTENT_SIZE_FOR_HISTORY) {
      lastPushTime.current = Date.now();
      return;
    }

    const current = stateRef.current;

    // Se il contenuto non è affatto cambiato rispetto all'indice corrente, no-op
    if (current.stack[current.index]?.content === content) {
      return;
    }

    const now = Date.now();
    const timeSinceLastPush = now - lastPushTime.current;

    if (!force && timeSinceLastPush < SNAPSHOT_DEBOUNCE_MS) {
      // Aggiorniamo l'ultima entry in-place (digitazione rapida)
      if (current.index !== current.stack.length - 1) {
        // Siamo "indietro" dopo un undo → tronchiamo e creiamo un nuovo snapshot
        const truncated = current.stack.slice(0, current.index + 1);
        const newEntry: HistoryEntry = { content, timestamp: now, preview: makePreview(content) };
        let newStack = [...truncated, newEntry];
        if (newStack.length > MAX_HISTORY) {
          newStack = newStack.slice(newStack.length - MAX_HISTORY);
        }
        lastPushTime.current = now;
        const nextState = { stack: newStack, index: newStack.length - 1 };
        stateRef.current = nextState;
        setState(nextState);
        return;
      }

      // Alla fine dello stack → aggiorna in-place l'ultimo entry
      const updated = [...current.stack];
      updated[updated.length - 1] = {
        content,
        timestamp: now,
        preview: makePreview(content),
      };
      const nextState = { stack: updated, index: current.index };
      stateRef.current = nextState;
      setState(nextState);
      return;
    }

    lastPushTime.current = now;

    // Se siamo "indietro" nello stack (dopo un undo), tronchiamo il futuro
    const truncated = current.stack.slice(0, current.index + 1);

    const newEntry: HistoryEntry = {
      content,
      timestamp: now,
      preview: makePreview(content),
    };

    let newStack = [...truncated, newEntry];

    // Limita la dimensione dello stack
    if (newStack.length > MAX_HISTORY) {
      newStack = newStack.slice(newStack.length - MAX_HISTORY);
    }

    const nextState = { stack: newStack, index: newStack.length - 1 };
    stateRef.current = nextState;
    setState(nextState);
  }, []);

  /**
   * Annulla l'ultima modifica. Restituisce deterministicamente il testo ripristinato.
   */
  const undo = useCallback((): string | null => {
    const current = stateRef.current;
    if (current.index <= 0) return null;

    const newIndex = current.index - 1;
    const restored = current.stack[newIndex].content;
    const nextState = { stack: current.stack, index: newIndex };
    stateRef.current = nextState;
    setState(nextState);

    return restored;
  }, []);

  /**
   * Ripristina la modifica annullata. Restituisce deterministicamente il testo ripristinato.
   */
  const redo = useCallback((): string | null => {
    const current = stateRef.current;
    if (current.index >= current.stack.length - 1) return null;

    const newIndex = current.index + 1;
    const restored = current.stack[newIndex].content;
    const nextState = { stack: current.stack, index: newIndex };
    stateRef.current = nextState;
    setState(nextState);

    return restored;
  }, []);

  /**
   * Ripristina il contenuto ad un punto specifico nello storico.
   */
  const restoreFromHistory = useCallback((index: number): string | null => {
    const current = stateRef.current;
    if (index < 0 || index >= current.stack.length) return null;

    const restored = current.stack[index].content;
    const nextState = { stack: current.stack, index };
    stateRef.current = nextState;
    setState(nextState);

    return restored;
  }, []);

  return {
    pushHistory,
    undo,
    redo,
    canUndo: state.index > 0,
    canRedo: state.index < state.stack.length - 1,
    history: state.stack,
    historyIndex: state.index,
    restoreFromHistory,
    resetHistory,
  };
}
