'use client';

import React, { memo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, Plus, X, Check,
  AlertTriangle, RotateCcw, Printer,
  ChevronDown, Share2, Share, Maximize,
  Lightbulb, LightbulbOff, Trash2, Sparkles, Target,
  Settings, FileText, Copy
} from 'lucide-react';
import { toast } from 'sonner';
import { ThemeToggle } from '../ThemeToggle';
import { EditorPaperModal } from './EditorPaperModal';
import { ICON_MAP, getCategoryTheme } from '../../utils/categories';
import { shareNoteFile, exportNoteAsMarkdown, copyNoteToClipboard } from '../../utils/shareUtils';
import type { useEditorLogic } from './useEditorLogic';

interface CustomHTMLElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void>;
  mozRequestFullScreen?: () => Promise<void>;
  msRequestFullscreen?: () => Promise<void>;
}

export interface EditorHeaderProps {
  editor: ReturnType<typeof useEditorLogic>;
}

export const EditorHeader = memo(function EditorHeader({ editor }: EditorHeaderProps) {
  const {
    title,
    setTitle,
    editingTitle,
    setEditingTitle,
    handleSaveTitle,
    handleCancelTitleEdit,
    titleInputRef,
    handleBack,
    saveStatus,
    studyMode,
    handleToggleStudyMode,
    categories,
    selectedCategory,
    setSelectedCategory,
    isCategorySelectorOpen,
    setIsCategorySelectorOpen,
    setIsCategoryModalOpen,
    setShowDeleteConfirm,
    selectedTags,
    setSelectedTags,
    newTagInput,
    setNewTagInput,
    isEditingTags,
    setIsEditingTags,
    allExistingTags,
    isShareDropdownOpen,
    setIsShareDropdownOpen,
    handleCopyToWhatsapp,
    localContent,
    addOrUpdateNote,
    buildCurrentNote,
    manualMode,
    handleToggleManual,
    autoMode,
    handleToggleAuto,
    isFocusReaderActive,
    setIsFocusReaderActive,
    setFocusIndex,
    setRevealedIds,
    totalObscured,
    totalRevealed,
    setShowRevealAllConfirm,
    handleResetReveal,
    isFocusMode,
    setIsFocusMode,
    settings,
    focusWeakWordsMode,
    handleToggleWeakWords,
    weakWordsCount,
    handleRequestRating,
  } = editor;

  const [isPaperModalOpen, setIsPaperModalOpen] = React.useState(false);

  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const shareDropdownRef = useRef<HTMLDivElement>(null);
  const tagBlurTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup timer blur tag
  useEffect(() => {
    return () => {
      if (tagBlurTimerRef.current) clearTimeout(tagBlurTimerRef.current);
    };
  }, []);

  // Click-outside per dropdown Categorie e Condividi (evita fixed inset-0 intrappolato da backdrop-blur-xl)
  useEffect(() => {
    if (!isCategorySelectorOpen && !isShareDropdownOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (isCategorySelectorOpen && categoryDropdownRef.current && !categoryDropdownRef.current.contains(target)) {
        setIsCategorySelectorOpen(false);
      }
      if (isShareDropdownOpen && shareDropdownRef.current && !shareDropdownRef.current.contains(target)) {
        setIsShareDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isCategorySelectorOpen, isShareDropdownOpen, setIsCategorySelectorOpen, setIsShareDropdownOpen]);

  const currentCatObj = categories.find((c) => c.id === selectedCategory);

  // Pillola di stato salvataggio (compatta su mobile, estesa su sm+)
  const savePill = (
    <AnimatePresence>
      {saveStatus !== 'idle' && (
        <motion.div
          key="save-pill"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          transition={{ duration: 0.2 }}
          aria-live="polite"
          title={saveStatus === 'saving' ? 'Salvataggio in corso...' : saveStatus === 'saved' ? 'Appunto salvato' : 'Errore salvataggio'}
          className={`flex items-center gap-1 px-1.5 py-1 sm:px-2.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-medium transition-colors ${
            saveStatus === 'error'
              ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
              : saveStatus === 'saved'
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
              : 'bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400'
          }`}
        >
          {saveStatus === 'saved' && (
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </motion.div>
          )}
          {saveStatus === 'error' && <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
          {saveStatus === 'saving' && <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border-2 border-gray-400 border-t-transparent animate-spin" />}
          <span className="hidden sm:inline">{saveStatus === 'saving' ? 'Salvataggio...' : saveStatus === 'saved' ? 'Salvato' : 'Errore'}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const commitNewTag = (rawValue: string) => {
    const cleaned = rawValue.trim().toLowerCase();
    if (cleaned) {
      const newTags = Array.from(new Set([...selectedTags, cleaned]));
      setSelectedTags(newTags);
      addOrUpdateNote(buildCurrentNote({ tags: newTags }));
    }
    setNewTagInput('');
    setIsEditingTags(false);
  };

  const tagSuggestions = allExistingTags.filter(
    (t) => !selectedTags.includes(t) && t.includes(newTagInput.toLowerCase().trim())
  );

  return (
    <AnimatePresence>
      {!(studyMode && ((settings.appMode === 'pro' && settings.zenMode) || isFocusMode)) && (
        <motion.div
          key="editor-header"
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -100 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className={`sticky top-0 z-50 ${
            settings.paperTone === 'sepia'
              ? 'bg-[#fbf7ee]/85 dark:bg-[#181613]/85 border-b border-amber-900/10 dark:border-neutral-800/60'
              : 'bg-background/70 border-b border-gray-100 dark:border-neutral-800/50'
          } backdrop-blur-xl ${
            settings.layoutDensity === 'compact' ? 'px-3 sm:px-5 py-2' : 'px-4 sm:px-8'
          } shadow-sm shadow-black/5 print:hidden editor-header-root`}
        >
          <div className="flex flex-col w-full py-1.5 sm:py-2.5 gap-1.5 sm:gap-2 editor-header-inner">
            {/* ── Riga 1: Titolo e Toggle Modalità ── */}
            <div className="flex items-center justify-between gap-2 sm:gap-3 w-full editor-header-row1">
              {/* Sinistra: Back Button e Titolo */}
              <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1 editor-header-title-group">
                <button
                  id="back-button"
                  type="button"
                  onClick={handleBack}
                  className="shrink-0 p-1.5 sm:p-2 -ml-1.5 sm:-ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer editor-header-back-btn"
                  aria-label="Torna indietro"
                >
                  <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>

                {/* Titolo modificabile anche da tastiera (Esc annulla, Invio salva) */}
                {editingTitle ? (
                  <input
                    ref={titleInputRef}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={handleSaveTitle}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveTitle();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        e.stopPropagation();
                        handleCancelTitleEdit();
                      }
                    }}
                    autoFocus
                    aria-label="Modifica titolo appunto"
                    className="text-xl sm:text-2xl font-bold bg-transparent w-full border-b-2 border-accent pb-0.5 outline-none editor-header-title-input"
                    placeholder="Titolo appunto..."
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingTitle(true)}
                    className="text-left text-xl sm:text-2xl font-bold truncate cursor-pointer hover:text-gray-500 dark:hover:text-neutral-400 transition-colors tracking-tight min-w-0 max-w-full rounded-md editor-header-title-text"
                    title="Clicca o premi Invio per modificare il titolo"
                    aria-label={`Modifica titolo: ${title || 'Senza Titolo'}`}
                  >
                    {title || 'Senza Titolo'}
                  </button>
                )}
              </div>

              {/* Destra: Toggle Modifica / Ripasso */}
              <div
                className="flex items-center p-0.5 sm:p-1 bg-gray-100/80 dark:bg-neutral-800/80 rounded-full shrink-0 border border-gray-200/60 dark:border-neutral-700/60 backdrop-blur-md editor-header-mode-toggle"
                role="group"
                aria-label="Modalità editor"
              >
                <button
                  id="read-mode-toggle"
                  type="button"
                  onClick={() => studyMode && handleToggleStudyMode()}
                  aria-pressed={!studyMode}
                  aria-label="Modalità modifica"
                  className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                    !studyMode
                      ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-neutral-200'
                  }`}
                >
                  <span>Modifica</span>
                </button>
                <button
                  id="study-mode-toggle"
                  type="button"
                  onClick={() => !studyMode && handleToggleStudyMode()}
                  aria-pressed={studyMode}
                  aria-label="Modalità ripasso"
                  className={`px-3 py-1 sm:px-4 sm:py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                    studyMode
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-neutral-200'
                  }`}
                >
                  <span>Ripasso</span>
                </button>
              </div>
            </div>

            {/* ── Riga 2: Metadati (Categoria/Tag) e Azioni Secondarie ── */}
            <div className="flex items-center justify-between gap-2 w-full editor-header-row2">
              {/* Sinistra: Metadati */}
              <div className="flex items-center gap-1.5 pl-7 sm:pl-11 min-w-0 flex-1 pb-1 sm:pb-0 editor-header-meta">
                {/* Selettore Categoria */}
                <div className="relative shrink-0" ref={categoryDropdownRef}>
                  {(() => {
                    const colTheme = getCategoryTheme(currentCatObj?.color);
                    const IconComp = currentCatObj ? ICON_MAP[currentCatObj.icon] || ICON_MAP.Folder : ICON_MAP.Folder;
                    return (
                      <button
                        type="button"
                        onClick={() => !studyMode && setIsCategorySelectorOpen(!isCategorySelectorOpen)}
                        aria-expanded={!studyMode && isCategorySelectorOpen}
                        aria-haspopup={!studyMode ? 'listbox' : undefined}
                        className={`text-[11px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full flex items-center gap-1 editor-header-category-btn ${
                          colTheme.bg_soft
                        } ${colTheme.text} ${!studyMode ? 'hover:opacity-80 transition-opacity cursor-pointer' : 'cursor-default'}`}
                      >
                        <IconComp className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        <span>{currentCatObj ? currentCatObj.name : 'Senza Categoria'}</span>
                        {!studyMode && <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-50" />}
                      </button>
                    );
                  })()}

                  {/* Dropdown Categorie scrollabile */}
                  <AnimatePresence>
                    {isCategorySelectorOpen && !studyMode && (
                      <motion.div
                        initial={{ opacity: 0, y: -5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -5, scale: 0.95 }}
                        className="absolute left-0 top-full mt-1.5 w-52 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-xl rounded-xl z-50 py-1 overflow-hidden"
                      >
                        <div className="max-h-60 overflow-y-auto modal-scrollbar">
                          {categories.map((cat) => {
                            const colTheme = getCategoryTheme(cat.color);
                            const IconComp = ICON_MAP[cat.icon] || ICON_MAP.Folder;
                            const isSelected = selectedCategory === cat.id;
                            return (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => {
                                  setSelectedCategory(cat.id);
                                  addOrUpdateNote(buildCurrentNote({ category: cat.id }));
                                  setIsCategorySelectorOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer ${
                                  isSelected ? 'bg-gray-50 dark:bg-neutral-800' : ''
                                }`}
                              >
                                <div className={`p-1 rounded-md ${colTheme.bg_soft} ${colTheme.text}`}>
                                  <IconComp className="w-3.5 h-3.5" />
                                </div>
                                <span className="flex-1 truncate text-gray-700 dark:text-gray-300 font-medium">{cat.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-accent" />}
                              </button>
                            );
                          })}
                        </div>
                        <div className="border-t border-gray-100 dark:border-neutral-800 mt-1 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCategorySelectorOpen(false);
                              setIsCategoryModalOpen(true);
                            }}
                            className="w-full text-left px-3 py-2 text-sm flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-500 dark:text-gray-400 cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Nuova Categoria</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mini Tags Scrollabili */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                  {selectedTags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-400 flex items-center gap-1 group border border-gray-200/50 dark:border-neutral-700/50 shrink-0"
                    >
                      #{tag}
                      {!studyMode && (
                        <button
                          type="button"
                          onClick={() => {
                            const newTags = selectedTags.filter((t) => t !== tag);
                            setSelectedTags(newTags);
                            addOrUpdateNote(buildCurrentNote({ tags: newTags }));
                          }}
                          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity hover:text-red-500 cursor-pointer"
                          aria-label={`Rimuovi tag ${tag}`}
                        >
                          <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {/* Aggiungi Tag */}
                {!studyMode &&
                  (isEditingTags ? (
                    <div className="relative flex items-center shrink-0">
                      <input
                        autoFocus
                        value={newTagInput}
                        onChange={(e) => setNewTagInput(e.target.value.replace(/\s+/g, '-'))}
                        onBlur={() => {
                          if (tagBlurTimerRef.current) clearTimeout(tagBlurTimerRef.current);
                          tagBlurTimerRef.current = setTimeout(() => {
                            commitNewTag(newTagInput);
                          }, 120);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (tagBlurTimerRef.current) clearTimeout(tagBlurTimerRef.current);
                            commitNewTag(newTagInput);
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            e.stopPropagation();
                            if (tagBlurTimerRef.current) clearTimeout(tagBlurTimerRef.current);
                            setIsEditingTags(false);
                            setNewTagInput('');
                          }
                        }}
                        aria-label="Nuovo tag"
                        className="text-xs font-medium px-2 py-0.5 w-24 sm:w-28 bg-white dark:bg-neutral-900 border border-gray-300 dark:border-neutral-600 rounded-full outline-none focus:ring-2 focus:ring-accent/50 transition-shadow"
                        placeholder="tag..."
                      />

                      {/* Autocomplete Suggestions (onMouseDown preventDefault evita race con onBlur) */}
                      {tagSuggestions.length > 0 && (
                        <div className="absolute left-0 top-full mt-1 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-lg rounded-xl z-50 p-2 max-h-40 overflow-y-auto flex flex-wrap gap-1 min-w-[12rem]">
                          {tagSuggestions.map((tag) => (
                            <button
                              key={tag}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                if (tagBlurTimerRef.current) clearTimeout(tagBlurTimerRef.current);
                                commitNewTag(tag);
                              }}
                              className="text-xs font-medium text-gray-600 dark:text-neutral-300 bg-gray-50 dark:bg-neutral-800/50 hover:bg-gray-100 dark:hover:bg-neutral-800 border border-gray-200 dark:border-neutral-700 px-2 py-1 rounded shrink-0 transition-colors cursor-pointer"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditingTags(true)}
                      className="shrink-0 text-[11px] sm:text-xs font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-gray-50 dark:bg-neutral-800/50 text-gray-500 dark:text-neutral-400 border border-dashed border-gray-300 dark:border-neutral-700 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      + Tag
                    </button>
                  ))}
              </div>

              {/* Destra: Azioni secondarie (SavePill, Condividi/Esporta, Foglio, Elimina, Theme) */}
              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 editor-header-actions">
                <div className="flex items-center justify-end shrink-0">{savePill}</div>

                {/* Menu Condividi & Esporta */}
                <div className="relative shrink-0" ref={shareDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsShareDropdownOpen(!isShareDropdownOpen)}
                    aria-expanded={isShareDropdownOpen}
                    aria-haspopup="menu"
                    className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 dark:bg-neutral-800/50 dark:hover:bg-neutral-700 transition-colors border border-transparent dark:border-neutral-700/50 cursor-pointer"
                    title="Condividi / Esporta"
                    aria-label="Condividi ed esporta"
                  >
                    <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <AnimatePresence>
                    {isShareDropdownOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: 5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.95 }}
                        className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-xl rounded-xl z-50 py-1 overflow-hidden"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsShareDropdownOpen(false);
                            if (title || localContent) {
                              exportNoteAsMarkdown(buildCurrentNote({}));
                            } else {
                              toast.error("Scrivi qualcosa prima di esportare l'appunto.");
                            }
                          }}
                          className="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-700 dark:text-gray-300 cursor-pointer"
                        >
                          <FileText className="w-4 h-4 shrink-0" />
                          <span>Esporta Markdown (.md)</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsShareDropdownOpen(false);
                            if (title || localContent) {
                              copyNoteToClipboard(buildCurrentNote({}));
                            } else {
                              toast.error("Scrivi qualcosa prima di copiare l'appunto.");
                            }
                          }}
                          className="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-700 dark:text-gray-300 cursor-pointer"
                        >
                          <Copy className="w-4 h-4 shrink-0" />
                          <span>Copia Markdown</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsShareDropdownOpen(false);
                            if (title || localContent) {
                              shareNoteFile(buildCurrentNote({}), currentCatObj);
                            } else {
                              toast.error("Scrivi qualcosa per condividere l'appunto.");
                            }
                          }}
                          className="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-700 dark:text-gray-300 cursor-pointer"
                        >
                          <Share className="w-4 h-4 shrink-0" />
                          <span>Esporta File Memo (.json)</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setIsShareDropdownOpen(false);
                            window.print();
                          }}
                          className="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-700 dark:text-gray-300 cursor-pointer"
                        >
                          <Printer className="w-4 h-4 shrink-0" />
                          <span>Stampa / Esporta PDF</span>
                        </button>
                        <div className="my-1 border-t border-gray-100 dark:border-neutral-800" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleCopyToWhatsapp}
                          className="w-full text-left px-3 py-2 text-sm flex items-center gap-2.5 hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors text-gray-700 dark:text-gray-300 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 shrink-0" />
                          <span>Copia per WhatsApp</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Stile & Rigatura Foglio */}
                <button
                  type="button"
                  onClick={() => setIsPaperModalOpen(true)}
                  className="p-1.5 rounded-full text-gray-500 hover:bg-gray-100 dark:bg-neutral-800/50 dark:hover:bg-neutral-700 transition-colors border border-transparent dark:border-neutral-700/50 shrink-0 cursor-pointer"
                  title="Stile & Rigatura Foglio"
                  aria-label="Stile e rigatura foglio"
                >
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                {/* Elimina Nota (accessibile sia in Modifica che in Studio tramite modal custom) */}
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  className="p-1.5 rounded-full text-red-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors shrink-0 cursor-pointer"
                  title="Sposta nel cestino"
                  aria-label="Sposta appunto nel cestino"
                >
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>

                <div className="scale-75 sm:scale-90 origin-right shrink-0">
                  <ThemeToggle />
                </div>
              </div>
            </div>
          </div>

          {/* ── Sub-toggles Studio Mode + Azioni rapide ── */}
          <AnimatePresence>
            {studyMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden editor-study-subbar"
              >
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 py-2 sm:py-3 w-full editor-study-controls">
                  {/* Metodi */}
                  <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto sm:flex-1 min-w-0 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 editor-study-methods">
                    <button
                      id="manual-mode-toggle"
                      type="button"
                      onClick={handleToggleManual}
                      aria-pressed={manualMode}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                        manualMode
                          ? 'bg-gray-900 text-white dark:bg-gray-100 dark:text-black'
                          : 'bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      Seleziona [ ]
                    </button>
                    <button
                      id="auto-mode-toggle"
                      type="button"
                      onClick={handleToggleAuto}
                      aria-pressed={autoMode}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                        autoMode
                          ? 'bg-violet-600 text-white dark:bg-violet-500'
                          : 'bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                    >
                      Auto-Magic ✨
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsFocusReaderActive(!isFocusReaderActive);
                        setFocusIndex(0);
                        setRevealedIds(new Set());
                      }}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                        isFocusReaderActive
                          ? 'bg-blue-600 text-white dark:bg-blue-500'
                          : 'bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}
                      aria-pressed={isFocusReaderActive}
                      title="Lettura a Blocchi: paginazione del testo in chunk"
                    >
                      Blocchi 📖
                    </button>

                    {weakWordsCount > 0 && (
                      <button
                        type="button"
                        onClick={handleToggleWeakWords}
                        aria-pressed={focusWeakWordsMode}
                        className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                          focusWeakWordsMode
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/60 dark:border-rose-900/40'
                        }`}
                        title="Oscura solo le parole che hai precedentemente sbagliato in questo appunto"
                      >
                        <Target className="w-3.5 h-3.5" />
                        <span>Focus Errori</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${focusWeakWordsMode ? 'bg-white/20' : 'bg-rose-200/70 dark:bg-rose-900/70'}`}>
                          {weakWordsCount}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 editor-study-actions">
                    {/* Pulsante Valuta Ripasso Manuale (SM-2) */}
                    <button
                      type="button"
                      onClick={handleRequestRating}
                      className="shrink-0 px-2.5 sm:px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 bg-accent hover:opacity-90 active:scale-95 text-white shadow-sm cursor-pointer"
                      title="Concludi e programma il prossimo ripasso con algoritmo Spaced Repetition (SM-2)"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Valuta</span>
                    </button>

                    {/* Pulsante Hint Mode (solo Pro) */}
                    {settings.appMode === 'pro' && totalObscured > 0 && (
                      <button
                        type="button"
                        onClick={() => settings.setHintMode(!settings.hintMode)}
                        className={`p-2 sm:p-1.5 rounded-full transition-colors cursor-pointer ${
                          settings.hintMode
                            ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-500/10'
                            : 'text-gray-400 dark:text-neutral-500 hover:bg-gray-100 dark:hover:bg-neutral-800'
                        }`}
                        aria-pressed={settings.hintMode}
                        aria-label={settings.hintMode ? 'Indizi visibili — clic per nasconderli' : 'Indizi nascosti — clic per mostrare prima/ultima lettera'}
                        title={settings.hintMode ? 'Indizi visibili (prima/ultima lettera)' : 'Indizi nascosti'}
                      >
                        {settings.hintMode ? <Lightbulb className="w-4 h-4 fill-amber-500" /> : <LightbulbOff className="w-4 h-4" />}
                      </button>
                    )}

                    {/* Pulsante Entra in Focus Mode (l'uscita è gestita dal pulsante flottante in EditorFloatingMenus) */}
                    <button
                      type="button"
                      onClick={() => {
                        setIsFocusMode(true);
                        try {
                          const docEl = document.documentElement as CustomHTMLElement;
                          const requestFS = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
                          if (requestFS) {
                            Promise.resolve(requestFS.call(docEl)).catch(() => {});
                          }
                        } catch {
                          // La modalità Focus resta comunque attiva in-page
                        }
                      }}
                      className="px-3 py-1.5 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 bg-gray-100 text-gray-600 hover:text-gray-900 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:text-white cursor-pointer"
                      title="Modalità Concentrazione (nasconde le distrazioni)"
                      aria-label="Attiva modalità Concentrazione"
                      aria-pressed={isFocusMode}
                    >
                      <Maximize className="w-3.5 h-3.5" />
                      <span className="editor-focus-label hidden sm:inline">Concentrazione</span>
                    </button>

                    {/* Azioni rapide */}
                    {totalObscured > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowRevealAllConfirm(true)}
                          className="px-2.5 py-1.5 rounded-full text-xs font-medium text-gray-500 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          Rivela tutto
                        </button>
                        <button
                          type="button"
                          onClick={handleResetReveal}
                          className="p-2 sm:p-1.5 rounded-full text-gray-500 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Riparti da capo"
                          aria-label="Riparti da capo"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Barra di progresso e indicatore scorciatoie da tastiera */}
                {totalObscured > 0 && (
                  <div className="flex flex-col gap-1.5 pb-2 editor-study-progress">
                    <div className="flex items-center gap-3">
                      <div className="editor-study-progress-track flex-1 h-1.5 bg-gray-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-emerald-500 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${(totalRevealed / totalObscured) * 100}%` }}
                          transition={{ duration: 0.4, ease: 'easeOut' }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 dark:text-neutral-400 tabular-nums min-w-[3rem] text-right font-medium">
                        {totalRevealed}/{totalObscured}
                      </span>
                    </div>

                    {/* Guida Rapida Scorciatoie da Tastiera Desktop */}
                    <div className="hidden lg:flex items-center justify-between text-[11px] text-gray-500 dark:text-neutral-400 select-none py-0.5">
                      <div className="flex items-center gap-3 font-medium">
                        <span className="flex items-center gap-1.5">
                          <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 px-1.5 py-0.5 rounded text-gray-700 dark:text-gray-300">Spazio</kbd>
                          <span>Svela</span>
                        </span>
                        <span className="text-gray-300 dark:text-neutral-700">•</span>
                        <span className="flex items-center gap-1.5">
                          <kbd className="font-mono text-[10px] bg-red-50 dark:bg-red-950/40 border border-red-200/60 dark:border-red-900/40 px-1.5 py-0.5 rounded text-red-600 dark:text-red-400 font-bold">1</kbd>
                          <span>o</span>
                          <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 px-1.5 py-0.5 rounded text-gray-700 dark:text-gray-300">&larr;</kbd>
                          <span>Non sapevo</span>
                        </span>
                        <span className="text-gray-300 dark:text-neutral-700">•</span>
                        <span className="flex items-center gap-1.5">
                          <kbd className="font-mono text-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 px-1.5 py-0.5 rounded text-emerald-600 dark:text-emerald-400 font-bold">2</kbd>
                          <span>o</span>
                          <kbd className="font-mono text-[10px] bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 px-1.5 py-0.5 rounded text-gray-700 dark:text-gray-300">&rarr;</kbd>
                          <span>Sapevo (+3 XP)</span>
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-500 dark:text-neutral-400">
                        <kbd className="font-mono bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 px-1 py-0.5 rounded">Esc</kbd> Chiudi
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Modal Impostazioni Foglio e Rigatura */}
          <EditorPaperModal
            isOpen={isPaperModalOpen}
            onClose={() => setIsPaperModalOpen(false)}
            content={localContent}
            totalCloze={totalObscured}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
});
