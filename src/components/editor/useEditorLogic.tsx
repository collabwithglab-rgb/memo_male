'use client';

import { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { useNotes, flushPendingNotesSave, type Note } from '../../hooks/useNotes';
import { useSettingsStore } from '../../store/settingsStore';
import { useShallow } from 'zustand/react/shallow';
import { useUndoHistory } from '../../hooks/useUndoHistory';

import { useEditorFocusReader } from './hooks/useEditorFocusReader';
import { useEditorMedia } from './hooks/useEditorMedia';
import { useEditorFormatting } from './hooks/useEditorFormatting';
import { useEditorStudy } from './hooks/useEditorStudy';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface CustomDocument extends Document {
  webkitFullscreenElement?: Element;
  mozFullScreenElement?: Element;
  msFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void>;
  mozCancelFullScreen?: () => Promise<void>;
  msExitFullscreen?: () => Promise<void>;
}

export function useEditorLogic({
  noteId,
  onClose,
  onNavigateTab,
  initialStudyMode = false,
  initialFocusWeakWords = false,
  studyQueueInfo,
  onNextInQueue,
  onExitQueue,
}: {
  noteId: string;
  onClose: () => void;
  onNavigateTab?: (tabIndex: number) => void;
  initialStudyMode?: boolean;
  initialFocusWeakWords?: boolean;
  studyQueueInfo?: { current: number; total: number };
  onNextInQueue?: () => void;
  onExitQueue?: () => void;
}) {
  const settings = useSettingsStore(useShallow((s) => ({
    autoObscureCapitals: s.autoObscureCapitals,
    autoObscureNumbers: s.autoObscureNumbers,
    autoObscureMinLength: s.autoObscureMinLength,
    blacklist: s.blacklist,
    noteLanguage: s.noteLanguage,
    hapticFeedback: s.hapticFeedback,
    appMode: s.appMode,
    hardcoreMode: s.hardcoreMode,
    zenMode: s.zenMode,
    layoutDensity: s.layoutDensity,
    paperType: s.paperType,
    paperScale: s.paperScale,
    paperTone: s.paperTone,
    paperContrast: s.paperContrast,
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    hintMode: s.hintMode,
    obscureStyle: s.obscureStyle,
    setHintMode: s.setHintMode,
    addXp: s.addXp,
  })));

  const tokenizerSettings = useMemo(() => ({
    autoObscureCapitals: settings.autoObscureCapitals,
    autoObscureNumbers: settings.autoObscureNumbers,
    autoObscureMinLength: settings.autoObscureMinLength,
    blacklist: settings.blacklist,
    noteLanguage: settings.noteLanguage,
  }), [settings.autoObscureCapitals, settings.autoObscureNumbers, settings.autoObscureMinLength, settings.blacklist, settings.noteLanguage]);

  const {
    notes, categories, addOrUpdateNote, deleteNote,
    addCategory,
    isLoaded, storageWarning, saveStatus, updateNoteStats, rateNoteSRS,
  } = useNotes();

  const note = useMemo(() => notes.find((n) => n.id === noteId), [notes, noteId]);

  // Stato base dell'editor
  const [title, setTitle] = useState(note?.title || '');
  const [localContent, setLocalContent] = useState(note?.content || '');
  const [debouncedContent, setDebouncedContent] = useState(localContent);
  const [selectedCategory, setSelectedCategory] = useState(note?.category || '');
  const [editingTitle, setEditingTitle] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [selectedTags, setSelectedTags] = useState<string[]>(note?.tags ?? []);
  const tagsSyncedForNoteId = useRef<string | null>(note?.id ?? null);
  const [newTagInput, setNewTagInput] = useState('');
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [isCategorySelectorOpen, setIsCategorySelectorOpen] = useState(false);
  const [isShareDropdownOpen, setIsShareDropdownOpen] = useState(false);
  const [highlightColor, setHighlightColor] = useState('amber');
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isHistoryPanelOpen, setIsHistoryPanelOpen] = useState(false);
  const [isShortcutsPopoverOpen, setIsShortcutsPopoverOpen] = useState(false);
  const [showRevealAllConfirm, setShowRevealAllConfirm] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);

  // Undo/Redo History
  const {
    pushHistory, undo, redo, canUndo, canRedo,
    history: undoHistory, historyIndex: undoHistoryIndex,
    restoreFromHistory,
  } = useUndoHistory(note?.content || '', noteId);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Refs sempre freschi per flush affidabile su Back / Unmount / Page Lifecycle
  const contentRef = useRef(localContent);
  const addOrUpdateNoteRef = useRef(addOrUpdateNote);
  const noteIdRef = useRef(noteId);
  const titleRef = useRef(title);
  const categoryRef = useRef(selectedCategory);
  const tagsRef = useRef(selectedTags);
  const notesRef = useRef(notes);

  useIsomorphicLayoutEffect(() => {
    contentRef.current = localContent;
    addOrUpdateNoteRef.current = addOrUpdateNote;
    noteIdRef.current = noteId;
    titleRef.current = title;
    categoryRef.current = selectedCategory;
    tagsRef.current = selectedTags;
    notesRef.current = notes;
  });

  const buildCurrentNote = useCallback((overrides?: Partial<Note>): Note => {
    const existingNote = notesRef.current.find((n) => n.id === noteIdRef.current);
    return {
      id: noteIdRef.current,
      title: titleRef.current,
      content: contentRef.current,
      category: categoryRef.current,
      tags: tagsRef.current,
      isPinned: existingNote?.isPinned ?? false,
      updatedAt: Date.now(),
      ...overrides,
    };
  }, []);

  const flushEditorChanges = useCallback(() => {
    const existingNote = notesRef.current.find((n) => n.id === noteIdRef.current);
    if (!existingNote) return;
    const normalizedTitle = titleRef.current.trim() ? titleRef.current.trim() : existingNote.title;
    const hasChanges =
      existingNote.content !== contentRef.current ||
      existingNote.title !== normalizedTitle ||
      existingNote.category !== categoryRef.current;

    if (hasChanges) {
      addOrUpdateNoteRef.current({
        id: noteIdRef.current,
        title: normalizedTitle,
        content: contentRef.current,
        category: categoryRef.current,
        tags: tagsRef.current,
        isPinned: existingNote.isPinned ?? false,
        updatedAt: Date.now(),
      });
    }
    flushPendingNotesSave();
  }, []);

  // Sub-hook 1: Focus Reader
  const {
    isFocusReaderActive,
    setIsFocusReaderActive,
    focusIndex,
    setFocusIndex,
    keyboardOffset,
    focusChunks,
    safeFocusIndex,
  } = useEditorFocusReader({ localContent });

  // Sub-hook 2: Study Mode & Active Recall
  const {
    studyMode,
    setStudyMode,
    manualMode,
    setManualMode,
    autoMode,
    setAutoMode,
    revealedIds,
    setRevealedIds,
    isSessionCompromised,
    setIsSessionCompromised,
    globalKeywords,
    displayTokens,
    totalObscured,
    totalRevealed,
    focusWeakWordsMode,
    handleToggleWeakWords,
    weakWordsCount,
    isStudyRatingOpen,
    setIsStudyRatingOpen,
    isAutoRatingDismissed,
    setIsAutoRatingDismissed,
    handleRequestRating,
    handleDismissRating,
    ratedWords,
    setRatedWords,
    activePopupIds,
    setActivePopupIds,
    floatingXp,
    setFloatingXp,
    handleToggleStudyMode,
    handleToggleManual,
    handleToggleAuto,
    toggleRevealed,
    handleRevealAll,
    handleResetReveal,
    handleRateWord,
    renderStudyText,
  } = useEditorStudy({
    noteId,
    initialStudyMode,
    initialFocusWeakWords,
    localContent,
    onClose,
    onNavigateTab,
    tokenizerSettings,
    settings,
    isFocusReaderActive,
    setIsFocusReaderActive,
    focusChunks,
    safeFocusIndex,
    setFocusIndex,
    isFocusMode,
    setIsFocusMode,
    setShowRevealAllConfirm,
    updateNoteStats,
    weakWords: note?.studyStats?.weakWords,
  });

  // Sub-hook 3: Formatting, Selection & Zero-Lag Auto-Grow
  const {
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
  } = useEditorFormatting({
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
    paperType: settings.paperType,
    paperScale: settings.paperScale,
    fontFamily: settings.fontFamily,
    fontSize: settings.fontSize,
  });

  // Sub-hook 4: Media, Drag/Drop & OCR
  const {
    scannerInputRef,
    imageInputRef,
    handlePaste,
    handleDrop,
    handleScanImage,
    handleInsertImage,
  } = useEditorMedia({ insertTextAtCursor });

  // Debounce di persistenza per salvare nello store globale
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedContent(localContent);
    }, 800);
    return () => clearTimeout(handler);
  }, [localContent]);

  useEffect(() => {
    const existingNote = notesRef.current.find((n) => n.id === noteId);
    if (existingNote && existingNote.content !== debouncedContent) {
      addOrUpdateNoteRef.current({
        id: noteId,
        title: titleRef.current,
        content: debouncedContent,
        category: categoryRef.current,
        tags: tagsRef.current,
        isPinned: existingNote.isPinned ?? false,
        updatedAt: Date.now(),
      });
    }
  }, [debouncedContent, noteId]);

  // Flush di sicurezza su unmount, beforeunload, pagehide e visibilitychange
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushEditorChanges();
      }
    };
    window.addEventListener('beforeunload', flushEditorChanges);
    window.addEventListener('pagehide', flushEditorChanges);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushEditorChanges);
      window.removeEventListener('pagehide', flushEditorChanges);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushEditorChanges();
    };
  }, [flushEditorChanges]);

  // Sync tags dalla nota al cambio noteId
  useEffect(() => {
    if (note && note.id === noteId && tagsSyncedForNoteId.current !== noteId) {
      setSelectedTags(note.tags ?? []);
      tagsSyncedForNoteId.current = noteId;
    }
  }, [note, noteId]);

  // Listener Fullscreen per Focus Mode (incluso Safari webkitFullscreenElement)
  const wasFullscreenRef = useRef(false);
  useEffect(() => {
    const handleFullscreenChange = () => {
      const customDoc = document as CustomDocument;
      const isFull = Boolean(
        document.fullscreenElement ||
        customDoc.webkitFullscreenElement ||
        customDoc.mozFullScreenElement ||
        customDoc.msFullscreenElement
      );
      if (isFull) {
        wasFullscreenRef.current = true;
        setIsFocusMode(true);
      } else if (wasFullscreenRef.current) {
        wasFullscreenRef.current = false;
        setIsFocusMode(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      const customDoc = document as CustomDocument;
      if (document.fullscreenElement || customDoc.webkitFullscreenElement || customDoc.mozFullScreenElement) {
        const exitFS = customDoc.exitFullscreen || customDoc.webkitExitFullscreen || customDoc.mozCancelFullScreen || customDoc.msExitFullscreen;
        exitFS?.call(customDoc).catch(() => {});
      }
    };
  }, []);

  // ESC per chiudere i dropdown aperti
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsCategorySelectorOpen(false);
      setIsShareDropdownOpen(false);
      setIsColorPickerOpen(false);
      setIsHistoryPanelOpen(false);
      setIsShortcutsPopoverOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const allExistingTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.filter((n) => !n.deletedAt).forEach((n) => {
      if (n.tags) n.tags.forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [notes]);

  // Salva subito prima di chiudere e NON azzera title/studyMode durante l'exit animation
  const handleBack = useCallback(() => {
    setEditingTitle(false);
    flushEditorChanges();
    onClose();
  }, [flushEditorChanges, onClose]);

  const handleSaveTitle = useCallback(() => {
    setEditingTitle(false);
    const finalTitle = titleRef.current.trim() ? titleRef.current.trim() : 'Senza Titolo';
    titleRef.current = finalTitle;
    setTitle(finalTitle);
    addOrUpdateNoteRef.current(buildCurrentNote({ title: finalTitle }));
  }, [buildCurrentNote]);

  const handleCancelTitleEdit = useCallback(() => {
    setEditingTitle(false);
    const existingNote = notesRef.current.find((n) => n.id === noteIdRef.current);
    const prevTitle = existingNote?.title || 'Senza Titolo';
    titleRef.current = prevTitle;
    setTitle(prevTitle);
  }, []);

  const handleFinishReview = useCallback(() => {
    flushEditorChanges();
    if (onNextInQueue) {
      onNextInQueue();
    } else {
      onClose();
    }
  }, [flushEditorChanges, onNextInQueue, onClose]);

  const handleExitFocusMode = useCallback(() => {
    const customDoc = document as CustomDocument;
    const exitFS = customDoc.exitFullscreen || customDoc.webkitExitFullscreen || customDoc.mozCancelFullScreen || customDoc.msExitFullscreen;
    if (exitFS && (document.fullscreenElement || customDoc.webkitFullscreenElement || customDoc.mozFullScreenElement || customDoc.msFullscreenElement)) {
      exitFS.call(customDoc).catch(() => {});
    }
    setIsFocusMode(false);
  }, []);

  return useMemo(() => ({
    settings, tokenizerSettings, notes, categories, addOrUpdateNote, deleteNote, addCategory, isLoaded, storageWarning, saveStatus, updateNoteStats, rateNoteSRS,
    note, title, setTitle, localContent, setLocalContent, debouncedContent, selectedCategory, setSelectedCategory, editingTitle, setEditingTitle, isCategoryModalOpen, setIsCategoryModalOpen,
    showDeleteConfirm, setShowDeleteConfirm,
    selectedTags, setSelectedTags, newTagInput, setNewTagInput, isEditingTags, setIsEditingTags, isCategorySelectorOpen, setIsCategorySelectorOpen, isShareDropdownOpen, setIsShareDropdownOpen,
    highlightColor, setHighlightColor, isColorPickerOpen, setIsColorPickerOpen, isHistoryPanelOpen, setIsHistoryPanelOpen, isShortcutsPopoverOpen, setIsShortcutsPopoverOpen, showRevealAllConfirm, setShowRevealAllConfirm,
    pushHistory, undo, redo, canUndo, canRedo, undoHistory, undoHistoryIndex, restoreFromHistory,
    studyMode, setStudyMode, isFocusMode, setIsFocusMode, handleExitFocusMode, manualMode, setManualMode, autoMode, setAutoMode, revealedIds, setRevealedIds, isSessionCompromised, setIsSessionCompromised,
    focusWeakWordsMode, handleToggleWeakWords, weakWordsCount, isStudyRatingOpen, setIsStudyRatingOpen, isAutoRatingDismissed, setIsAutoRatingDismissed, handleRequestRating, handleDismissRating,
    ratedWords, setRatedWords, activePopupIds, setActivePopupIds, floatingXp, setFloatingXp,
    isFocusReaderActive, setIsFocusReaderActive, focusIndex, setFocusIndex, keyboardOffset, focusChunks, safeFocusIndex,
    selectionRange, setSelectionRange, selectionMouseCoords, setSelectionMouseCoords,
    textareaRef, titleInputRef, scannerInputRef, imageInputRef,
    globalKeywords, displayTokens, totalObscured, totalRevealed, allExistingTags,
    studyQueueInfo, onNextInQueue, onExitQueue, handleFinishReview,
    handleContentChange, insertTextAtCursor, safeFocusTextarea, handlePaste, handleDrop, handleScanImage, handleInsertImage, handleCopyToWhatsapp, insertFormat, handleSelectionChange, handleWrapSelection, handleBoldSelection, handleHighlightSelection,
    handleBack, handleSaveTitle, handleCancelTitleEdit, handleToggleStudyMode, handleToggleManual, handleToggleAuto, toggleRevealed, handleRevealAll, handleResetReveal, handleRateWord, renderStudyText, buildCurrentNote,
    onClose, noteId,
  }), [
    settings, tokenizerSettings, notes, categories, addOrUpdateNote, deleteNote, addCategory, isLoaded, storageWarning, saveStatus, updateNoteStats, rateNoteSRS,
    note, title, localContent, debouncedContent, selectedCategory, editingTitle, isCategoryModalOpen, showDeleteConfirm,
    selectedTags, newTagInput, isEditingTags, isCategorySelectorOpen, isShareDropdownOpen,
    highlightColor, isColorPickerOpen, isHistoryPanelOpen, isShortcutsPopoverOpen, showRevealAllConfirm,
    pushHistory, undo, redo, canUndo, canRedo, undoHistory, undoHistoryIndex, restoreFromHistory,
    studyMode, setStudyMode, isFocusMode, handleExitFocusMode, manualMode, setManualMode, autoMode, setAutoMode, revealedIds, setRevealedIds, isSessionCompromised, setIsSessionCompromised,
    focusWeakWordsMode, handleToggleWeakWords, weakWordsCount, isStudyRatingOpen, setIsStudyRatingOpen, isAutoRatingDismissed, setIsAutoRatingDismissed, handleRequestRating, handleDismissRating,
    ratedWords, setRatedWords, activePopupIds, setActivePopupIds, floatingXp, setFloatingXp,
    isFocusReaderActive, setIsFocusReaderActive, focusIndex, setFocusIndex, keyboardOffset, focusChunks, safeFocusIndex,
    selectionRange, setSelectionRange, selectionMouseCoords, setSelectionMouseCoords,
    scannerInputRef, imageInputRef,
    globalKeywords, displayTokens, totalObscured, totalRevealed, allExistingTags,
    studyQueueInfo, onNextInQueue, onExitQueue, handleFinishReview,
    handleContentChange, insertTextAtCursor, safeFocusTextarea, handlePaste, handleDrop, handleScanImage, handleInsertImage, handleCopyToWhatsapp, insertFormat, handleSelectionChange, handleWrapSelection, handleBoldSelection, handleHighlightSelection,
    handleBack, handleSaveTitle, handleCancelTitleEdit, handleToggleStudyMode, handleToggleManual, handleToggleAuto, toggleRevealed, handleRevealAll, handleResetReveal, handleRateWord, renderStudyText, buildCurrentNote,
    onClose, noteId,
  ]);
}
