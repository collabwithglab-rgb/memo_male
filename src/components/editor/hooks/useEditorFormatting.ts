'use client';

import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import type { Note } from '../../../hooks/useNotes';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface SelectionRangeData {
  start: number;
  end: number;
  text: string;
  isHidden?: boolean;
  isBold?: boolean;
  isHighlight?: boolean;
}

export interface UseEditorFormattingOptions {
  localContent: string;
  setLocalContent: React.Dispatch<React.SetStateAction<string>>;
  pushHistory: (content: string, force?: boolean) => void;
  addOrUpdateNote: (note: Note) => void;
  buildCurrentNote: (overrides?: Partial<Note>) => Note;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  title: string;
  highlightColor: string;
  setIsShareDropdownOpen: (open: boolean) => void;
  studyMode: boolean;
  paperType?: string;
  paperScale?: string;
  fontFamily?: string;
  fontSize?: string;
}

export function useEditorFormatting({
  localContent,
  setLocalContent,
  pushHistory,
  addOrUpdateNote,
  buildCurrentNote,
  textareaRef,
  title,
  highlightColor,
  setIsShareDropdownOpen,
  studyMode,
  paperType,
  paperScale,
  fontFamily,
  fontSize,
}: UseEditorFormattingOptions) {
  const [selectionRange, setSelectionRange] = useState<SelectionRangeData | null>(null);
  const [selectionMouseCoords, setSelectionMouseCoords] = useState<{ x: number; y: number } | null>(null);

  // Ref sempre sincronizzato con localContent per evitare chiusure stale dopo await async (OCR / immagini)
  const contentRef = useRef(localContent);
  const selectionRangeRef = useRef(selectionRange);
  const buildCurrentNoteRef = useRef(buildCurrentNote);
  const addOrUpdateNoteRef = useRef(addOrUpdateNote);
  const pushHistoryRef = useRef(pushHistory);

  useIsomorphicLayoutEffect(() => {
    contentRef.current = localContent;
    selectionRangeRef.current = selectionRange;
    buildCurrentNoteRef.current = buildCurrentNote;
    addOrUpdateNoteRef.current = addOrUpdateNote;
    pushHistoryRef.current = pushHistory;
  });

  // Helper per focus sicuro che previene scroll jump
  const safeFocusTextarea = useCallback((ta: HTMLTextAreaElement) => {
    const scrollContainer = document.getElementById('editor-scroll-container');
    const prevScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
    const prevWindowScrollY = window.scrollY;
    const prevWindowScrollX = window.scrollX;

    ta.focus({ preventScroll: true });

    if (scrollContainer) scrollContainer.scrollTop = prevScrollTop;
    window.scrollTo(prevWindowScrollX, prevWindowScrollY);
  }, []);

  // Auto-grow ottimizzato senza scroll jump quando si preme Invio in fondo
  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea || studyMode) return;

    window.requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      const scrollContainer = document.getElementById('editor-scroll-container');
      const prevScrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
      const prevScrollHeight = scrollContainer ? scrollContainer.scrollHeight : 0;
      const wasAtBottom = scrollContainer
        ? prevScrollTop + scrollContainer.clientHeight >= prevScrollHeight - 48
        : false;

      const oldHeight = ta.style.height;
      const oldHeightPx = parseFloat(oldHeight) || ta.offsetHeight;
      ta.style.height = 'auto';
      const newHeight = ta.scrollHeight;
      const targetHeight = `${newHeight + 2}px`;

      if (oldHeight !== targetHeight) {
        ta.style.height = targetHeight;
        if (scrollContainer) {
          if (wasAtBottom && newHeight > oldHeightPx) {
            // Se l'utente sta scrivendo in fondo e il documento cresce, segui la crescita dolcemente
            scrollContainer.scrollTop = prevScrollTop + (newHeight - oldHeightPx);
          } else {
            scrollContainer.scrollTop = prevScrollTop;
          }
        }
      } else {
        ta.style.height = oldHeight;
      }
    });
  }, [textareaRef, studyMode]);

  useIsomorphicLayoutEffect(() => {
    adjustHeight();
  }, [localContent, paperType, paperScale, fontFamily, fontSize, adjustHeight]);

  useEffect(() => {
    window.addEventListener('resize', adjustHeight);
    return () => window.removeEventListener('resize', adjustHeight);
  }, [adjustHeight]);

  const handleContentChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newContent = e.target.value;
    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent);
    setSelectionRange(null);
  }, [setLocalContent]);

  /**
   * Legge contentRef.current e selezione LIVE al momento dell'invocazione
   * (sicuro dopo operazioni asincrone come OCR o compressione immagini).
   */
  const insertTextAtCursor = useCallback((textToInsert: string): boolean => {
    const ta = textareaRef.current;
    if (!ta || !ta.isConnected) return false;
    const liveContent = contentRef.current;
    const start = Math.max(0, Math.min(liveContent.length, ta.selectionStart ?? liveContent.length));
    const end = Math.max(start, Math.min(liveContent.length, ta.selectionEnd ?? start));
    const before = liveContent.substring(0, start);
    const after = liveContent.substring(end);
    const newContent = `${before}${textToInsert}${after}`;
    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent, true);
    addOrUpdateNoteRef.current(buildCurrentNoteRef.current({ content: newContent }));
    setSelectionRange(null);
    safeFocusTextarea(ta);
    const nextPos = start + textToInsert.length;
    setTimeout(() => {
      if (ta.isConnected) {
        ta.setSelectionRange(nextPos, nextPos);
      }
    }, 0);
    return true;
  }, [textareaRef, setLocalContent, safeFocusTextarea]);

  const handleCopyToWhatsapp = useCallback(async () => {
    const whatsappContent = contentRef.current
      // Rimuove eventuali immagini base64 per non inondare la clipboard
      .replace(/!\[([^\]]*)\]\(data:image\/[^)]+\)/g, (_, alt) => `[Immagine${alt ? `: ${alt}` : ''}]`)
      // Titoli Markdown -> grassetto WhatsApp chiuso (*Titolo*)
      .replace(/^#+\s+(.+)$/gm, '*$1*')
      .replace(/^[-*]\s+/gm, '• ')
      .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '_$1_')
      .replace(/\*\*([^*]+)\*\*/g, '*$1*')
      .replace(/\[([^\]]+)\]/g, '*$1*')
      .replace(/==([^=]+)==(?:\{[a-zA-Z-]+\})?/g, '*$1*')
      .replace(/~~([^~]+)~~/g, '~$1~');

    const safeTitle = title.trim() || 'Appunto';
    const textToCopy = `*${safeTitle}*\n\n${whatsappContent}`;

    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        copied = true;
      }
    } catch {}

    if (!copied && typeof document !== 'undefined') {
      try {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.readOnly = true;
        ta.setAttribute('aria-hidden', 'true');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus({ preventScroll: true });
        ta.select();
        ta.setSelectionRange(0, textToCopy.length);
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {}
    }

    if (copied) {
      setIsShareDropdownOpen(false);
      toast.success('Appunto copiato!', { description: 'Ora puoi incollarlo su WhatsApp o Telegram.' });
    } else {
      toast.error('Errore durante la copia negli appunti.');
    }
  }, [title, setIsShareDropdownOpen]);

  const insertFormat = useCallback((prefix: string, suffix: string = prefix, forceApply: boolean = false) => {
    const ta = textareaRef.current;
    if (!ta) return;

    const currentContent = contentRef.current;
    const activeRange = selectionRangeRef.current;
    const start = activeRange ? activeRange.start : ta.selectionStart;
    const end = activeRange ? activeRange.end : ta.selectionEnd;
    const before = currentContent.substring(0, start);
    const selectedText = currentContent.substring(start, end);
    const after = currentContent.substring(end);

    // Non generare evidenziatori vuoti ===={colore} su selezione vuota
    if (prefix === '==' && start === end) {
      toast.info('Seleziona del testo prima di evidenziare.', { duration: 2000 });
      return;
    }

    let newContent: string;
    let newSelectionStart = start;
    let newSelectionEnd = end;

    if (prefix === '[' && suffix === ']') {
      const isSingleBracketed = selectedText.startsWith('[') && selectedText.endsWith(']') && !selectedText.slice(1, -1).includes(']');
      if (isSingleBracketed) {
        const unbracketed = selectedText.slice(1, -1);
        newContent = `${before}${unbracketed}${after}`;
        newSelectionStart = start;
        newSelectionEnd = start + unbracketed.length;
      } else {
        newContent = `${before}[${selectedText}]${after}`;
        if (start === end) {
          newSelectionStart = start + 1;
          newSelectionEnd = start + 1;
        } else {
          newSelectionStart = start;
          newSelectionEnd = end + 2;
        }
      }
    } else if (suffix === '') {
      // Prefissi di riga (# , ## , - , 1. , > ) con supporto multi-riga e bounds sicuri
      const lastNewlineIndex = before.lastIndexOf('\n');
      const blockStart = lastNewlineIndex === -1 ? 0 : lastNewlineIndex + 1;
      const nextNewlineFromEnd = currentContent.indexOf('\n', end);
      const blockEnd = nextNewlineFromEnd === -1 ? currentContent.length : nextNewlineFromEnd;

      const blockBefore = currentContent.substring(0, blockStart);
      const blockText = currentContent.substring(blockStart, blockEnd);
      const blockAfter = currentContent.substring(blockEnd);

      const lines = blockText.split('\n');
      const isOrderedList = prefix === '1. ';

      const allPrefixed = lines.every((line) =>
        isOrderedList ? /^\d+\.\s/.test(line) : line.startsWith(prefix)
      );

      let firstLineDelta = 0;
      const transformedLines = lines.map((line, i) => {
        if (allPrefixed) {
          if (isOrderedList) {
            const match = line.match(/^\d+\.\s/);
            const removed = match ? match[0].length : 0;
            if (i === 0) firstLineDelta = -removed;
            return line.slice(removed);
          }
          if (i === 0) firstLineDelta = -prefix.length;
          return line.slice(prefix.length);
        } else {
          const linePrefix = isOrderedList ? `${i + 1}. ` : prefix;
          if (i === 0) firstLineDelta = linePrefix.length;
          return `${linePrefix}${line}`;
        }
      });

      const newBlockText = transformedLines.join('\n');
      newContent = `${blockBefore}${newBlockText}${blockAfter}`;

      if (start === end) {
        const nextCursor = Math.max(blockStart, start + firstLineDelta);
        newSelectionStart = nextCursor;
        newSelectionEnd = nextCursor;
      } else {
        newSelectionStart = blockStart;
        newSelectionEnd = blockStart + newBlockText.length;
      }
    } else {
      const isHighlight = prefix === '==' && /^==(?:(?!==)[\s\S])*==(?:\{[a-zA-Z-]+\})?$/.test(selectedText);

      if (isHighlight && !forceApply) {
        const unformatted = selectedText.replace(/^==/, '').replace(/==(?:\{[a-zA-Z-]+\})?$/, '');
        newContent = `${before}${unformatted}${after}`;
        newSelectionStart = start;
        newSelectionEnd = start + unformatted.length;
      } else if (isHighlight && forceApply) {
        const unformatted = selectedText.replace(/^==/, '').replace(/==(?:\{[a-zA-Z-]+\})?$/, '');
        newContent = `${before}${prefix}${unformatted}${suffix}${after}`;
        newSelectionStart = start;
        newSelectionEnd = start + prefix.length + unformatted.length + suffix.length;
      } else {
        // Evita che il corsivo '*' rimuova un asterisco da '**grassetto**'
        const isBoldNotItalic =
          prefix === '*' &&
          suffix === '*' &&
          selectedText.startsWith('**') &&
          selectedText.endsWith('**') &&
          !(selectedText.startsWith('***') && selectedText.endsWith('***'));

        const alreadyWrapped =
          !isBoldNotItalic &&
          selectedText.length >= prefix.length + suffix.length &&
          selectedText.startsWith(prefix) &&
          selectedText.endsWith(suffix);

        if (alreadyWrapped) {
          const unformatted = selectedText.slice(prefix.length, selectedText.length - suffix.length);
          newContent = `${before}${unformatted}${after}`;
          newSelectionStart = start;
          newSelectionEnd = start + unformatted.length;
        } else {
          newContent = `${before}${prefix}${selectedText}${suffix}${after}`;
          if (start === end) {
            newSelectionStart = start + prefix.length;
            newSelectionEnd = start + prefix.length;
          } else {
            newSelectionStart = start;
            newSelectionEnd = end + prefix.length + suffix.length;
          }
        }
      }
    }

    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent, true);
    addOrUpdateNoteRef.current(buildCurrentNoteRef.current({ content: newContent }));
    setSelectionRange(null);
    safeFocusTextarea(ta);

    setTimeout(() => {
      if (ta.isConnected) {
        ta.setSelectionRange(Math.max(0, newSelectionStart), Math.max(0, newSelectionEnd));
      }
    }, 0);
  }, [textareaRef, setLocalContent, safeFocusTextarea]);

  const handleSelectionChange = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (start !== end) {
      let text = textarea.value.substring(start, end);
      if (!text.trim()) {
        setSelectionRange(null);
        return;
      }

      let isHidden = false;
      let isBold = false;
      let isHighlight = false;
      let actualStart = start;
      let actualEnd = end;

      // Controlla che sia un SINGOLO token [...] (niente ']' interno -> no falsi positivi tra due token)
      if (text.startsWith('[') && text.endsWith(']') && !text.slice(1, -1).includes(']')) {
        isHidden = true;
      } else if (
        !text.includes('[') &&
        !text.includes(']') &&
        start > 0 &&
        end < textarea.value.length &&
        textarea.value[start - 1] === '[' &&
        textarea.value[end] === ']'
      ) {
        isHidden = true;
        actualStart = start - 1;
        actualEnd = end + 1;
        text = textarea.value.substring(actualStart, actualEnd);
      }

      // Controlla singolo token **...** (niente '**' interno)
      if (text.startsWith('**') && text.endsWith('**') && text.length > 4 && !text.slice(2, -2).includes('**')) {
        isBold = true;
      } else if (
        !text.includes('**') &&
        start >= 2 &&
        end <= textarea.value.length - 2 &&
        textarea.value.substring(start - 2, start) === '**' &&
        textarea.value.substring(end, end + 2) === '**'
      ) {
        isBold = true;
        actualStart = start - 2;
        actualEnd = end + 2;
        text = textarea.value.substring(actualStart, actualEnd);
      }

      // Controlla singolo token ==...=={colore}? (niente '==' interno)
      if (/^==(?:(?!==)[\s\S])+==(?:\{[a-zA-Z-]+\})?$/.test(text)) {
        isHighlight = true;
      } else if (!text.includes('==') && start >= 2 && textarea.value.substring(start - 2, start) === '==') {
        const afterEnd = textarea.value.substring(end);
        const suffixMatch = afterEnd.match(/^==(?:\{[a-zA-Z-]+\})?/);
        if (suffixMatch) {
          isHighlight = true;
          actualStart = start - 2;
          actualEnd = end + suffixMatch[0].length;
          text = textarea.value.substring(actualStart, actualEnd);
        }
      }

      setSelectionRange({ start: actualStart, end: actualEnd, text, isHidden, isBold, isHighlight });
    } else {
      setSelectionRange(null);
      setSelectionMouseCoords(null);
    }
  }, [textareaRef]);

  // Listener selectionchange globale per supportare affidabilmente la selezione touch su iOS/Android
  useEffect(() => {
    if (studyMode || typeof document === 'undefined') return;
    const onDocSelectionChange = () => {
      if (document.activeElement === textareaRef.current) {
        handleSelectionChange();
      }
    };
    document.addEventListener('selectionchange', onDocSelectionChange);
    return () => document.removeEventListener('selectionchange', onDocSelectionChange);
  }, [studyMode, textareaRef, handleSelectionChange]);

  const handleWrapSelection = useCallback(() => {
    const activeRange = selectionRangeRef.current;
    const ta = textareaRef.current;
    if (!activeRange || !ta) return;

    const currentContent = contentRef.current;
    const { start, end, isHidden, isHighlight, isBold } = activeRange;
    const before = currentContent.substring(0, start);
    const selectedText = currentContent.substring(start, end);
    const after = currentContent.substring(end);

    let newContent: string;
    let newCursorPos: number;

    if (isHidden) {
      const unbracketed = selectedText.slice(1, -1);
      newContent = `${before}${unbracketed}${after}`;
      newCursorPos = start + unbracketed.length;
    } else if (isHighlight) {
      const textToWrap = selectedText.replace(/^==/, '').replace(/==(?:\{[a-zA-Z-]+\})?$/, '');
      newContent = `${before}[${textToWrap}]${after}`;
      newCursorPos = start + 1 + textToWrap.length + 1;
    } else if (isBold) {
      const textToWrap = selectedText.slice(2, -2);
      newContent = `${before}[${textToWrap}]${after}`;
      newCursorPos = start + 1 + textToWrap.length + 1;
    } else {
      newContent = `${before}[${selectedText}]${after}`;
      newCursorPos = end + 2;
    }

    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent, true);
    addOrUpdateNoteRef.current(buildCurrentNoteRef.current({ content: newContent }));
    setSelectionRange(null);

    safeFocusTextarea(ta);
    setTimeout(() => {
      if (ta.isConnected) {
        ta.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  }, [textareaRef, setLocalContent, safeFocusTextarea]);

  const handleBoldSelection = useCallback(() => {
    const activeRange = selectionRangeRef.current;
    const ta = textareaRef.current;
    if (!activeRange || !ta) return;

    const currentContent = contentRef.current;
    const { start, end, isBold } = activeRange;
    const before = currentContent.substring(0, start);
    const selectedText = currentContent.substring(start, end);
    const after = currentContent.substring(end);

    let newContent: string;
    let newCursorPos: number;

    if (isBold) {
      const unbolded = selectedText.slice(2, -2);
      newContent = `${before}${unbolded}${after}`;
      newCursorPos = start + unbolded.length;
    } else {
      newContent = `${before}**${selectedText}**${after}`;
      newCursorPos = end + 4;
    }

    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent, true);
    addOrUpdateNoteRef.current(buildCurrentNoteRef.current({ content: newContent }));
    setSelectionRange(null);

    safeFocusTextarea(ta);
    setTimeout(() => {
      if (ta.isConnected) {
        ta.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  }, [textareaRef, setLocalContent, safeFocusTextarea]);

  const handleHighlightSelection = useCallback(() => {
    const activeRange = selectionRangeRef.current;
    const ta = textareaRef.current;
    if (!activeRange || !ta) return;

    const currentContent = contentRef.current;
    const { start, end, isHighlight } = activeRange;
    const before = currentContent.substring(0, start);
    const selectedText = currentContent.substring(start, end);
    const after = currentContent.substring(end);

    let newContent: string;
    let newCursorPos: number;

    if (isHighlight) {
      const unhighlighted = selectedText.replace(/^==/, '').replace(/==(?:\{[a-zA-Z-]+\})?$/, '');
      newContent = `${before}${unhighlighted}${after}`;
      newCursorPos = start + unhighlighted.length;
    } else {
      const suffix = `=={${highlightColor}}`;
      newContent = `${before}==${selectedText}${suffix}${after}`;
      newCursorPos = start + 2 + selectedText.length + suffix.length;
    }

    contentRef.current = newContent;
    setLocalContent(newContent);
    pushHistoryRef.current(newContent, true);
    addOrUpdateNoteRef.current(buildCurrentNoteRef.current({ content: newContent }));
    setSelectionRange(null);

    safeFocusTextarea(ta);
    setTimeout(() => {
      if (ta.isConnected) {
        ta.setSelectionRange(newCursorPos, newCursorPos);
      }
    }, 0);
  }, [textareaRef, setLocalContent, safeFocusTextarea, highlightColor]);

  return {
    selectionRange,
    setSelectionRange,
    selectionMouseCoords,
    setSelectionMouseCoords,
    safeFocusTextarea,
    handleContentChange,
    insertTextAtCursor,
    handleCopyToWhatsapp,
    insertFormat,
    handleSelectionChange,
    handleWrapSelection,
    handleBoldSelection,
    handleHighlightSelection,
  };
}
