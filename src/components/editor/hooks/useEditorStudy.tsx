'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { MarkdownRenderer, type FloatingXpItem } from '../../MarkdownRenderer';
import { extractTokensFromMarkdown, type Token, type TokenizerSettings } from '../../../utils/tokenizer';
import { extractKeywords } from '../../../utils/nlp';
import { useSettingsStore } from '../../../store/settingsStore';

interface CustomDocument extends Document {
  webkitFullscreenElement?: Element;
  mozFullScreenElement?: Element;
  msFullscreenElement?: Element;
  webkitExitFullscreen?: () => Promise<void>;
  mozCancelFullScreen?: () => Promise<void>;
  msExitFullscreen?: () => Promise<void>;
}

function isInteractiveKeyboardTarget(target: HTMLElement | null): boolean {
  if (!target) return false;
  if (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.tagName === 'BUTTON' ||
    target.tagName === 'A' ||
    target.isContentEditable ||
    Boolean(target.closest('input, textarea, select, button, a, [role="button"]'))
  ) {
    return true;
  }
  return false;
}

function isAnyModalOpen(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));
}

export interface UseEditorStudyOptions {
  noteId: string;
  initialStudyMode?: boolean;
  localContent: string;
  onClose: () => void;
  onNavigateTab?: (tabIndex: number) => void;
  tokenizerSettings: TokenizerSettings;
  settings: {
    hapticFeedback: boolean;
    appMode: string;
    hardcoreMode: boolean;
    addXp: (amount: number) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  };
  isFocusReaderActive: boolean;
  setIsFocusReaderActive: React.Dispatch<React.SetStateAction<boolean>>;
  focusChunks: string[];
  safeFocusIndex: number;
  setFocusIndex: React.Dispatch<React.SetStateAction<number>>;
  isFocusMode: boolean;
  setIsFocusMode: React.Dispatch<React.SetStateAction<boolean>>;
  setShowRevealAllConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  updateNoteStats: (noteId: string, type: 'know' | 'dontKnow', wordText?: string) => void;
  weakWords?: string[];
  initialFocusWeakWords?: boolean;
}

