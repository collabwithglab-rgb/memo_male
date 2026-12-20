'use client';

import React, { memo, useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDownToLine, Download, Folder, Gamepad2, PenTool, Plus } from 'lucide-react';
import { LevelBadge } from '../ui/LevelBadge';
import { PwaTutorialModal } from './PwaTutorialModal';
import { usePwaInstallState } from '@/hooks/usePwaInstallState';
import { getLevelFromXp, getLevelProgress } from '@/utils/xpUtils';
import { getBiome } from '@/utils/biomesUtils';
import { ICON_MAP, getCategoryTheme } from '@/utils/categories';
import type { Category } from '@/hooks/useNotes';

// Evita di ripetere l'animazione d'ingresso del logo (2,8s) a ogni cambio tab nella stessa sessione
let hasPlayedHeroAnimation = false;

const ROTATING_TITLES = [
  'infallibile', 'veloce', 'potente', 'smart', 'semplice',
  'pratico', 'intuitivo', 'magico', 'geniale', 'utile',
  'gratuito', 'rapido', 'efficace', 'chiaro', 'dinamico',
  'unico', 'immediato', 'fluido', 'innovativo', 'diretto',
  'essenziale', 'sicuro', 'versatile', 'pulito', 'moderno',
  'agile', 'produttivo', 'logico', 'bello', 'tuo',
];

function RotatingTitle({ disabled }: { disabled?: boolean }) {
  const [titleNumber, setTitleNumber] = useState(0);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    const onVisibilityChange = () => setIsHidden(document.hidden);
    setIsHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  useEffect(() => {
    if (disabled || isHidden) return;
    const timeoutId = setTimeout(() => {
      setTitleNumber((prev) => (prev === ROTATING_TITLES.length - 1 ? 0 : prev + 1));
    }, 2500);
    return () => clearTimeout(timeoutId);
  }, [titleNumber, disabled, isHidden]);

  return (
    <motion.div
      layout
      className="home-rotating-title text-gray-500 dark:text-gray-400 text-lg sm:text-xl mt-4 flex items-center justify-center h-10"
    >
      <motion.span layout>Il tuo compagno di studio&nbsp;</motion.span>
      <div className="relative flex items-center justify-center">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={titleNumber}
            layout
            className="font-bold text-accent whitespace-nowrap"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            {ROTATING_TITLES[titleNumber]}
          </motion.span>
        </AnimatePresence>
      </div>
      <motion.span layout>&nbsp;:)</motion.span>
    </motion.div>
  );
}

const PLACEHOLDER_TEXTS = [
  'Scrivi un nuovo appunto...',
  'Matematica 📐',
  'Inglese 🇬🇧',
  'Storia 📜',
  'Scienze 🧬',
  'Informatica 💻',
  'Diritto ⚖️',
  'Fisica ⚛️',
  'Filosofia 🤔',
  'Letteratura 📚',
  'Economia 📈',
];

