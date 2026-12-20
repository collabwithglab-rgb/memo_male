'use client';

import React, { memo, useState, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, EyeOff,
  ChevronDown,
  Heading1, Heading2, List, ListOrdered, Quote, Scan,
  Undo2, Redo2, Clock, Keyboard, ImagePlus
} from 'lucide-react';
import type { useEditorLogic } from './useEditorLogic';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const HIGHLIGHT_COLORS: Record<string, { bg: string; selected: string; label: string }> = {
  amber: { bg: 'bg-amber-400', selected: 'bg-amber-500 dark:bg-amber-400', label: 'Ambra' },
  emerald: { bg: 'bg-emerald-400', selected: 'bg-emerald-500 dark:bg-emerald-400', label: 'Verde' },
  sky: { bg: 'bg-sky-400', selected: 'bg-sky-500 dark:bg-sky-400', label: 'Azzurro' },
  rose: { bg: 'bg-rose-400', selected: 'bg-rose-500 dark:bg-rose-400', label: 'Rosa' },
  purple: { bg: 'bg-purple-400', selected: 'bg-purple-500 dark:bg-purple-400', label: 'Viola' },
};

export interface EditorToolbarProps {
  editor: ReturnType<typeof useEditorLogic>;
}

export const EditorToolbar = memo(function EditorToolbar({ editor }: EditorToolbarProps) {
  const {
    insertFormat,
    undo,
    redo,
    canUndo,
    canRedo,
    undoHistory,
    undoHistoryIndex,
    restoreFromHistory,
    setLocalContent,
    setSelectionRange,
    addOrUpdateNote,
    buildCurrentNote,
    safeFocusTextarea,
    textareaRef,
    scannerInputRef,
    imageInputRef,
    handleScanImage,
    handleInsertImage,
    highlightColor,
    setHighlightColor,
    isColorPickerOpen,
    setIsColorPickerOpen,
    isHistoryPanelOpen,
    setIsHistoryPanelOpen,
    isShortcutsPopoverOpen,
    setIsShortcutsPopoverOpen,
    settings,
  } = editor;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const historyBtnRef = useRef<HTMLButtonElement>(null);
  const colorBtnRef = useRef<HTMLButtonElement>(null);
  const shortcutsBtnRef = useRef<HTMLButtonElement>(null);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const leftFadeRef = useRef<HTMLDivElement>(null);
  const rightFadeRef = useRef<HTMLDivElement>(null);
  const isToolbarScrollingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [isMac, setIsMac] = useState(false);
  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      const ua = navigator.userAgent || '';
      const plat = navigator.platform || '';
      setIsMac(/Mac|iPhone|iPad|iPod/i.test(plat) || /Mac OS X/i.test(ua));
    }
  }, []);

  const modKey = isMac ? '⌘' : 'Ctrl';

  // Soglia 8px su touchmove per tollerare micro-movimenti del dito senza chiudere la tastiera iOS
  const handleToolbarTouchStart = (e: React.TouchEvent) => {
    isToolbarScrollingRef.current = false;
    const t = e.touches[0];
    touchStartRef.current = t ? { x: t.clientX, y: t.clientY } : null;
  };

  const handleToolbarTouchMove = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (!start || !t) {
      isToolbarScrollingRef.current = true;
      return;
    }
    const dist = Math.hypot(t.clientX - start.x, t.clientY - start.y);
    if (dist > 8) {
      isToolbarScrollingRef.current = true;
    }
  };

  const handleToolbarTouchEnd = (e: React.TouchEvent) => {
    touchStartRef.current = null;
    if (isToolbarScrollingRef.current) return;
    const btn = (e.target as HTMLElement).closest('button');
    if (btn && !btn.dataset.ignoreFocus) {
      e.preventDefault(); // Previene perdita di focus e chiusura tastiera su iOS
      btn.click();
    }
  };

  const [popoverStyles, setPopoverStyles] = useState({
    historyLeft: 0,
    colorLeft: 0,
    shortcutsLeft: 0,
  });

  const updatePopoverPositions = useCallback(() => {
    const update = (ref: React.RefObject<HTMLButtonElement | null>, width: number) => {
      if (!ref.current || !toolbarRef.current) return 0;
      const toolbarRect = toolbarRef.current.getBoundingClientRect();
      const btnRect = ref.current.getBoundingClientRect();

      const btnCenter = btnRect.left - toolbarRect.left + btnRect.width / 2;
      const left = btnCenter - width / 2;

      let globalLeft = toolbarRect.left + left;
      if (globalLeft + width > window.innerWidth - 16) {
        globalLeft = window.innerWidth - width - 16;
      }
      if (globalLeft < 16) {
        globalLeft = 16;
      }

      return globalLeft - toolbarRect.left;
    };

    setPopoverStyles({
      historyLeft: update(historyBtnRef, 300),
      colorLeft: update(colorBtnRef, 200),
      shortcutsLeft: update(shortcutsBtnRef, 272),
    });
  }, []);

  const checkToolbarScroll = useCallback(() => {
    const target = toolbarRef.current;
    const leftFade = leftFadeRef.current;
    const rightFade = rightFadeRef.current;
    if (target && leftFade && rightFade) {
      const showLeft = target.scrollLeft > 1;
      const showRight = target.scrollWidth - target.clientWidth - target.scrollLeft > 1;
      leftFade.style.opacity = showLeft ? '1' : '0';
      leftFade.style.pointerEvents = showLeft ? 'auto' : 'none';
      rightFade.style.opacity = showRight ? '1' : '0';
      rightFade.style.pointerEvents = showRight ? 'auto' : 'none';
    }
  }, []);

  const handleToolbarScroll = useCallback(() => {
    checkToolbarScroll();
    updatePopoverPositions();
    setIsHistoryPanelOpen(false);
    setIsColorPickerOpen(false);
    setIsShortcutsPopoverOpen(false);
  }, [checkToolbarScroll, updatePopoverPositions, setIsHistoryPanelOpen, setIsColorPickerOpen, setIsShortcutsPopoverOpen]);

  useIsomorphicLayoutEffect(() => {
    updatePopoverPositions();
    checkToolbarScroll();
    window.addEventListener('resize', updatePopoverPositions);
    window.addEventListener('resize', checkToolbarScroll);
    const toolbar = toolbarRef.current;
    if (toolbar) {
      toolbar.addEventListener('scroll', handleToolbarScroll, { passive: true });
    }
    return () => {
      window.removeEventListener('resize', updatePopoverPositions);
      window.removeEventListener('resize', checkToolbarScroll);
      if (toolbar) {
        toolbar.removeEventListener('scroll', handleToolbarScroll);
      }
    };
  }, [updatePopoverPositions, checkToolbarScroll, handleToolbarScroll, settings.appMode]);

  // Click-outside globale per chiudere i popover della toolbar
  useEffect(() => {
    if (!isHistoryPanelOpen && !isColorPickerOpen && !isShortcutsPopoverOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (target && wrapperRef.current && !wrapperRef.current.contains(target)) {
        setIsHistoryPanelOpen(false);
        setIsColorPickerOpen(false);
        setIsShortcutsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isHistoryPanelOpen, isColorPickerOpen, isShortcutsPopoverOpen, setIsHistoryPanelOpen, setIsColorPickerOpen, setIsShortcutsPopoverOpen]);

  const handleUndo = () => {
    const restored = undo();
    if (restored !== null) {
      setLocalContent(restored);
      setSelectionRange(null);
      addOrUpdateNote(buildCurrentNote({ content: restored }));
      if (textareaRef.current) {
        safeFocusTextarea(textareaRef.current);
      }
    }
  };

  const handleRedo = () => {
    const restored = redo();
    if (restored !== null) {
      setLocalContent(restored);
      setSelectionRange(null);
      addOrUpdateNote(buildCurrentNote({ content: restored }));
      if (textareaRef.current) {
        safeFocusTextarea(textareaRef.current);
      }
    }
  };

  return (
    <div ref={wrapperRef} className="relative group mb-2 sm:mb-4 print:hidden editor-toolbar-wrapper">
      {/* Left Scroll Arrow (preventDefault su mousedown per non fare blur sulla textarea) */}
      <div
        ref={leftFadeRef}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center opacity-0 transition-opacity duration-200 w-8 h-full bg-gradient-to-r from-white/90 dark:from-neutral-900/90 to-transparent rounded-l-2xl"
        id="toolbar-left-fade"
        style={{ pointerEvents: 'none' }}
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toolbarRef.current?.scrollBy({ left: -200, behavior: 'smooth' })}
          className="pointer-events-auto w-8 h-8 rounded-full bg-white dark:bg-neutral-800 shadow-md border border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors flex items-center justify-center cursor-pointer -ml-2"
          aria-label="Scorri strumenti a sinistra"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300" />
        </button>
      </div>

      <div
        ref={toolbarRef}
        id="editor-toolbar"
        onMouseDown={(e) => e.preventDefault()}
        onTouchStart={handleToolbarTouchStart}
        onTouchMove={handleToolbarTouchMove}
        onTouchEnd={handleToolbarTouchEnd}
        className="flex overflow-x-auto no-scrollbar items-center gap-1 sm:gap-1.5 p-1.5 sm:p-2 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl rounded-2xl border border-gray-200/50 dark:border-neutral-800 shadow-sm transition-all editor-toolbar-root"
      >
        {/* Nascondi [ ] — azione primaria, SEMPRE visibile */}
        <button
          type="button"
          onClick={() => insertFormat('[', ']')}
          className="px-3 py-2 sm:py-2.5 flex items-center gap-2 text-accent hover:bg-gray-50 dark:hover:bg-neutral-800 rounded-xl transition-all font-medium whitespace-nowrap shrink-0 cursor-pointer"
          title={`Nascondi parola (Active Recall) — ${modKey}+D`}
          aria-label="Nascondi parola (Active Recall)"
        >
          <EyeOff className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          <span className="text-sm sm:text-base select-none">Nascondi</span>
        </button>

        <div className="w-px h-6 sm:h-7 bg-gray-200 dark:bg-neutral-700 mx-1 sm:mx-1.5 shrink-0 editor-toolbar-divider" />

        {/* Undo / Redo */}
        <button
          type="button"
          onClick={handleUndo}
          disabled={!canUndo}
          className={`p-2 sm:p-2.5 rounded-xl transition-all ${
            canUndo
              ? 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer'
              : 'text-gray-300 dark:text-neutral-700 cursor-default'
          }`}
          title={`Annulla (${modKey}+Z)`}
          aria-label="Annulla ultima modifica"
        >
          <Undo2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>
        <button
          type="button"
          onClick={handleRedo}
          disabled={!canRedo}
          className={`p-2 sm:p-2.5 rounded-xl transition-all ${
            canRedo
              ? 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 cursor-pointer'
              : 'text-gray-300 dark:text-neutral-700 cursor-default'
          }`}
          title={`Ripristina (${modKey}+Shift+Z)`}
          aria-label="Ripristina modifica"
        >
          <Redo2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>

        {/* Storico Modifiche */}
        <div className="shrink-0">
          <button
            type="button"
            ref={historyBtnRef}
            aria-expanded={isHistoryPanelOpen}
            aria-haspopup="dialog"
            onClick={() => {
              updatePopoverPositions();
              setIsColorPickerOpen(false);
              setIsShortcutsPopoverOpen(false);
              setIsHistoryPanelOpen(!isHistoryPanelOpen);
            }}
            className={`p-2 sm:p-2.5 rounded-xl transition-all cursor-pointer ${
              isHistoryPanelOpen
                ? 'text-accent bg-accent/10'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800'
            }`}
            title="Storico Modifiche"
            aria-label="Visualizza storico modifiche"
          >
            <Clock className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>
        </div>

        <div className="w-px h-6 sm:h-7 bg-gray-200 dark:bg-neutral-700 mx-1 sm:mx-1.5 shrink-0" />

        {/* Scanner OCR & Inserimento Immagine */}
        <button
          type="button"
          data-ignore-focus="true"
          onClick={() => scannerInputRef.current?.click()}
          className="p-2 sm:p-2.5 text-sky-600 hover:text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:text-sky-300 dark:hover:bg-sky-900/20 rounded-xl transition-all cursor-pointer"
          title="Scannerizza Testo da foto (OCR locale; scarica dizionari al 1° uso, poi offline)"
          aria-label="Esegui scansione OCR da immagine"
        >
          <Scan className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>
        <input type="file" accept="image/*" className="hidden" ref={scannerInputRef} onChange={handleScanImage} />

        <button
          type="button"
          data-ignore-focus="true"
          onClick={() => imageInputRef.current?.click()}
          className="p-2 sm:p-2.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:text-emerald-300 dark:hover:bg-emerald-900/20 rounded-xl transition-all cursor-pointer"
          title="Inserisci immagine"
          aria-label="Inserisci immagine nell'appunto"
        >
          <ImagePlus className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>
        <input type="file" accept="image/*" className="hidden" ref={imageInputRef} onChange={handleInsertImage} />

        <div className="w-px h-6 sm:h-7 bg-gray-200 dark:bg-neutral-700 mx-1 sm:mx-1.5 shrink-0" />

        {/* Formattazione Pro Headings */}
        {settings.appMode === 'pro' && (
          <>
            <button
              type="button"
              onClick={() => insertFormat('# ', '')}
              className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
              title="Titolo 1"
              aria-label="Titolo 1"
            >
              <Heading1 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </button>
            <button
              type="button"
              onClick={() => insertFormat('## ', '')}
              className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
              title="Titolo 2"
              aria-label="Titolo 2"
            >
              <Heading2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </button>
          </>
        )}

        {/* Liste */}
        <button
          type="button"
          onClick={() => insertFormat('- ', '')}
          className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
          title="Lista Puntata"
          aria-label="Lista Puntata"
        >
          <List className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>
        <button
          type="button"
          onClick={() => insertFormat('1. ', '')}
          className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
          title="Lista Numerata"
          aria-label="Lista Numerata"
        >
          <ListOrdered className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
        </button>

        {settings.appMode === 'pro' && (
          <button
            type="button"
            onClick={() => insertFormat('> ', '')}
            className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
            title="Citazione"
            aria-label="Citazione"
          >
            <Quote className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </button>
        )}

        <div className="w-px h-6 sm:h-7 bg-gray-200 dark:bg-neutral-700 mx-1 sm:mx-1.5 shrink-0" />

        {/* Inline styles: B, I, S */}
        <button
          type="button"
          onClick={() => insertFormat('**')}
          className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all cursor-pointer"
          title={`Grassetto (${modKey}+B)`}
          aria-label="Grassetto"
        >
          <strong className="font-bold text-lg sm:text-xl leading-none select-none">B</strong>
        </button>
        <button
          type="button"
          onClick={() => insertFormat('*')}
          className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all italic cursor-pointer"
          title={`Corsivo (${modKey}+I)`}
          aria-label="Corsivo"
        >
          <span className="text-lg sm:text-xl leading-none select-none">I</span>
        </button>
        <button
          type="button"
          onClick={() => insertFormat('~~')}
          className="p-2 sm:p-2.5 text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-800 rounded-xl transition-all line-through cursor-pointer"
          title={`Sbarrato (${modKey}+Shift+X)`}
          aria-label="Sbarrato"
        >
          <span className="text-lg sm:text-xl leading-none select-none">S</span>
        </button>

        <div className="w-px h-6 sm:h-7 bg-gray-200 dark:bg-neutral-700 mx-1 sm:mx-1.5 shrink-0" />

        {/* Color Picker Evidenziatore */}
        <div className="shrink-0 flex items-center bg-transparent hover:bg-gray-50 dark:hover:bg-neutral-800 rounded-xl transition-all">
          <button
            type="button"
            onClick={() => insertFormat('==', `=={${highlightColor}}`)}
            className="p-2 sm:p-2.5 text-gray-600 dark:text-gray-300 rounded-l-xl flex items-center justify-center transition-opacity hover:opacity-80 cursor-pointer"
            title={`Evidenzia (${modKey}+E)`}
            aria-label="Evidenzia testo"
          >
            <div className={`w-4 h-4 sm:w-4.5 sm:h-4.5 rounded-full ${HIGHLIGHT_COLORS[highlightColor]?.selected || 'bg-amber-500 dark:bg-amber-400'} shadow-sm`} />
          </button>
          <div className="w-px h-4 sm:h-5 bg-gray-200 dark:bg-neutral-600 shrink-0" />
          <button
            type="button"
            ref={colorBtnRef}
            aria-expanded={isColorPickerOpen}
            aria-haspopup="true"
            onClick={() => {
              updatePopoverPositions();
              setIsHistoryPanelOpen(false);
              setIsShortcutsPopoverOpen(false);
              setIsColorPickerOpen(!isColorPickerOpen);
            }}
            className="pr-1.5 py-2 sm:py-2.5 pl-1 rounded-r-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
            title="Scegli colore evidenziatore"
            aria-label="Scegli colore evidenziatore"
          >
            <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        <div className="w-px h-6 bg-gray-200 dark:bg-neutral-700 mx-1 shrink-0" />

        {/* Shortcuts popover toggle */}
        <div className="shrink-0">
          <button
            type="button"
            ref={shortcutsBtnRef}
            aria-expanded={isShortcutsPopoverOpen}
            aria-haspopup="dialog"
            onClick={() => {
              updatePopoverPositions();
              setIsHistoryPanelOpen(false);
              setIsColorPickerOpen(false);
              setIsShortcutsPopoverOpen(!isShortcutsPopoverOpen);
            }}
            className={`p-2 rounded-lg transition-all cursor-pointer ${
              isShortcutsPopoverOpen
                ? 'text-accent bg-accent/10'
                : 'text-gray-400 dark:text-neutral-500 hover:text-gray-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700'
            }`}
            title="Scorciatoie da tastiera"
            aria-label="Scorciatoie da tastiera"
          >
            <Keyboard className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Scroll Arrow */}
      <div
        ref={rightFadeRef}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center opacity-0 transition-opacity duration-200 w-8 h-full bg-gradient-to-l from-white/90 dark:from-neutral-900/90 to-transparent rounded-r-2xl"
        id="toolbar-right-fade"
        style={{ pointerEvents: 'none' }}
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => toolbarRef.current?.scrollBy({ left: 200, behavior: 'smooth' })}
          className="pointer-events-auto w-8 h-8 rounded-full bg-white dark:bg-neutral-800 shadow-md border border-gray-200 dark:border-neutral-700 hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors flex items-center justify-center cursor-pointer -mr-2"
          aria-label="Scorri strumenti a destra"
        >
          <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-300 rotate-180" />
        </button>
      </div>

      {/* Popovers posizionati dinamicamente */}
      <AnimatePresence>
        {isHistoryPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            style={{ left: popoverStyles.historyLeft }}
            className="absolute top-full mt-2 w-72 sm:w-80 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-2xl rounded-2xl z-50 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-accent" />
                <span className="text-sm font-bold text-gray-900 dark:text-white">Storico Modifiche</span>
              </div>
              <span className="text-[10px] font-medium text-gray-400 dark:text-neutral-500 bg-gray-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
                {undoHistory.length} {undoHistory.length === 1 ? 'versione' : 'versioni'}
              </span>
            </div>
            <div className="max-h-64 overflow-y-auto overscroll-contain">
              {undoHistory
                .slice()
                .reverse()
                .map((entry, reversedIdx) => {
                  const actualIdx = undoHistory.length - 1 - reversedIdx;
                  const isActive = actualIdx === undoHistoryIndex;
                  const date = new Date(entry.timestamp);
                  const timeStr = date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                  return (
                    <button
                      key={`${entry.timestamp}-${actualIdx}`}
                      type="button"
                      onClick={() => {
                        const restored = restoreFromHistory(actualIdx);
                        if (restored !== null) {
                          setLocalContent(restored);
                          setSelectionRange(null);
                          addOrUpdateNote(buildCurrentNote({ content: restored }));
                          if (textareaRef.current) {
                            safeFocusTextarea(textareaRef.current);
                          }
                        }
                        setIsHistoryPanelOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 border-b border-gray-50 dark:border-neutral-800/50 transition-colors cursor-pointer ${
                        isActive ? 'bg-accent/5 dark:bg-accent/10' : 'hover:bg-gray-50 dark:hover:bg-neutral-800/50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <span className={`text-xs font-semibold tabular-nums ${isActive ? 'text-accent' : 'text-gray-400 dark:text-neutral-500'}`}>
                          {timeStr}
                        </span>
                        {isActive && <span className="text-[9px] font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">ATTUALE</span>}
                        {actualIdx === 0 && !isActive && (
                          <span className="text-[9px] font-medium text-gray-400 bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded-full">
                            ORIGINALE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-neutral-400 line-clamp-2 leading-relaxed">{entry.preview}</p>
                    </button>
                  );
                })}
            </div>
          </motion.div>
        )}

        {isColorPickerOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -5, scale: 0.95 }}
            style={{ left: popoverStyles.colorLeft }}
            className="absolute top-full mt-1 p-2 w-[200px] bg-white dark:bg-neutral-800 rounded-xl shadow-xl border border-gray-100 dark:border-neutral-700 flex justify-between gap-1 z-[100]"
          >
            {(['amber', 'emerald', 'sky', 'rose', 'purple'] as const).map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  setHighlightColor(color);
                  setIsColorPickerOpen(false);
                  insertFormat('==', `=={${color}}`, true);
                }}
                aria-pressed={highlightColor === color}
                className={`w-7 h-7 rounded-full ${HIGHLIGHT_COLORS[color].bg} hover:scale-110 transition-transform cursor-pointer ${
                  highlightColor === color ? 'ring-2 ring-offset-2 ring-gray-500 dark:ring-offset-neutral-800' : ''
                }`}
                title={HIGHLIGHT_COLORS[color].label}
                aria-label={`Colore evidenziatore ${HIGHLIGHT_COLORS[color].label}`}
              />
            ))}
          </motion.div>
        )}

        {isShortcutsPopoverOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 5, scale: 0.95 }}
            style={{ left: popoverStyles.shortcutsLeft }}
            className="absolute top-full mt-2 w-68 max-h-[60dvh] overflow-y-auto modal-scrollbar bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-2xl rounded-2xl z-50 p-4"
          >
            <p className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider mb-3 flex items-center gap-2">
              <Keyboard className="w-3.5 h-3.5" />
              Scorciatoie
            </p>
            <ul className="space-y-2 text-xs text-gray-600 dark:text-neutral-300">
              <li className="text-[10px] uppercase font-bold text-gray-400 dark:text-neutral-500 tracking-wider">Editor</li>
              <li className="flex justify-between gap-3">
                <span>Nascondi parola</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+D / {modKey}+H</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Grassetto</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+B</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Corsivo</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+I</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Evidenzia</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+E</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Sbarrato</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+Shift+X</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Annulla</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+Z</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Ripristina</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">{modKey}+Shift+Z</kbd>
              </li>
              <li className="text-[10px] uppercase font-bold text-accent tracking-wider pt-2 border-t border-gray-100 dark:border-neutral-800">Modalità Studio</li>
              <li className="flex justify-between gap-3">
                <span>Svela prossima parola</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">Spazio / Invio</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Valuta &ldquo;Non sapevo&rdquo;</span>
                <kbd className="font-mono text-[10px] bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 px-1.5 py-0.5 rounded font-bold">1 o &larr;</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Valuta &ldquo;Sapevo&rdquo; (+3 XP)</span>
                <kbd className="font-mono text-[10px] bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 px-1.5 py-0.5 rounded font-bold">2 o &rarr;</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Valuta intervallo SM-2</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">1, 2, 3, 4</kbd>
              </li>
              <li className="flex justify-between gap-3">
                <span>Chiudi popup</span>
                <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">Esc</kbd>
              </li>
            </ul>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-3 pt-2 border-t border-gray-100 dark:border-neutral-800">
              Su mobile usa il pulsante &quot;Nascondi&quot; o il menu di selezione.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
