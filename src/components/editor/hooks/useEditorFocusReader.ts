'use client';

import { useState, useEffect, useMemo } from 'react';

export interface UseEditorFocusReaderOptions {
  localContent: string;
}

/**
 * Suddivide il contenuto Markdown in blocchi logici (Focus Reader) senza MAI
 * spezzare a metà blocchi di codice fenced (``` / ~~~) o equazioni display ($$...$$).
 */
export function splitMarkdownIntoFocusChunks(content: string): string[] {
  if (!content || !content.trim()) return [content || ''];

  const lines = content.split('\n');
  const chunks: string[] = [];
  let currentLines: string[] = [];

  let inCodeFence = false;
  let fenceChar = '';
  let inMathBlock = false;
  let blankLinePending = false;

  const flushChunk = () => {
    const joined = currentLines.join('\n').trim();
    if (joined.length > 0) {
      chunks.push(joined);
    }
    currentLines = [];
    blankLinePending = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Gestione blocchi di codice fenced
    const fenceMatch = !inMathBlock ? trimmed.match(/^(`{3,}|~{3,})/) : null;
    if (fenceMatch) {
      const ch = fenceMatch[1][0];
      if (!inCodeFence) {
        if (blankLinePending) {
          flushChunk();
        }
        inCodeFence = true;
        fenceChar = ch;
        currentLines.push(line);
        continue;
      } else if (ch === fenceChar) {
        inCodeFence = false;
        fenceChar = '';
        currentLines.push(line);
        continue;
      }
    }

    if (inCodeFence) {
      currentLines.push(line);
      continue;
    }

    // Gestione blocchi display math $$...$$
    if (trimmed.startsWith('$$')) {
      const isSingleLineMath = trimmed.length > 2 && trimmed.endsWith('$$');
      if (!inMathBlock) {
        if (blankLinePending) {
          flushChunk();
        }
        currentLines.push(line);
        if (!isSingleLineMath) {
          inMathBlock = true;
        }
        continue;
      } else {
        inMathBlock = false;
        currentLines.push(line);
        continue;
      }
    }

    if (inMathBlock) {
      currentLines.push(line);
      continue;
    }

    // Separatore paragrafo (linea vuota)
    if (trimmed === '') {
      if (currentLines.length > 0) {
        blankLinePending = true;
      }
      continue;
    }

    // Nuova intestazione Markdown avvia sempre un nuovo blocco
    if (/^#{1,4}\s/.test(trimmed)) {
      if (currentLines.length > 0) {
        flushChunk();
      }
      currentLines.push(line);
      continue;
    }

    if (blankLinePending) {
      flushChunk();
    }

    currentLines.push(line);
  }

  flushChunk();
  return chunks.length > 0 ? chunks : [content];
}

export function useEditorFocusReader({ localContent }: UseEditorFocusReaderOptions) {
  const [isFocusReaderActive, setIsFocusReaderActive] = useState(false);
  const [focusIndex, setFocusIndex] = useState(0);

  // Traccia l'offset della tastiera mobile via Visual Viewport API (ignorando pinch-zoom)
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      // Ignora offset fittizi durante pinch-zoom (scale !== 1)
      if (Math.abs((vv.scale ?? 1) - 1) > 0.05) {
        setKeyboardOffset(0);
        return;
      }
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(offset > 50 ? Math.round(offset) : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  const focusChunks = useMemo(() => {
    if (!isFocusReaderActive || !localContent) return [localContent || ''];
    return splitMarkdownIntoFocusChunks(localContent);
  }, [localContent, isFocusReaderActive]);

  const safeFocusIndex = useMemo(
    () => Math.min(focusIndex, Math.max(0, focusChunks.length - 1)),
    [focusIndex, focusChunks.length]
  );

  return {
    isFocusReaderActive,
    setIsFocusReaderActive,
    focusIndex,
    setFocusIndex,
    keyboardOffset,
    focusChunks,
    safeFocusIndex,
  };
}
