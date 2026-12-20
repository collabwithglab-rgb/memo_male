'use client';

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenTool, Minimize, X } from 'lucide-react';
import { toast } from 'sonner';
import { previewSrsInterval, formatSrsInterval as formatInterval } from '@/utils/srsUtils';
import type { useEditorLogic } from './useEditorLogic';

export interface EditorFloatingMenusProps {
  editor: ReturnType<typeof useEditorLogic>;
}

function isIgnoredKeyboardTarget(target: HTMLElement | null): boolean {
  if (!target) return false;
  return Boolean(
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.tagName === 'BUTTON' ||
    target.tagName === 'A' ||
    target.isContentEditable ||
    target.closest('input, textarea, select, button, a, [role="button"]')
  );
}

export const EditorFloatingMenus = memo(function EditorFloatingMenus({ editor }: EditorFloatingMenusProps) {
  const {
    studyMode,
    isFocusMode,
    handleExitFocusMode,
    settings,
    handleToggleStudyMode,
    selectionRange,
    selectionMouseCoords,
    keyboardOffset,
    localContent,
    handleWrapSelection,
    handleBoldSelection,
    handleHighlightSelection,
    isFocusReaderActive,
    safeFocusIndex,
    focusChunks,
    totalObscured,
    totalRevealed,
    isSessionCompromised,
    note,
    noteId,
    rateNoteSRS,
    isStudyRatingOpen,
    isAutoRatingDismissed,
    handleDismissRating,
    handleFinishReview,
    activePopupIds,
  } = editor;

  // Posizionamento dinamico anti-copertura senza doppio margine inferiore
  const computeSelectionMenuStyle = (): React.CSSProperties => {
    let isBottomHalf = false;

    if (selectionMouseCoords && typeof window !== 'undefined') {
      isBottomHalf = selectionMouseCoords.y > window.innerHeight / 2;
    } else if (selectionRange && localContent.length > 0) {
      const relativePosition = selectionRange.start / localContent.length;
      isBottomHalf = relativePosition > 0.45;
    }

    if (isBottomHalf) {
      return { top: '1rem' };
    }

    return {
      bottom: keyboardOffset > 0
        ? `calc(${keyboardOffset}px + 1rem)`
        : 'max(1rem, env(safe-area-inset-bottom))',
    };
  };

  const isWordEvaluationActive = Boolean(activePopupIds && activePopupIds.length > 0);
  const isZenActive = Boolean(studyMode && settings.appMode === 'pro' && settings.zenMode);
  const showDistractionFreeExit = Boolean(studyMode && (isFocusMode || isZenActive));

  const isSrsBarOpen = Boolean(
    studyMode &&
    !isWordEvaluationActive &&
    (isStudyRatingOpen || (
      !isAutoRatingDismissed &&
      (!isFocusReaderActive || safeFocusIndex === focusChunks.length - 1) &&
      totalObscured > 0 &&
      totalRevealed === totalObscured
    ))
  );

  const submitSrsRating = React.useCallback((quality: number, xpAmount: number, message: string) => {
    handleDismissRating();
    rateNoteSRS(noteId, quality);
    if (!isSessionCompromised) settings.addXp(xpAmount);
    toast.success(message);
    handleFinishReview();
  }, [handleDismissRating, rateNoteSRS, noteId, isSessionCompromised, settings, handleFinishReview]);

  React.useEffect(() => {
    if (!isSrsBarOpen) return;

    const handleSrsKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (isIgnoredKeyboardTarget(target)) return;
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '1') {
        e.preventDefault();
        submitSrsRating(1, 10, 'Ripasso programmato a breve');
      } else if (e.key === '2') {
        e.preventDefault();
        submitSrsRating(3, 15, 'Ripasso programmato');
      } else if (e.key === '3') {
        e.preventDefault();
        submitSrsRating(4, 20, 'Ottimo! Ripasso posticipato');
      } else if (e.key === '4' || e.key === '5') {
        e.preventDefault();
        submitSrsRating(5, 30, 'Perfetto! Intervallo massimo');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleDismissRating();
      }
    };

    window.addEventListener('keydown', handleSrsKeyDown);
    return () => window.removeEventListener('keydown', handleSrsKeyDown);
  }, [isSrsBarOpen, submitSrsRating, handleDismissRating]);

  return (
    <>
      {/* ── Pulsante Flottante Unificato di Uscita Focus Mode / Zen Mode ── */}
      <AnimatePresence>
        {showDistractionFreeExit && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
            className="fixed z-50 flex justify-end pointer-events-none print:hidden"
            style={{
              top: 'max(1rem, env(safe-area-inset-top))',
              right: 'max(1rem, env(safe-area-inset-right))',
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (isFocusMode) {
                  handleExitFocusMode();
                } else {
                  handleToggleStudyMode();
                }
              }}
              aria-label={isFocusMode ? 'Esci dalla modalità Concentrazione' : 'Esci dalla modalità Zen e torna in Modifica'}
              className={`pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold shadow-xl shadow-black/20 hover:scale-105 active:scale-95 transition-all text-sm cursor-pointer ${
                isFocusMode
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-accent text-white'
              }`}
            >
              {isFocusMode ? <Minimize className="w-4 h-4" /> : <PenTool className="w-4 h-4" />}
              <span>{isFocusMode ? 'Esci Concentrazione' : 'Modifica Appunto'}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Floating Menu "Nascondi / Grassetto / Evidenzia" su selezione testo ── */}
      <AnimatePresence>
        {!studyMode && selectionRange && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, type: 'spring', bounce: 0.4 }}
            className="absolute z-50 pointer-events-none print:hidden flex left-0 right-0 justify-center px-2 sm:px-4 editor-selection-menu"
            style={computeSelectionMenuStyle()}
          >
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-3 max-w-full editor-selection-buttons"
              onMouseDown={(e) => e.preventDefault()}
              onTouchEnd={(e) => {
                const btn = (e.target as HTMLElement).closest('button');
                if (btn) {
                  e.preventDefault();
                  btn.click();
                }
              }}
            >
              <button
                type="button"
                onClick={handleWrapSelection}
                className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-3 cursor-pointer ${
                  selectionRange.isHidden
                    ? 'bg-gray-200 dark:bg-neutral-800 text-black dark:text-white'
                    : 'bg-black dark:bg-white text-white dark:text-black'
                } rounded-full font-semibold text-xs sm:text-base shadow-xl shadow-black/20 hover:scale-105 active:scale-95 transition-all whitespace-nowrap`}
              >
                <span>{selectionRange.isHidden ? 'Mostra' : 'Nascondi'}</span>
                <span
                  className={`font-mono ${
                    selectionRange.isHidden ? 'bg-black/10 dark:bg-white/10' : 'bg-white/10 dark:bg-black/10'
                  } px-1 sm:px-1.5 py-0.5 rounded text-[10px] sm:text-xs`}
                >
                  [ ]
                </span>
              </button>

              <button
                type="button"
                onClick={handleBoldSelection}
                className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-3 cursor-pointer ${
                  selectionRange.isBold ? 'bg-gray-200 dark:bg-neutral-800 text-accent' : 'bg-accent text-white'
                } rounded-full font-semibold text-xs sm:text-base shadow-xl shadow-black/20 hover:scale-105 active:scale-95 transition-all whitespace-nowrap`}
              >
                <span>{selectionRange.isBold ? 'Normale' : 'Grassetto'}</span>
                <span
                  className={`${selectionRange.isBold ? 'bg-accent/10' : 'text-white/70 bg-white/20'} font-mono px-1 sm:px-1.5 py-0.5 rounded text-[10px] sm:text-xs`}
                >
                  B
                </span>
              </button>

              <button
                type="button"
                onClick={handleHighlightSelection}
                className={`flex items-center gap-1 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-3 cursor-pointer ${
                  selectionRange.isHighlight
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                    : 'bg-amber-400 dark:bg-amber-500 text-amber-950 dark:text-amber-950'
                } rounded-full font-semibold text-xs sm:text-base shadow-xl shadow-black/20 hover:scale-105 active:scale-95 transition-all whitespace-nowrap`}
              >
                <span>{selectionRange.isHighlight ? 'Rimuovi' : 'Evidenzia'}</span>
                <span
                  className={`font-mono ${selectionRange.isHighlight ? 'bg-amber-500/20' : 'bg-black/10'} px-1 sm:px-1.5 py-0.5 rounded text-[10px] sm:text-xs`}
                >
                  ==
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Spaced Repetition SRS Rating Action Bar ── */}
      <AnimatePresence>
        {isSrsBarOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2, type: 'spring', bounce: 0.4 }}
            className="absolute left-0 right-0 flex justify-center z-50 pointer-events-none px-4 print:hidden editor-srs-completion-bar"
            style={{
              bottom: keyboardOffset > 0
                ? `calc(${keyboardOffset}px + 1rem)`
                : 'max(1rem, env(safe-area-inset-bottom))',
            }}
          >
            <div className="pointer-events-auto bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl p-3 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl border border-gray-200/50 dark:border-neutral-800/50 flex flex-col items-center gap-3 w-full max-w-md editor-srs-completion-card">
              <div className="w-full flex items-center justify-between">
                <div className="w-6" />
                <p className="text-[10px] sm:text-xs font-bold text-gray-500 dark:text-neutral-400 uppercase tracking-widest editor-srs-completion-title text-center">
                  Come è andato il ripasso?
                </p>
                <button
                  type="button"
                  onClick={handleDismissRating}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="Chiudi (Esc)"
                  aria-label="Chiudi barra valutazione"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 w-full editor-srs-completion-buttons">
                <button
                  type="button"
                  onClick={() => submitSrsRating(1, 10, 'Ripasso programmato a breve')}
                  className="flex-1 py-2.5 sm:py-2 bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/30 dark:hover:bg-red-900/50 dark:text-red-300 rounded-xl text-sm font-semibold transition-colors active:scale-95 flex flex-col items-center cursor-pointer"
                  title="Scorciatoia: 1"
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <span>Ripeti</span>
                    <kbd className="hidden sm:inline font-mono text-[9px] bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 px-1 py-0.5 rounded font-bold">1</kbd>
                  </span>
                  <span className="text-[10px] font-normal opacity-80 mt-0.5">{formatInterval(previewSrsInterval(note?.srs, 1))}</span>
                </button>

                <button
                  type="button"
                  onClick={() => submitSrsRating(3, 15, 'Ripasso programmato')}
                  className="flex-1 py-2.5 sm:py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:hover:bg-orange-900/50 dark:text-orange-300 rounded-xl text-sm font-semibold transition-colors active:scale-95 flex flex-col items-center cursor-pointer"
                  title="Scorciatoia: 2"
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <span>Difficile</span>
                    <kbd className="hidden sm:inline font-mono text-[9px] bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 px-1 py-0.5 rounded font-bold">2</kbd>
                  </span>
                  <span className="text-[10px] font-normal opacity-80 mt-0.5">{formatInterval(previewSrsInterval(note?.srs, 3))}</span>
                </button>

                <button
                  type="button"
                  onClick={() => submitSrsRating(4, 20, 'Ottimo! Ripasso posticipato')}
                  className="flex-1 py-2.5 sm:py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/50 dark:text-emerald-300 rounded-xl text-sm font-semibold transition-colors active:scale-95 flex flex-col items-center cursor-pointer"
                  title="Scorciatoia: 3"
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <span>Buono</span>
                    <kbd className="hidden sm:inline font-mono text-[9px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 px-1 py-0.5 rounded font-bold">3</kbd>
                  </span>
                  <span className="text-[10px] font-normal opacity-80 mt-0.5">{formatInterval(previewSrsInterval(note?.srs, 4))}</span>
                </button>

                <button
                  type="button"
                  onClick={() => submitSrsRating(5, 30, 'Perfetto! Intervallo massimo')}
                  className="flex-1 py-2.5 sm:py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:hover:bg-blue-900/50 dark:text-blue-300 rounded-xl text-sm font-semibold transition-colors active:scale-95 flex flex-col items-center cursor-pointer"
                  title="Scorciatoia: 4 o 5"
                >
                  <span className="flex items-center gap-1 font-semibold">
                    <span>Facile</span>
                    <kbd className="hidden sm:inline font-mono text-[9px] bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 px-1 py-0.5 rounded font-bold">4</kbd>
                  </span>
                  <span className="text-[10px] font-normal opacity-80 mt-0.5">{formatInterval(previewSrsInterval(note?.srs, 5))}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});