export function useEditorStudy({
  noteId,
  initialStudyMode = false,
  initialFocusWeakWords = false,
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
  weakWords = [],
}: UseEditorStudyOptions) {
  const [studyMode, setStudyMode] = useState(initialStudyMode || initialFocusWeakWords);
  const [manualMode, setManualMode] = useState(true);
  const [autoMode, setAutoMode] = useState(false);
  const [focusWeakWordsMode, setFocusWeakWordsMode] = useState(Boolean(initialFocusWeakWords));
  // Snapshot congelato delle parole deboli all'avvio di Focus Errori: evita ri-oscuramento dell'intera nota all'ultima parola
  const [frozenWeakWords, setFrozenWeakWords] = useState<string[] | null>(() =>
    initialFocusWeakWords && weakWords.length > 0 ? [...weakWords] : null
  );
  const [isStudyRatingOpen, setIsStudyRatingOpen] = useState(false);
  const [isAutoRatingDismissed, setIsAutoRatingDismissed] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [ratedWords, setRatedWords] = useState<Set<string>>(new Set());
  const [floatingXp, setFloatingXp] = useState<FloatingXpItem[]>([]);
  const [activePopupIds, setActivePopupIds] = useState<string[]>([]);
  const [isSessionCompromised, setIsSessionCompromised] = useState(false);
  const awardedWordIds = useRef<Set<string>>(new Set());
  const visitedWordIdsRef = useRef<Set<string>>(new Set());
  const sessionStats = useRef({ knows: 0, dontKnows: 0 });

  // Se Focus Errori parte all'apertura e ci sono parole deboli che non sono tra [cloze] manuali, attiva anche Auto-Magic
  const checkNeedsAutoModeForWeakWords = useCallback((words: string[]) => {
    if (!words.length || !localContent) return false;
    const manualTokens = extractTokensFromMarkdown(localContent, true, false, tokenizerSettings);
    const manualSet = new Set(manualTokens.filter((t) => t.shouldObscure).map((t) => t.displayText.trim().toLowerCase()));
    return words.some((w) => !manualSet.has(w.trim().toLowerCase()));
  }, [localContent, tokenizerSettings]);

  useEffect(() => {
    if (initialFocusWeakWords && weakWords.length > 0) {
      if (checkNeedsAutoModeForWeakWords(weakWords)) {
        setAutoMode(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const weakWordsFilter = useMemo(() => {
    if (!focusWeakWordsMode) return undefined;
    const source = frozenWeakWords ?? weakWords;
    if (!source || source.length === 0) return undefined;
    return new Set(source.map((w) => w.toLowerCase()));
  }, [focusWeakWordsMode, frozenWeakWords, weakWords]);

  // Flush dei log di studio su unmount, cambio nota/modalità, pagehide e visibilitychange
  const flushStudyLogs = useCallback(() => {
    const { knows, dontKnows } = sessionStats.current;
    if (knows > 0 || dontKnows > 0) {
      useSettingsStore.getState().addStudyLog({
        noteId,
        knows,
        dontKnows,
      });
      sessionStats.current = { knows: 0, dontKnows: 0 };
    }
  }, [noteId]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushStudyLogs();
      }
    };
    window.addEventListener('pagehide', flushStudyLogs);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('pagehide', flushStudyLogs);
      document.removeEventListener('visibilitychange', handleVisibility);
      flushStudyLogs();
    };
  }, [studyMode, flushStudyLogs]);

  // Debounce NLP keywords ATTIVO SOLO in Modalità Studio + Auto-Magic
  const [debouncedContentForKeywords, setDebouncedContentForKeywords] = useState(localContent);
  useEffect(() => {
    if (!studyMode || !autoMode) return;
    const t = setTimeout(() => setDebouncedContentForKeywords(localContent), 400);
    return () => clearTimeout(t);
  }, [localContent, studyMode, autoMode]);

  const globalKeywords = useMemo(() => {
    if (!studyMode || !autoMode || !debouncedContentForKeywords) return new Set<string>();
    return extractKeywords(debouncedContentForKeywords, tokenizerSettings);
  }, [studyMode, autoMode, debouncedContentForKeywords, tokenizerSettings]);

  // Singolo parsing AST per la vista corrente (zero parsing tripli in Focus Reader!)
  const displayTokens = useMemo<Token[]>(() => {
    if (!studyMode || !localContent || (!manualMode && !autoMode)) return [];

    if (isFocusReaderActive) {
      return extractTokensFromMarkdown(
        focusChunks[safeFocusIndex] || '',
        manualMode,
        autoMode,
        tokenizerSettings,
        `f${safeFocusIndex}-`,
        globalKeywords,
        weakWordsFilter
      );
    }

    return extractTokensFromMarkdown(
      localContent,
      manualMode,
      autoMode,
      tokenizerSettings,
      '',
      globalKeywords,
      weakWordsFilter
    );
  }, [studyMode, localContent, manualMode, autoMode, tokenizerSettings, isFocusReaderActive, focusChunks, safeFocusIndex, globalKeywords, weakWordsFilter]);

  const totalObscured = useMemo(() => displayTokens.filter((t) => t.shouldObscure).length, [displayTokens]);
  const totalRevealed = useMemo(
    () => displayTokens.filter((t) => t.shouldObscure && revealedIds.has(t.id)).length,
    [displayTokens, revealedIds]
  );

  useEffect(() => {
    if (!studyMode) {
      setRatedWords(new Set());
      setActivePopupIds([]);
      setFloatingXp([]);
      setIsAutoRatingDismissed(false);
      visitedWordIdsRef.current = new Set();
    }
  }, [studyMode]);

  useEffect(() => {
    setRatedWords(new Set());
    setActivePopupIds([]);
    setFloatingXp([]);
    setIsAutoRatingDismissed(false);
    visitedWordIdsRef.current = new Set();
  }, [safeFocusIndex, isFocusReaderActive]);

  const handleToggleStudyMode = useCallback(() => {
    if (!studyMode) {
      setRevealedIds(new Set());
      setRatedWords(new Set());
      setActivePopupIds([]);
      setFloatingXp([]);
      setIsSessionCompromised(false);
      setIsAutoRatingDismissed(false);
      awardedWordIds.current = new Set();
      visitedWordIdsRef.current = new Set();
      setIsStudyRatingOpen(false);
      setDebouncedContentForKeywords(localContent);
    } else {
      setIsFocusReaderActive(false);
      setFocusIndex(0);
      setRevealedIds(new Set());
      setRatedWords(new Set());
      setActivePopupIds([]);
      setFloatingXp([]);
      setIsStudyRatingOpen(false);
      setIsAutoRatingDismissed(false);
      setFocusWeakWordsMode(false);
      setFrozenWeakWords(null);
      visitedWordIdsRef.current = new Set();
      if (isFocusMode) {
        const doc = document as CustomDocument;
        const exitFS = doc.exitFullscreen || doc.webkitExitFullscreen || doc.mozCancelFullScreen || doc.msExitFullscreen;
        if (exitFS && (doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement)) {
          exitFS.call(doc).catch(() => {});
        }
        setIsFocusMode(false);
      }
    }
    setStudyMode(!studyMode);
  }, [studyMode, localContent, isFocusMode, setIsFocusReaderActive, setFocusIndex, setIsFocusMode]);

  const handleToggleManual = useCallback(() => {
    setManualMode((prev) => !prev);
    setRevealedIds(new Set());
    setRatedWords(new Set());
    setActivePopupIds([]);
    setIsAutoRatingDismissed(false);
    visitedWordIdsRef.current = new Set();
  }, []);

  const handleToggleAuto = useCallback(() => {
    setAutoMode((prev) => {
      const next = !prev;
      if (next) setDebouncedContentForKeywords(localContent);
      return next;
    });
    setRevealedIds(new Set());
    setRatedWords(new Set());
    setActivePopupIds([]);
    setIsAutoRatingDismissed(false);
    visitedWordIdsRef.current = new Set();
  }, [localContent]);

  const toggleRevealed = useCallback((id: string, forceState?: boolean) => {
    if (settings.hapticFeedback && typeof window !== 'undefined' && window.navigator?.vibrate) {
      window.navigator.vibrate(50);
    }
    setRevealedIds((prev) => {
      const next = new Set(prev);
      const isCurrentlyRevealed = next.has(id);

      if (forceState !== undefined) {
        if (forceState && !isCurrentlyRevealed) {
          if (settings.appMode === 'pro' && settings.hardcoreMode) next.clear();
          next.add(id);
          visitedWordIdsRef.current.add(id);
        } else if (!forceState && isCurrentlyRevealed) {
          next.delete(id);
        }
        return next;
      }

      if (isCurrentlyRevealed) {
        next.delete(id);
      } else {
        if (settings.appMode === 'pro' && settings.hardcoreMode) {
          next.clear();
        }
        next.add(id);
        visitedWordIdsRef.current.add(id);
      }
      return next;
    });
  }, [settings.hapticFeedback, settings.appMode, settings.hardcoreMode]);

  const handleRevealAll = useCallback(() => {
    const allIds = new Set(displayTokens.filter((t) => t.shouldObscure).map((t) => t.id));
    setRevealedIds(allIds);
    setActivePopupIds([]);
    setIsSessionCompromised(true);
    setShowRevealAllConfirm(false);
    visitedWordIdsRef.current = new Set(allIds);
  }, [displayTokens, setShowRevealAllConfirm]);

  const handleResetReveal = useCallback(() => {
    setRevealedIds(new Set());
    setRatedWords(new Set());
    setActivePopupIds([]);
    setFloatingXp([]);
    setIsSessionCompromised(false);
    setIsAutoRatingDismissed(false);
    awardedWordIds.current = new Set();
    visitedWordIdsRef.current = new Set();
  }, []);

  /**
   * Valuta una parola e restituisce gli XP effettivamente accreditati (0 o 3)
   * così InteractiveWord mostra "+3 XP" solo quando davvero guadagnati.
   */
  const handleRateWord = useCallback((id: string, type: 'know' | 'dontKnow', wordText?: string): number => {
    updateNoteStats(noteId, type, wordText);
    if (type === 'know') sessionStats.current.knows++;
    else sessionStats.current.dontKnows++;

    if (!isSessionCompromised && type === 'know' && !awardedWordIds.current.has(id)) {
      const beforeXp = useSettingsStore.getState().globalXp;
      awardedWordIds.current.add(id);
      settings.addXp(3);
      const afterXp = useSettingsStore.getState().globalXp;
      return Math.max(0, afterXp - beforeXp);
    }
    return 0;
  }, [noteId, isSessionCompromised, settings, updateNoteStats]);

  const handleToggleWeakWords = useCallback(() => {
    setFocusWeakWordsMode((prev) => {
      const next = !prev;
      if (next) {
        const snapshot = [...weakWords];
        setFrozenWeakWords(snapshot);
        if (checkNeedsAutoModeForWeakWords(snapshot)) {
          setAutoMode(true);
          setDebouncedContentForKeywords(localContent);
        }
      } else {
        setFrozenWeakWords(null);
      }
      return next;
    });
    setRevealedIds(new Set());
    setRatedWords(new Set());
    setActivePopupIds([]);
    setIsAutoRatingDismissed(false);
    visitedWordIdsRef.current = new Set();
  }, [weakWords, checkNeedsAutoModeForWeakWords, localContent]);

  const handleRequestRating = useCallback(() => {
    setIsAutoRatingDismissed(false);
    setIsStudyRatingOpen(true);
  }, []);

  const handleDismissRating = useCallback(() => {
    setIsStudyRatingOpen(false);
    setIsAutoRatingDismissed(true);
  }, []);

  // ──── GESTIONE SCORCIATOIE DA TASTIERA MODALITÀ STUDIO ────
  useEffect(() => {
    if (!studyMode) return;

    const handleStudyKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (isInteractiveKeyboardTarget(target) || isAnyModalOpen()) {
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const isWordEvaluationActive = activePopupIds.length > 0;
      const isHardcore = settings.appMode === 'pro' && settings.hardcoreMode;
      const allCompleted = isHardcore
        ? totalObscured > 0 && visitedWordIdsRef.current.size >= totalObscured
        : totalObscured > 0 && totalRevealed === totalObscured;

      const isSrsBarOpen = !isWordEvaluationActive && (
        isStudyRatingOpen || (
          !isAutoRatingDismissed &&
          (!isFocusReaderActive || safeFocusIndex === focusChunks.length - 1) &&
          allCompleted
        )
      );

      // 1. Spazio / Invio: svela la prossima parola non ancora visitata/rivelata
      if (e.key === ' ' || e.key === 'Enter') {
        if (isSrsBarOpen) {
          return;
        }
        e.preventDefault();

        const obscuredTokens = displayTokens.filter((t) => t.shouldObscure);
        if (obscuredTokens.length === 0) return;

        const nextWord = isHardcore
          ? obscuredTokens.find((t) => !visitedWordIdsRef.current.has(t.id))
          : obscuredTokens.find((t) => !revealedIds.has(t.id));

        if (nextWord) {
          toggleRevealed(nextWord.id, true);
          setActivePopupIds([nextWord.id]);

          if (settings.hapticFeedback && typeof window !== 'undefined' && window.navigator?.vibrate) {
            window.navigator.vibrate(30);
          }

          window.requestAnimationFrame(() => {
            const el = document.getElementById(`word-interactive-${nextWord.id}`)
              || document.querySelector(`[data-interactive-id="${nextWord.id}"]`);
            if (el) {
              el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            }
          });
        } else {
          if (isFocusReaderActive && safeFocusIndex < focusChunks.length - 1) {
            setFocusIndex((prev) => prev + 1);
            setRevealedIds(new Set());
            setActivePopupIds([]);
            setRatedWords(new Set());
            setFloatingXp([]);
            setIsAutoRatingDismissed(false);
            visitedWordIdsRef.current = new Set();
          } else {
            handleRequestRating();
          }
        }
        return;
      }

      if (isSrsBarOpen) {
        return;
      }

      // 2. Valutazione parola attiva ('1'/Freccia Sinistra o '2'/Freccia Destra) solo se sessione non compromessa
      if (!isSessionCompromised && (e.key === '1' || e.key === 'ArrowLeft' || e.key === '2' || e.key === 'ArrowRight')) {
        let targetWord: Token | undefined;
        if (activePopupIds.length > 0) {
          const lastActiveId = activePopupIds[activePopupIds.length - 1];
          targetWord = displayTokens.find((t) => t.id === lastActiveId);
        }
        if (!targetWord) {
          for (let i = displayTokens.length - 1; i >= 0; i--) {
            const t = displayTokens[i];
            if (t.shouldObscure && revealedIds.has(t.id) && !ratedWords.has(t.id)) {
              targetWord = t;
              break;
            }
          }
        }

        if (targetWord) {
          e.preventDefault();
          const id = targetWord.id;
          const text = targetWord.displayText;
          const evalType = (e.key === '1' || e.key === 'ArrowLeft') ? 'dontKnow' : 'know';

          setRatedWords((prev) => new Set(prev).add(id));
          setActivePopupIds((prev) => prev.filter((pId) => pId !== id));
          const xpAwarded = handleRateWord(id, evalType, text);
          if (xpAwarded > 0) {
            setFloatingXp((prev) => [...prev.filter((f) => f.id !== id), { id, type: evalType, xpAwarded }]);
          }

          if (settings.hapticFeedback && typeof window !== 'undefined' && window.navigator?.vibrate) {
            window.navigator.vibrate(evalType === 'dontKnow' ? 50 : 30);
          }
        }
        return;
      }

      // 3. Focus Reader con Frecce Su/Giù se nessun popup è attivo
      if (isFocusReaderActive && activePopupIds.length === 0) {
        if (e.key === 'ArrowUp' && safeFocusIndex > 0) {
          e.preventDefault();
          setFocusIndex((prev) => Math.max(0, prev - 1));
          return;
        }
        if (e.key === 'ArrowDown' && safeFocusIndex < focusChunks.length - 1) {
          e.preventDefault();
          setFocusIndex((prev) => Math.min(focusChunks.length - 1, prev + 1));
          return;
        }
      }

      // 4. Escape: chiude popup attivi
      if (e.key === 'Escape' && activePopupIds.length > 0) {
        e.preventDefault();
        setActivePopupIds([]);
      }
    };

    window.addEventListener('keydown', handleStudyKeyDown);
    return () => window.removeEventListener('keydown', handleStudyKeyDown);
  }, [
    studyMode,
    displayTokens,
    revealedIds,
    ratedWords,
    activePopupIds,
    toggleRevealed,
    handleRateWord,
    isFocusReaderActive,
    safeFocusIndex,
    focusChunks.length,
    setFocusIndex,
    handleRequestRating,
    isStudyRatingOpen,
    isAutoRatingDismissed,
    isSessionCompromised,
    totalObscured,
    totalRevealed,
    settings.hapticFeedback,
    settings.appMode,
    settings.hardcoreMode,
  ]);

  const handleNavigateTab = useCallback((tabIndex: number) => {
    if (onNavigateTab) {
      onNavigateTab(tabIndex);
    }
  }, [onNavigateTab]);

  const handleSetAppState = useCallback((s: string) => {
    if (s === 'home') onClose();
  }, [onClose]);

  const renderStudyText = useCallback(() => {
    if (!localContent) {
      return (
        <p className="text-gray-400 dark:text-gray-600 italic">
          Nessun contenuto da studiare. Torna in modalità Modifica e incolla i tuoi appunti.
        </p>
      );
    }

    if (!manualMode && !autoMode) {
      return (
        <div>
          <p className="text-amber-600 dark:text-amber-400 text-sm mb-4 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Attiva almeno un metodo (Manuale o Auto-Magic) per oscurare le parole.
          </p>
          <div className="whitespace-pre-wrap leading-relaxed">{localContent}</div>
        </div>
      );
    }

    if (isFocusReaderActive && focusChunks.length > 0) {
      const isRuled = Boolean(settings?.paperType && settings.paperType !== 'blank');

      return (
        <div className={isRuled ? 'w-full' : 'flex flex-col h-full min-h-[50vh]'}>
          <div className={isRuled ? 'w-full' : 'flex-1 flex items-center justify-center p-4 sm:p-8'}>
            <div className={isRuled ? 'w-full' : 'w-full max-w-2xl md:max-w-3xl text-xl sm:text-2xl leading-relaxed'}>
              <MarkdownRenderer
                content={focusChunks[safeFocusIndex] || ''}
                idPrefix={`f${safeFocusIndex}-`}
                studyMode={studyMode}
                manualMode={manualMode}
                autoMode={autoMode}
                settings={settings}
                revealedIds={revealedIds}
                toggleRevealed={toggleRevealed}
                setActiveTab={handleNavigateTab}
                setAppState={handleSetAppState}
                setStudyMode={setStudyMode}
                isSessionCompromised={isSessionCompromised}
                keywords={globalKeywords}
                weakWordsFilter={weakWordsFilter}
                onRateWord={handleRateWord}
                activePopupIds={activePopupIds}
                setActivePopupIds={setActivePopupIds}
                ratedWords={ratedWords}
                setRatedWords={setRatedWords}
                floatingXp={floatingXp}
                setFloatingXp={setFloatingXp}
              />
            </div>
          </div>
          <div className="flex items-center justify-between mt-8 pt-4 border-t border-gray-100 dark:border-neutral-800 print:hidden">
            <button
              type="button"
              onClick={() => setFocusIndex(Math.max(0, safeFocusIndex - 1))}
              disabled={safeFocusIndex === 0}
              className="px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-full disabled:opacity-50 text-sm font-medium hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              Indietro
            </button>
            <span className="text-sm font-medium text-gray-500">
              {safeFocusIndex + 1} / {focusChunks.length}
            </span>
            <button
              type="button"
              onClick={() => setFocusIndex(Math.min(focusChunks.length - 1, safeFocusIndex + 1))}
              disabled={safeFocusIndex === focusChunks.length - 1}
              className="px-4 py-2 bg-accent text-white rounded-full disabled:opacity-50 text-sm font-medium shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
            >
              Avanti
            </button>
          </div>
        </div>
      );
    }

    return (
      <MarkdownRenderer
        content={localContent}
        studyMode={studyMode}
        manualMode={manualMode}
        autoMode={autoMode}
        settings={settings}
        revealedIds={revealedIds}
        toggleRevealed={toggleRevealed}
        setActiveTab={handleNavigateTab}
        setAppState={handleSetAppState}
        setStudyMode={setStudyMode}
        isSessionCompromised={isSessionCompromised}
        keywords={globalKeywords}
        weakWordsFilter={weakWordsFilter}
        onRateWord={handleRateWord}
        activePopupIds={activePopupIds}
        setActivePopupIds={setActivePopupIds}
        ratedWords={ratedWords}
        setRatedWords={setRatedWords}
        floatingXp={floatingXp}
        setFloatingXp={setFloatingXp}
      />
    );
  }, [
    localContent,
    manualMode,
    autoMode,
    isFocusReaderActive,
    focusChunks,
    safeFocusIndex,
    settings,
    studyMode,
    revealedIds,
    toggleRevealed,
    handleNavigateTab,
    handleSetAppState,
    isSessionCompromised,
    globalKeywords,
    weakWordsFilter,
    handleRateWord,
    activePopupIds,
    ratedWords,
    floatingXp,
    setFocusIndex,
  ]);

  const effectiveWeakCount = focusWeakWordsMode && frozenWeakWords
    ? frozenWeakWords.length
    : weakWords.length;

  return {
    studyMode,
    setStudyMode,
    manualMode,
    setManualMode,
    autoMode,
    setAutoMode,
    focusWeakWordsMode,
    setFocusWeakWordsMode,
    handleToggleWeakWords,
    weakWordsCount: effectiveWeakCount,
    isStudyRatingOpen,
    setIsStudyRatingOpen,
    isAutoRatingDismissed,
    setIsAutoRatingDismissed,
    handleRequestRating,
    handleDismissRating,
    revealedIds,
    setRevealedIds,
    ratedWords,
    setRatedWords,
    activePopupIds,
    setActivePopupIds,
    floatingXp,
    setFloatingXp,
    isSessionCompromised,
    setIsSessionCompromised,
    globalKeywords,
    displayTokens,
    totalObscured,
    totalRevealed,
    handleToggleStudyMode,
    handleToggleManual,
    handleToggleAuto,
    toggleRevealed,
    handleRevealAll,
    handleResetReveal,
    handleRateWord,
    renderStudyText,
  };
}
