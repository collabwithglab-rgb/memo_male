'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEditorLogic } from '../editor/useEditorLogic';
import { EditorHeader } from '../editor/EditorHeader';
import { EditorToolbar } from '../editor/EditorToolbar';
import { EditorFloatingMenus } from '../editor/EditorFloatingMenus';
import { EditorModals } from '../editor/EditorModals';
import { getPaperClassName, getPaperTypographyStyles } from '@/types/paper';

const MAX_CONTENT_SIZE_FOR_HISTORY = 500_000;

export interface EditorViewProps {
  noteId: string;
  onClose: () => void;
  onNavigateTab?: (tabIndex: number) => void;
  initialStudyMode?: boolean;
  initialFocusWeakWords?: boolean;
  studyQueueInfo?: { current: number; total: number };
  onNextInQueue?: () => void;
  onExitQueue?: () => void;
}

export function EditorView({
  noteId,
  onClose,
  onNavigateTab,
  initialStudyMode = false,
  initialFocusWeakWords = false,
  studyQueueInfo,
  onNextInQueue,
  onExitQueue,
}: EditorViewProps) {
  const editor = useEditorLogic({
    noteId,
    onClose,
    onNavigateTab,
    initialStudyMode,
    initialFocusWeakWords,
    studyQueueInfo,
    onNextInQueue,
    onExitQueue,
  });
  const {
    settings,
    isLoaded,
    storageWarning,
    studyMode,
    title,
    localContent,
    setLocalContent,
    addOrUpdateNote,
    buildCurrentNote,
    selectionRange,
    setSelectionRange,
    setSelectionMouseCoords,
    undo,
    redo,
    insertFormat,
    handleBoldSelection,
    handleHighlightSelection,
    handleWrapSelection,
    highlightColor,
    textareaRef,
    handleContentChange,
    handlePaste,
    handleDrop,
    handleSelectionChange,
    renderStudyText,
  } = editor;

  const paperClass = getPaperClassName(settings.paperType, settings.paperScale, settings.paperContrast, settings.paperTone);
  const paperTypographyStyles = getPaperTypographyStyles(settings.paperType, settings.paperScale);

  if (!isLoaded) return null;

  return (
    <div
      className={`flex-1 w-full flex flex-col min-h-0 relative transition-colors duration-200 ${
        settings.paperTone === 'sepia'
          ? 'bg-[#fbf7ee] dark:bg-[#181613]'
          : 'bg-[#fdfcfb] dark:bg-[#0f0f0f]'
      } print:bg-white`}
    >
      {/* Banner avviso spazio quasi pieno */}
      {storageWarning && (
        <div className="bg-amber-50 dark:bg-amber-950 border-b border-amber-200 dark:border-amber-800 px-4 py-2 text-amber-800 dark:text-amber-200 text-sm text-center print:hidden">
          ⚠️ Lo spazio di salvataggio è quasi pieno. Considera di eliminare appunti vecchi.
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key="editor"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="w-full max-w-4xl mx-auto flex-1 flex flex-col relative min-h-0 editor-view-container"
        >
          {/* ── Banner Coda di Studio Multi-Nota ── */}
          {studyQueueInfo && (
            <div className="shrink-0 bg-accent/10 dark:bg-accent/20 border-b border-accent/20 px-4 py-2 flex items-center justify-between text-xs text-gray-900 dark:text-neutral-100 z-30 print:hidden">
              <div className="flex items-center gap-2 font-medium">
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span>Sessione Guidata: <strong>Nota {studyQueueInfo.current} di {studyQueueInfo.total}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                {onNextInQueue && (
                  <button
                    type="button"
                    onClick={onNextInQueue}
                    className="px-2.5 py-1 rounded-lg bg-accent text-white font-semibold hover:opacity-90 active:scale-95 transition-all text-xs cursor-pointer shadow-sm"
                  >
                    {studyQueueInfo.current < studyQueueInfo.total ? 'Prossima nota ➡️' : 'Concludi sessione 🎉'}
                  </button>
                )}
                {onExitQueue && (
                  <button
                    type="button"
                    onClick={onExitQueue}
                    className="px-2 py-1 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 transition-colors text-xs cursor-pointer"
                  >
                    Esci
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ── Header Modulare (Sticky con Glassmorphism) ── */}
          <EditorHeader editor={editor} />

          {/* ── Toolbar Formattazione Modulare ── */}
          {!studyMode && <EditorToolbar editor={editor} />}

          {/* ── Modali ed Allarmi Critici ── */}
          <EditorModals editor={editor} />

          {/* ── Container Relativo per il Foglio e Floating Menus ── */}
          <div className="flex-1 flex flex-col relative min-h-0 w-full">
            {/* ── Area Contenuto ── */}
            <div
              id="editor-scroll-container"
              className={`flex-1 min-h-0 overflow-y-auto relative ${
                settings.paperType === 'blank'
                  ? (settings.layoutDensity === 'compact' ? 'px-3 sm:px-5' : 'px-4 sm:px-8')
                  : 'px-0'
              } pb-6 ${paperClass} editor-scroll-area`}
            >
              {/* Titolo visibile solo in stampa / esportazione PDF */}
              <h1 className="hidden print:block text-2xl font-bold text-black mb-4 pb-2 border-b border-gray-300">
                {title || 'Senza Titolo'}
              </h1>

              {studyMode ? (
                <div
                  id="study-content-container"
                  className={`${
                    settings.paperType === 'blank' ? 'leading-relaxed pt-4' : ''
                  } pb-48 min-h-[300px] editor-study-content`}
                  style={paperTypographyStyles}
                >
                  {renderStudyText()}
                </div>
              ) : (
                <textarea
                  ref={textareaRef}
                  id="note-textarea"
                  value={localContent}
                  onChange={handleContentChange}
                  onPaste={handlePaste}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onSelect={handleSelectionChange}
                  onClick={handleSelectionChange}
                  onKeyUp={handleSelectionChange}
                  onMouseUp={(e) => {
                    const clampedX = Math.max(140, Math.min(window.innerWidth - 140, e.clientX));
                    setSelectionMouseCoords({ x: clampedX, y: e.clientY });
                  }}
                  onKeyDown={(e) => {
                    const mod = e.metaKey || e.ctrlKey;
                    const key = e.key.toLowerCase();

                    // Undo: Ctrl/Cmd + Z (lascia nativo se documento > 500 KB)
                    if (mod && !e.shiftKey && !e.altKey && key === 'z') {
                      if (localContent.length > MAX_CONTENT_SIZE_FOR_HISTORY) {
                        return;
                      }
                      e.preventDefault();
                      const restored = undo();
                      if (restored !== null) {
                        setLocalContent(restored);
                        setSelectionRange(null);
                        addOrUpdateNote(buildCurrentNote({ content: restored }));
                      }
                      return;
                    }

                    // Redo: Ctrl/Cmd + Shift + Z oppure Ctrl + Y
                    if (
                      (mod && e.shiftKey && !e.altKey && key === 'z') ||
                      (e.ctrlKey && !e.shiftKey && !e.altKey && key === 'y')
                    ) {
                      if (localContent.length > MAX_CONTENT_SIZE_FOR_HISTORY) {
                        return;
                      }
                      e.preventDefault();
                      const restored = redo();
                      if (restored !== null) {
                        setLocalContent(restored);
                        setSelectionRange(null);
                        addOrUpdateNote(buildCurrentNote({ content: restored }));
                      }
                      return;
                    }

                    // Shortcuts con selezione attiva (richiede !e.shiftKey && !e.altKey per non bloccare Ctrl+Shift+I DevTools)
                    if (selectionRange) {
                      if (mod && !e.shiftKey && !e.altKey && key === 'b') {
                        e.preventDefault();
                        handleBoldSelection();
                      } else if (mod && !e.shiftKey && !e.altKey && key === 'e') {
                        e.preventDefault();
                        handleHighlightSelection();
                      } else if (mod && !e.shiftKey && !e.altKey && (key === 'd' || key === 'h')) {
                        e.preventDefault();
                        handleWrapSelection();
                      } else if (!mod && !e.altKey && e.key === '[') {
                        e.preventDefault();
                        handleWrapSelection();
                      } else if (mod && !e.shiftKey && !e.altKey && key === 'i') {
                        e.preventDefault();
                        insertFormat('*');
                      } else if (mod && e.shiftKey && !e.altKey && key === 'x') {
                        e.preventDefault();
                        insertFormat('~~');
                      }
                    } else if (mod && !e.altKey) {
                      // Shortcuts senza selezione (cursore)
                      if (!e.shiftKey && key === 'b') {
                        e.preventDefault();
                        insertFormat('**');
                      } else if (!e.shiftKey && key === 'i') {
                        e.preventDefault();
                        insertFormat('*');
                      } else if (!e.shiftKey && key === 'e') {
                        e.preventDefault();
                        insertFormat('==', `=={${highlightColor}}`);
                      } else if (!e.shiftKey && (key === 'd' || key === 'h')) {
                        e.preventDefault();
                        insertFormat('[', ']');
                      } else if (e.shiftKey && key === 'x') {
                        e.preventDefault();
                        insertFormat('~~');
                      }
                    }
                  }}
                  onTouchEnd={() => setTimeout(handleSelectionChange, 150)}
                  placeholder={
                    "Incolla qui i tuoi appunti...\n\n💡 Tieni premuto su una parola per selezionarla e clicca 'Nascondi'!"
                  }
                  style={paperTypographyStyles}
                  className={`w-full bg-transparent border-none resize-none ${
                    settings.paperType === 'blank' ? 'leading-relaxed pt-4' : ''
                  } pb-48 min-h-[300px] placeholder-gray-300 dark:placeholder-neutral-700 focus:ring-0 shrink-0 editor-textarea`}
                />
              )}
            </div>

            {/* ── Menu Fluttuanti Modulari ── */}
            <EditorFloatingMenus editor={editor} />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