function TitleInput({
  value,
  onChange,
  onKeyDown,
  onFocus,
  onBlur,
}: {
  value: string;
  onChange: (v: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [currentPlaceholderLength, setCurrentPlaceholderLength] = useState(0);
  const [isDeletingPlaceholder, setIsDeletingPlaceholder] = useState(false);
  const [showCursor, setShowCursor] = useState(true);
  const [isPageHidden, setIsPageHidden] = useState(false);

  const isTimerPaused = value.length > 0 || isPageHidden;

  useEffect(() => {
    const onVis = () => setIsPageHidden(document.hidden);
    setIsPageHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const graphemes = useMemo(() => {
    const text = PLACEHOLDER_TEXTS[placeholderIndex];
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      const segmenter = new Intl.Segmenter('it', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(text)).map((x) => x.segment);
    }
    return Array.from(text);
  }, [placeholderIndex]);

  useEffect(() => {
    if (isTimerPaused) return;
    const cursorInterval = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 500);
    return () => clearInterval(cursorInterval);
  }, [isTimerPaused]);

  useEffect(() => {
    if (isTimerPaused) return;
    let timeoutId: ReturnType<typeof setTimeout>;
    if (isDeletingPlaceholder) {
      if (currentPlaceholderLength > 0) {
        const deleteDelay = Math.random() * 20 + 20;
        timeoutId = setTimeout(() => {
          setCurrentPlaceholderLength((prev) => prev - 1);
        }, deleteDelay);
      } else {
        setIsDeletingPlaceholder(false);
        setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDER_TEXTS.length);
      }
    } else if (currentPlaceholderLength < graphemes.length) {
      let typeDelay = Math.random() * 80 + 50;
      if (Math.random() < 0.15) {
        typeDelay += Math.random() * 150;
      }
      timeoutId = setTimeout(() => {
        setCurrentPlaceholderLength((prev) => prev + 1);
      }, typeDelay);
    } else {
      timeoutId = setTimeout(() => {
        setIsDeletingPlaceholder(true);
      }, 4500);
    }
    return () => clearTimeout(timeoutId);
  }, [currentPlaceholderLength, isDeletingPlaceholder, graphemes, isTimerPaused]);

  const currentPlaceholder = graphemes.slice(0, currentPlaceholderLength).join('');

  return (
    <input
      id="note-title-input"
      type="text"
      aria-label="Titolo nuovo appunto"
      placeholder={`${currentPlaceholder}${showCursor ? '|' : ''}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onFocus={onFocus}
      onBlur={onBlur}
      className="flex-1 min-w-0 text-base sm:text-lg font-medium bg-transparent border-none placeholder-gray-400 dark:placeholder-neutral-500 placeholder:opacity-60 outline-none !outline-none focus:outline-none focus:ring-0 focus-visible:!outline-none focus-visible:!ring-0 no-focus-ring px-0 shadow-none ring-0"
      style={{ outline: 'none', boxShadow: 'none' }}
    />
  );
}

export interface HomeHeaderProps {
  globalXp: number;
  desktopLayout?: 'sidebar' | 'classic';
  layoutDensity?: 'compact' | 'relaxed';
  notesCount: number;
  categories: Category[];
  onStartNewNote: (title: string, category: string) => void;
  onOpenCreateCategoryModal: () => void;
  onImportFile: (file: File) => void | Promise<void>;
}

export const HomeHeader = memo(function HomeHeader({
  globalXp,
  desktopLayout = 'classic',
  layoutDensity = 'relaxed',
  notesCount,
  categories,
  onStartNewNote,
  onOpenCreateCategoryModal,
  onImportFile,
}: HomeHeaderProps) {
  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isActionMenuOpen, setIsActionMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showXp, setShowXp] = useState(false);
  const [isPwaTutorialOpen, setIsPwaTutorialOpen] = useState(false);
  const [animateHero] = useState(() => !hasPlayedHeroAnimation);

  const { isInstalled, isVisible, canPromptInstall, platform, triggerNativeInstall } =
    usePwaInstallState();
  const xpTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionMenuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    hasPlayedHeroAnimation = true;
  }, []);

  const handleClosePwaTutorial = useCallback(() => {
    setIsPwaTutorialOpen(false);
  }, []);

  const handlePwaButtonClick = useCallback(async () => {
    if (canPromptInstall) {
      const installed = await triggerNativeInstall();
      if (installed) return;
    }
    setIsPwaTutorialOpen(true);
  }, [canPromptInstall, triggerNativeInstall]);

  // Chiusura menu + con Escape o click esterno
  useEffect(() => {
    if (!isActionMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsActionMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActionMenuOpen]);

  const currentLevel = getLevelFromXp(globalXp);
  const { currentXpInLevel, xpNeededForNextLevel, progressPercent } = getLevelProgress(globalXp);
  const currentBiome = getBiome(currentLevel);

  useEffect(() => {
    return () => {
      if (xpTimeoutRef.current) clearTimeout(xpTimeoutRef.current);
    };
  }, []);

  const handleXpMouseEnter = () => {
    if (xpTimeoutRef.current) clearTimeout(xpTimeoutRef.current);
    setShowXp(true);
  };

  const handleXpMouseLeave = () => {
    if (xpTimeoutRef.current) clearTimeout(xpTimeoutRef.current);
    setShowXp(false);
  };

  const handleXpClick = () => {
    setShowXp(true);
    if (xpTimeoutRef.current) clearTimeout(xpTimeoutRef.current);
    xpTimeoutRef.current = setTimeout(() => {
      setShowXp(false);
    }, 3000);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    for (const file of files) {
      await onImportFile(file);
    }
  };

  const nonTutorialCategories = useMemo(
    () => categories.filter((c) => c.id !== 'tutorial'),
    [categories]
  );

  // In modalità desktop sidebar l'input è vicino al bordo superiore: mostra le pillole SOTTO per evitare clipping
  const categoryPillsPositionClass =
    desktopLayout === 'sidebar'
      ? 'bottom-[calc(100%+1rem)] md:bottom-auto md:top-[calc(100%+0.75rem)]'
      : 'bottom-[calc(100%+1rem)]';

  return (
    <div className={`home-header-root ${notesCount === 0 ? 'pt-2 sm:pt-8 md:pt-16 shrink-0' : 'pt-2 sm:pt-4 shrink-0'}`}>
      {/* Intestazione Principale e Logo dinamico */}
      <div
        className={`home-header-hero text-center mb-10 mt-4 flex flex-col items-center ${
          desktopLayout === 'sidebar' ? 'md:hidden' : ''
        }`}
      >
        <h1 className="home-logo-title text-5xl sm:text-7xl md:text-[8rem] font-bold tracking-tight flex items-baseline justify-center drop-shadow-sm overflow-visible">
          <motion.div
            layout
            initial={animateHero ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut' }}
            className="text-gray-900 dark:text-white z-10"
          >
            Memo
          </motion.div>
          <motion.div
            initial={animateHero ? { width: 0 } : false}
            animate={{ width: 'auto' }}
            transition={{ duration: 1.4, delay: animateHero ? 0.9 : 0, ease: [0.4, 0, 0.2, 1] }}
            className="inline-flex items-baseline whitespace-nowrap overflow-visible"
          >
            <motion.span
              initial={animateHero ? { opacity: 0, clipPath: 'inset(-50% 100% -50% -50%)' } : false}
              animate={{ opacity: 1, clipPath: 'inset(-50% -50% -50% -50%)' }}
              transition={{
                opacity: { duration: 0.01, delay: animateHero ? 0.9 : 0 },
                clipPath: { duration: 1.4, delay: animateHero ? 0.9 : 0, ease: [0.4, 0, 0.2, 1] },
              }}
              className="shrink-0 min-w-max text-accent font-cursive tracking-normal font-normal pl-[0.25em] pr-[0.15em] leading-relaxed"
            >
              Male
            </motion.span>
          </motion.div>
        </h1>
        <RotatingTitle disabled={desktopLayout === 'sidebar'} />

        {/* Contenitore Livello e Pulsante PWA integrati nel flusso (nessun clipping a 320px) */}
        <div className="relative inline-flex items-center justify-center flex-wrap gap-2.5 mt-6 max-w-full">
          {/* Badge Livello & Popover XP */}
          <button
            type="button"
            aria-label={`Livello ${currentLevel}, ${globalXp} XP totali. Visualizza progresso`}
            className="home-level-badge-btn flex flex-col items-center cursor-pointer outline-none relative z-30 bg-transparent border-0 p-0"
            onMouseEnter={handleXpMouseEnter}
            onMouseLeave={handleXpMouseLeave}
            onClick={handleXpClick}
          >
            <LevelBadge
              asDecorative
              className={`transition-all duration-300 ${showXp ? 'scale-105' : 'scale-100'}`}
            />

            <div
              className={`absolute top-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 w-[220px] bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-gray-200/50 dark:border-neutral-700/50 shadow-xl shadow-black/5 dark:shadow-black/20 rounded-xl p-3 transition-all duration-300 ease-out origin-top ${
                showXp
                  ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'
              }`}
            >
              <div className="flex flex-col items-center gap-2">
                <div className="w-full bg-gray-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden shadow-inner">
                  <div
                    className={`h-full bg-gradient-to-r ${currentBiome.gradient} transition-all duration-1000 ease-out ${currentBiome.shadow}`}
                    style={{ width: `${Math.max(3, progressPercent)}%` }}
                  />
                </div>
                <div className="flex justify-between w-full items-center px-1">
                  <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wider">
                    {globalXp} <span className="hidden sm:inline">XP Totali</span>
                    <span className="sm:hidden">XP</span>
                  </span>
                  <span
                    className={`text-[10px] font-bold bg-clip-text text-transparent bg-gradient-to-r ${currentBiome.textGradient} uppercase tracking-wider`}
                  >
                    {xpNeededForNextLevel - currentXpInLevel} XP al Lvl {currentLevel + 1}
                  </span>
                </div>
              </div>
            </div>
          </button>

          {/* Pulsante Installa App nel flusso flex */}
          <AnimatePresence>
            {!isInstalled && isVisible && (
              <motion.div
                key="pwa-install-hint"
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.25 } }}
                transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                className="relative z-30 flex items-center"
              >
                <motion.button
                  type="button"
                  onClick={handlePwaButtonClick}
                  aria-label="Installa Memo Male come app"
                  title="Installa come app"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.94 }}
                  className="relative w-9 h-9 rounded-full flex items-center justify-center bg-amber-500/10 dark:bg-amber-400/15 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-300/70 dark:border-amber-500/40 shadow-sm shadow-amber-500/10 backdrop-blur-md cursor-pointer transition-colors group"
                >
                  <ArrowDownToLine className="w-4 h-4" />
                  <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[calc(100%+6px)] px-2 py-0.5 rounded-md bg-gray-900/90 text-white dark:bg-neutral-800 dark:text-neutral-200 text-[10px] font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                    Installa App
                  </span>
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input Nuovo Appunto con Pillole Categorie Fluttuanti */}
      <div className="relative">
        {/* Soundwave listening light aura behind the capsule */}
        <AnimatePresence>
          {isInputFocused && (
            <>
              <motion.div
                key="soundwave-ripple"
                initial={{ opacity: 0.8, scale: 0.98 }}
                animate={{ opacity: 0, scale: 1.05 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="absolute -inset-1 rounded-[1.5rem] border-2 border-accent/40 pointer-events-none -z-10"
              />
              <motion.div
                key="soundwave-ambient"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute -inset-1 rounded-[1.5rem] bg-accent/20 blur-md pointer-events-none -z-10 animate-soundwave-ambient"
              />
              <motion.div
                key="soundwave-pulse"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute -inset-2.5 rounded-[1.6rem] bg-accent/15 blur-xl pointer-events-none -z-20 animate-soundwave-pulse"
              />
            </>
          )}
        </AnimatePresence>

        <motion.div
          animate={isInputFocused ? { scale: [1, 1.01, 1] } : { scale: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={`bg-background border rounded-[1.3rem] p-1 shadow-sm relative transition-colors duration-300 ${
            isInputFocused
              ? 'animate-listening-glow border-accent/70'
              : 'animate-glow-border border-gray-200/90 dark:border-neutral-800'
          } ${isDragging ? 'ring-4 ring-accent/20' : ''}`}
        >
          <AnimatePresence>
            {title.trim().length > 0 && nonTutorialCategories.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.96 }}
                className={`absolute ${categoryPillsPositionClass} left-0 right-0 flex justify-center pointer-events-none z-50`}
              >
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar max-w-full px-4 py-2 pointer-events-auto items-center">
                  {nonTutorialCategories.map((cat) => {
                    const colTheme = getCategoryTheme(cat.color);
                    const IconComp = ICON_MAP[cat.icon] || ICON_MAP.Folder;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          onStartNewNote(title.trim(), cat.id);
                          setTitle('');
                        }}
                        className={`shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-bold shadow-lg shadow-black/10 flex items-center gap-1.5 hover:scale-105 hover:-translate-y-0.5 active:scale-95 transition-all ${colTheme.bg} text-white border border-white/20 cursor-pointer`}
                      >
                        <IconComp className="w-4 h-4" />
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={(e) => {
              const target = e.target as HTMLElement;
              if (target.tagName !== 'BUTTON' && !target.closest('button')) {
                document.getElementById('note-title-input')?.focus();
              }
            }}
            className={`home-input-card bg-white dark:bg-neutral-900 ${
              layoutDensity === 'compact' ? 'p-2' : 'p-2 sm:p-3'
            } rounded-xl transition-all flex items-center gap-2 relative cursor-text`}
          >
            {isDragging && (
              <div className="absolute inset-0 z-10 pointer-events-none bg-accent/5 backdrop-blur-[2px] rounded-2xl flex items-center justify-center border-2 border-dashed border-accent">
                <span className="text-accent font-medium bg-white dark:bg-neutral-900 px-4 py-2 rounded-full shadow-sm flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Rilascia i file per importare
                </span>
              </div>
            )}

            <div className="flex items-center flex-1 min-w-0 px-2 pl-4">
              <TitleInput
                value={title}
                onChange={setTitle}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && title.trim()) {
                    onStartNewNote(title.trim(), selectedCategory);
                    setTitle('');
                  }
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 overflow-visible shrink-0">
              <div className="relative" ref={actionMenuContainerRef}>
                {(() => {
                  const catObj = categories.find((c) => c.id === selectedCategory);
                  const colTheme = catObj ? getCategoryTheme(catObj.color) : null;
                  return (
                    <button
                      type="button"
                      aria-label={title.trim() ? 'Crea nuovo appunto' : 'Opzioni creazione e importazione'}
                      aria-expanded={isActionMenuOpen}
                      aria-haspopup="menu"
                      onClick={() => {
                        if (title.trim()) {
                          onStartNewNote(title.trim(), selectedCategory);
                          setTitle('');
                        } else {
                          setIsActionMenuOpen((prev) => !prev);
                        }
                      }}
                      className={`home-input-btn shrink-0 w-11 h-11 flex items-center justify-center text-white rounded-full font-semibold hover:opacity-90 active:scale-[0.98] transition-all duration-200 shadow-sm border border-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        colTheme ? colTheme.bg : 'bg-accent shadow-accent/20'
                      }`}
                    >
                      <Plus className={`w-5 h-5 transition-transform duration-300 ${isActionMenuOpen ? 'rotate-45' : ''}`} />
                    </button>
                  );
                })()}

                <AnimatePresence>
                  {isActionMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsActionMenuOpen(false);
                        }}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.95 }}
                        onClick={(e) => e.stopPropagation()}
                        className="home-action-menu absolute right-0 top-[calc(100%+1.25rem)] w-72 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-gray-200/50 dark:border-white/10 shadow-2xl rounded-2xl z-50 p-3.5 overflow-hidden flex flex-col gap-3"
                      >
                        <div>
                          <p className="text-xs text-gray-500 dark:text-neutral-400 mb-2 px-1 font-medium">
                            Categoria predefinita
                          </p>
                          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto modal-scrollbar pb-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setIsActionMenuOpen(false);
                                onOpenCreateCategoryModal();
                              }}
                              className="px-2.5 py-1.5 rounded-full flex items-center gap-1 text-xs font-medium shrink-0 border border-dashed border-gray-300 dark:border-neutral-700 hover:border-gray-400 dark:hover:border-neutral-500 text-gray-600 dark:text-neutral-300 transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Nuova</span>
                            </button>
                            {nonTutorialCategories.map((cat) => {
                              const colTheme = getCategoryTheme(cat.color);
                              const isSelected = selectedCategory === cat.id;
                              const IconComp = ICON_MAP[cat.icon] || ICON_MAP.Folder;
                              return (
                                <button
                                  key={cat.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => setSelectedCategory(isSelected ? '' : cat.id)}
                                  className={`px-2.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-medium shrink-0 border-2 transition-all cursor-pointer ${
                                    isSelected
                                      ? 'border-gray-900 dark:border-white shadow-sm'
                                      : 'border-transparent opacity-85 hover:opacity-100'
                                  } ${colTheme.bg_soft} ${colTheme.text}`}
                                >
                                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                                  <span className="max-w-[110px] truncate">{cat.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="h-px bg-gray-100 dark:bg-neutral-800 w-full" />

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsActionMenuOpen(false);
                              if (title.trim()) {
                                onStartNewNote(title.trim(), selectedCategory);
                                setTitle('');
                              } else {
                                document.getElementById('note-title-input')?.focus();
                              }
                            }}
                            className="flex-1 flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-accent/10 dark:bg-accent/20 text-accent hover:bg-accent hover:text-white transition-all font-medium text-xs cursor-pointer"
                          >
                            <PenTool className="w-5 h-5" />
                            Crea Appunto
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setIsActionMenuOpen(false);
                              document.getElementById('home-import-input-main')?.click();
                            }}
                            className="flex-1 flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-gray-50 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 hover:bg-gray-100 dark:hover:bg-neutral-700 transition-all font-medium text-xs cursor-pointer"
                          >
                            <Download className="w-5 h-5" />
                            Importa
                          </button>
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Onboarding per nuovi utenti (zero note) */}
      {notesCount === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="home-onboarding-grid mt-16 sm:mt-24 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 px-4"
        >
          <div className="flex flex-col items-center text-center">
            <div className="home-onboarding-icon w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-500 mb-4 shadow-sm border border-blue-200 dark:border-blue-800/50">
              <PenTool className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-neutral-200 mb-1.5">Crea Appunti</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400 leading-relaxed">
              Scrivi, formatta e struttura i tuoi riassunti in modo semplice e veloce.
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="home-onboarding-icon w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-500 mb-4 shadow-sm border border-emerald-200 dark:border-emerald-800/50">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-neutral-200 mb-1.5">Studia Attivamente</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400 leading-relaxed">
              Nascondi le parole chiave con un clic e metti subito alla prova la tua memoria.
            </p>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="home-onboarding-icon w-14 h-14 rounded-2xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-500 mb-4 shadow-sm border border-purple-200 dark:border-purple-800/50">
              <Folder className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-gray-900 dark:text-neutral-200 mb-1.5">Organizza Tutto</h3>
            <p className="text-sm text-gray-500 dark:text-neutral-400 leading-relaxed">
              Usa categorie colorate e tag intelligenti per trovare sempre ciò che cerchi.
            </p>
          </div>
        </motion.div>
      )}

      {/* Modal Guida Installazione PWA */}
      <PwaTutorialModal
        isOpen={isPwaTutorialOpen}
        onClose={handleClosePwaTutorial}
        canPromptInstall={canPromptInstall}
        platform={platform}
        onTriggerNativeInstall={triggerNativeInstall}
      />
    </div>
  );
});
