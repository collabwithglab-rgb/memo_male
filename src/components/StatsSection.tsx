'use client';

import React, { useState, useMemo, useRef, useEffect, memo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, TrendingUp, BookOpen, Map as MapIcon, ArrowDown, ArrowUp, Star, Flame, Trophy } from 'lucide-react';
import { useSettingsStore, type BadgeConfig } from '@/store/settingsStore';
import { useShallow } from 'zustand/react/shallow';
import { useNotesList, useNotesCategories, type Note } from '@/hooks/useNotes';
import { getLevelFromXp, getLevelProgress, getXpForLevel, calculateEffectiveStreak } from '@/utils/xpUtils';
import { REWARDS, type Reward } from '@/utils/rewardsUtils';
import { getBiome } from '@/utils/biomesUtils';
import { LevelBadge } from './ui/LevelBadge';
import { GamifiedInsights } from './GamifiedInsights';
import { LevelSerpentNode } from './stats/LevelSerpentNode';
import { StudyHubSection } from './stats/StudyHubSection';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

// Pattern topografico SVG locale (zero richieste esterne, 100% offline e CSP-safe)
const TOPOGRAPHY_BG_DATA_URI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cg fill='none' stroke='%2364748b' stroke-width='1'%3E%3Cpath d='M0 40 Q40 10 80 40 T160 40'/%3E%3Cpath d='M0 80 Q40 50 80 80 T160 80'/%3E%3Cpath d='M0 120 Q40 90 80 120 T160 120'/%3E%3Ccircle cx='40' cy='40' r='16'/%3E%3Ccircle cx='120' cy='110' r='22'/%3E%3C/g%3E%3C/svg%3E\")";

type StatsType = {
  totalAnswers: number;
  globalAccuracy: number;
  bestCategory: { name: string; accuracy: number; color: string } | null;
  worstCategory: { name: string; accuracy: number; color: string } | null;
  hardestNote: { id: string; title: string; accuracy: number; total: number } | null;
};

const TIMELINE_DATA: [number, Reward[]][] = (() => {
  const map = new Map<number, Reward[]>();
  REWARDS.forEach((r) => {
    if (!map.has(r.requiredLevel)) map.set(r.requiredLevel, []);
    map.get(r.requiredLevel)!.push(r);
  });
  return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
})();

export interface StatsSectionProps {
  onOpenNote?: (note: Note, startInStudyMode?: boolean, focusWeakWords?: boolean) => void;
  onStartStudyQueue?: (noteIds: string[], focusWeakWords?: boolean) => void;
}

export const StatsSection = memo(function StatsSection({
  onOpenNote,
  onStartStudyQueue,
}: StatsSectionProps) {
  const settings = useSettingsStore(
    useShallow((s) => ({
      globalXp: s.globalXp,
      badgeConfig: s.badgeConfig,
      setBadgeConfig: s.setBadgeConfig,
      currentStreak: s.currentStreak,
      lastStudyDate: s.lastStudyDate,
      bestStreak: s.bestStreak,
    }))
  );
  const notes = useNotesList();
  const categories = useNotesCategories();

  const currentLevel = getLevelFromXp(settings.globalXp);
  const [previewConfig, setPreviewConfig] = useState<BadgeConfig | undefined>(undefined);
  const currentTargetRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll preciso con getBoundingClientRect() (robusto indipendentemente da offsetParent)
  useEffect(() => {
    try {
      const hasScrolledBefore =
        typeof window !== 'undefined' &&
        localStorage.getItem('memo_cammino_first_scroll_completed');
      if (!hasScrolledBefore) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('memo_cammino_first_scroll_completed', 'true');
        }
        const timer = setTimeout(() => {
          if (currentTargetRef.current && scrollContainerRef.current) {
            currentTargetRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 450);
        return () => clearTimeout(timer);
      }

      const timer = setTimeout(() => {
        const container = scrollContainerRef.current;
        const target = currentTargetRef.current;
        if (!container || !target) return;
        const containerRect = container.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const relativeTop = targetRect.top - containerRect.top + container.scrollTop;
        const centeredTop = relativeTop - container.clientHeight / 2 + targetRect.height / 2;
        container.scrollTop = Math.max(0, centeredTop);
      }, 150);
      return () => clearTimeout(timer);
    } catch {
      // Fallback sicuro se localStorage non è accessibile
    }
  }, []);

  // Resetta la preview del Camerino quando si tocca fuori da una card ricompensa (es. su mobile)
  useEffect(() => {
    if (!previewConfig) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-reward-card="true"]')) {
        setPreviewConfig(undefined);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [previewConfig]);

  const handleEquip = useCallback(
    (reward: Reward) => {
      const currentConfig = settings.badgeConfig || {
        color: 'col_amber',
        shape: 'shp_pill',
        icon: 'ico_gamepad',
        effect: 'eff_none',
      };
      settings.setBadgeConfig({ ...currentConfig, [reward.type]: reward.id });
      toast.success('Equipaggiato!', { description: `${reward.name} applicato al tuo badge.` });

      try {
        confetti({
          particleCount: 100,
          spread: 75,
          origin: { y: 0.6 },
          disableForReducedMotion: true,
          colors: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'],
        });
      } catch {}
    },
    [settings]
  );

  const isEquipped = useCallback(
    (reward: Reward) => {
      return Boolean(settings.badgeConfig && settings.badgeConfig[reward.type] === reward.id);
    },
    [settings.badgeConfig]
  );

  const activeNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);

  const stats = useMemo<StatsType>(() => {
    let totalKnows = 0;
    let totalDontKnows = 0;
    const categoryStats: Record<string, { knows: number; dontKnows: number }> = {};
    let hardestNote: { id: string; title: string; accuracy: number; total: number } | null = null;

    activeNotes.forEach((note) => {
      const knows = Number.isFinite(note.studyStats?.knows) ? note.studyStats!.knows : 0;
      const dontKnows = Number.isFinite(note.studyStats?.dontKnows) ? note.studyStats!.dontKnows : 0;
      const total = knows + dontKnows;

      totalKnows += knows;
      totalDontKnows += dontKnows;

      const catKey = note.category || '__uncategorized__';
      if (!categoryStats[catKey]) {
        categoryStats[catKey] = { knows: 0, dontKnows: 0 };
      }
      categoryStats[catKey].knows += knows;
      categoryStats[catKey].dontKnows += dontKnows;

      if (total > 0) {
        const accuracy = knows / total;
        if (
          !hardestNote ||
          accuracy < hardestNote.accuracy ||
          (accuracy === hardestNote.accuracy && total > hardestNote.total)
        ) {
          hardestNote = {
            id: note.id,
            title: note.title || 'Appunto senza titolo',
            accuracy: Math.max(0, Math.min(1, accuracy)),
            total,
          };
        }
      }
    });

    const totalAnswers = totalKnows + totalDontKnows;
    const globalAccuracy =
      totalAnswers > 0 ? Math.max(0, Math.min(100, (totalKnows / totalAnswers) * 100)) : 0;

    const catArray = Object.entries(categoryStats)
      .map(([catId, st]) => {
        const tot = st.knows + st.dontKnows;
        const acc = tot > 0 ? (st.knows / tot) * 100 : 0;
        return { catId, accuracy: Math.max(0, Math.min(100, acc)), total: tot };
      })
      .filter((c) => c.total > 0);

    catArray.sort((a, b) => b.accuracy - a.accuracy);

    const resolveCategoryDisplay = (catId: string) => {
      const found = categories.find((c) => c.id === catId);
      return found ? { name: found.name, color: found.color } : { name: 'Senza Categoria', color: 'zinc' };
    };

    let bestCategory: { name: string; accuracy: number; color: string } | null = null;
    let worstCategory: { name: string; accuracy: number; color: string } | null = null;

    if (catArray.length > 0) {
      const best = catArray[0];
      const bestInfo = resolveCategoryDisplay(best.catId);
      bestCategory = { name: bestInfo.name, accuracy: best.accuracy, color: bestInfo.color };

      if (catArray.length > 1) {
        const worst = catArray[catArray.length - 1];
        const worstInfo = resolveCategoryDisplay(worst.catId);
        worstCategory = { name: worstInfo.name, accuracy: worst.accuracy, color: worstInfo.color };
      }
    }

    return {
      totalAnswers,
      globalAccuracy,
      bestCategory,
      worstCategory,
      hardestNote,
    };
  }, [activeNotes, categories]);

  const { currentXpInLevel, xpNeededForNextLevel, progressPercent } = getLevelProgress(settings.globalXp);
  const effectiveStreak = calculateEffectiveStreak(settings.currentStreak, settings.lastStudyDate);

  const handleClickReward = useCallback(
    (reward: Reward, unlocked: boolean) => {
      setPreviewConfig({ ...settings.badgeConfig, [reward.type]: reward.id } as BadgeConfig);

      if (unlocked) {
        if (!isEquipped(reward)) {
          handleEquip(reward);
        }
      } else {
        toast.info('Item bloccato', {
          description: `Raggiungi il livello ${reward.requiredLevel} per sbloccarlo.`,
        });
      }
    },
    [settings.badgeConfig, isEquipped, handleEquip]
  );

  const handleHoverReward = useCallback(
    (reward: Reward) => {
      setPreviewConfig({ ...settings.badgeConfig, [reward.type]: reward.id } as BadgeConfig);
    },
    [settings.badgeConfig]
  );

  const handleLeaveReward = useCallback(() => {
    setPreviewConfig(undefined);
  }, []);

  return (
    <div className="w-full h-full flex flex-col relative">
      <AnimatePresence mode="wait">
        <motion.div
          key="stats-timeline"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="space-y-6"
        >
          {/* INTESTAZIONE PROFILO */}
          <div className="flex flex-col items-center text-center mb-8">
            <motion.div
              animate={{
                y: [-80, 0, -6, 0, -3, 0, -1, 0, 0],
                rotate: [0, 0, 16, 0, -8, 0, 4, 0, 0],
                opacity: [0, 1, 1, 1, 1, 1, 1, 1, 1],
              }}
              transition={{
                duration: 2.0,
                ease: ['easeIn', 'easeOut', 'easeIn', 'easeOut', 'easeIn', 'easeOut', 'easeIn', 'linear'],
                repeat: Infinity,
                repeatDelay: 4,
                times: [0, 0.15, 0.25, 0.35, 0.43, 0.5, 0.55, 0.6, 1],
              }}
              className="mb-6 shrink-0 origin-bottom"
            >
              <Trophy className="w-12 h-12 text-yellow-500" />
            </motion.div>
            <h2 className="text-2xl font-bold mb-2">Il Tuo Profilo</h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Scopri le tue statistiche, monitora i progressi e sblocca ricompense esclusive.
            </p>
          </div>

          {/* GAMIFICATION ROW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-gray-50 dark:bg-neutral-800/50 p-4 sm:p-5 rounded-xl border border-gray-100 dark:border-neutral-800 flex flex-col justify-between">
              <div>
                <div className="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3 xl:gap-2 mb-4">
                  <LevelBadge />
                  <span className="text-xs font-bold text-accent bg-accent/10 px-2.5 py-1.5 rounded-md self-start xl:self-auto shrink-0">
                    {currentXpInLevel} / {xpNeededForNextLevel} XP
                  </span>
                </div>
                <div className="h-2.5 w-full bg-gray-200 dark:bg-neutral-700 rounded-full overflow-hidden mb-4">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercent}%` }}
                    className="h-full bg-accent"
                  />
                </div>
              </div>
            </div>

            {/* Streaks */}
            <div className="bg-gray-50 dark:bg-neutral-800/50 p-4 sm:p-5 rounded-xl border border-gray-100 dark:border-neutral-800 flex flex-col justify-center gap-4">
              <div className="flex items-center gap-4">
                <motion.div
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                  className="p-3 bg-orange-500/10 rounded-2xl shrink-0 relative"
                >
                  <motion.div
                    animate={{ scale: [1, 1.12, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Flame className="w-7 h-7 text-orange-500" />
                  </motion.div>
                </motion.div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider mb-0.5">
                    Streak Attuale
                  </p>
                  <p className="text-2xl font-black text-gray-900 dark:text-white leading-none">
                    {effectiveStreak} {effectiveStreak === 1 ? 'Giorno' : 'Giorni'}
                  </p>
                </div>
              </div>

              <div className="h-px w-full bg-gray-200 dark:bg-neutral-700/50" />

              <div className="flex items-center gap-4">
                <motion.div
                  initial={{ scale: 0, rotate: 180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.1 }}
                  className="p-3 bg-yellow-500/10 rounded-2xl shrink-0 relative"
                >
                  <motion.div
                    animate={{ rotate: [0, 10, -10, 0], scale: [1, 1.15, 1] }}
                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
                  >
                    <Star className="w-7 h-7 text-yellow-500 fill-yellow-500/20" />
                  </motion.div>
                </motion.div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider mb-0.5">
                    Miglior Streak
                  </p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white leading-none">
                    {settings.bestStreak} {settings.bestStreak === 1 ? 'Giorno' : 'Giorni'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* STATO DELLO STUDIO & RIPASSI */}
          <StudyHubSection onOpenNote={onOpenNote} onStartStudyQueue={onStartStudyQueue} />

          {/* STATS ROW */}
          <div className="bg-gray-50 dark:bg-neutral-800/50 p-4 sm:p-5 rounded-xl border border-gray-100 dark:border-neutral-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.2 }}
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                  >
                    <Target className="w-4 h-4 text-emerald-500" />
                  </motion.div>
                </motion.div>
                <h4 className="font-semibold text-sm">Accuratezza Globale</h4>
              </div>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-black text-gray-900 dark:text-white">
                {stats.totalAnswers > 0 ? stats.globalAccuracy.toFixed(1) : 0}%
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                su {stats.totalAnswers} {stats.totalAnswers === 1 ? 'risposta' : 'risposte'}
              </span>
            </div>
            <div className="h-2 w-full bg-gray-200 dark:bg-neutral-700 rounded-full overflow-hidden mt-3">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stats.totalAnswers > 0 ? stats.globalAccuracy : 0}%` }}
                className="h-full bg-emerald-500"
              />
            </div>
          </div>

          {/* STRENGTHS & WEAKNESSES */}
          {stats.totalAnswers > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stats.bestCategory && (
                <div className="bg-emerald-50 dark:bg-emerald-900/10 p-4 sm:p-5 rounded-xl border border-emerald-100 dark:border-emerald-800/30">
                  <div className="flex items-center gap-2 mb-2 text-emerald-700 dark:text-emerald-400">
                    <motion.div
                      initial={{ y: 15, scale: 0.9, opacity: 0 }}
                      whileInView={{ y: 0, scale: 1, opacity: 1 }}
                      viewport={{ once: true, margin: '-20px' }}
                      transition={{ type: 'spring', stiffness: 150, damping: 18, delay: 0.1 }}
                    >
                      <TrendingUp className="w-4 h-4" />
                    </motion.div>
                    <h4 className="font-semibold text-sm">Il tuo Forte</h4>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white">{stats.bestCategory.name}</p>
                  <p className="text-sm text-emerald-700 dark:text-emerald-400 mt-1">
                    {stats.bestCategory.accuracy.toFixed(1)}% corrette
                  </p>
                </div>
              )}

              {stats.worstCategory && (
                <div className="bg-blue-50 dark:bg-blue-900/10 p-4 sm:p-5 rounded-xl border border-blue-100 dark:border-blue-800/30">
                  <div className="flex items-center gap-2 mb-2 text-blue-700 dark:text-blue-400">
                    <motion.div
                      initial={{ scale: 0.9, y: 15, opacity: 0 }}
                      whileInView={{ scale: 1, y: 0, opacity: 1 }}
                      viewport={{ once: true, margin: '-20px' }}
                      transition={{ type: 'spring', stiffness: 150, damping: 18, delay: 0.2 }}
                    >
                      <Target className="w-4 h-4" />
                    </motion.div>
                    <h4 className="font-semibold text-sm">Prossima Sfida</h4>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white">{stats.worstCategory.name}</p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
                    {stats.worstCategory.accuracy.toFixed(1)}% corrette. Ripassala per consolidarla!
                  </p>
                </div>
              )}
            </div>
          )}

          {/* NOTA PIÙ DIFFICILE — fix accuracy * 100 */}
          {stats.hardestNote &&
            (() => {
              const fullNote = activeNotes.find((n) => n.id === stats.hardestNote!.id);
              const accuracyPct = (stats.hardestNote.accuracy * 100).toFixed(1);
              return (
                <button
                  type="button"
                  onClick={() => fullNote && onOpenNote && onOpenNote(fullNote)}
                  className="w-full text-left bg-amber-50 dark:bg-amber-900/10 p-4 sm:p-5 rounded-xl border border-amber-200 dark:border-amber-800/50 cursor-pointer hover:bg-amber-100 dark:hover:bg-amber-900/30 transition-colors group"
                >
                  <div className="flex items-center gap-2 mb-2 text-amber-700 dark:text-amber-400">
                    <motion.div
                      initial={{ rotate: -10, y: 15, opacity: 0 }}
                      whileInView={{ rotate: 0, y: 0, opacity: 1 }}
                      viewport={{ once: true, margin: '-20px' }}
                      transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.1 }}
                    >
                      <BookOpen className="w-4 h-4 group-hover:scale-110 transition-transform" />
                    </motion.div>
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      L&apos;appunto Più Difficile
                    </h4>
                  </div>
                  <p className="font-bold text-gray-900 dark:text-white truncate">
                    {stats.hardestNote.title}
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                    {accuracyPct}% di precisione (su {stats.hardestNote.total}{' '}
                    {stats.hardestNote.total === 1 ? 'tentativo' : 'tentativi'}). Clicca per
                    ripassarlo!
                  </p>
                </button>
              );
            })()}

          {/* GAMIFIED INSIGHTS */}
          <GamifiedInsights onOpenNote={onOpenNote} />

          {/* TIMELINE CAMMINO DELLA CONOSCENZA */}
          <div
            id="biomes-timeline-section"
            className="relative h-[min(680px,calc(100svh-8rem))] md:h-[min(740px,calc(100svh-5rem))] min-h-[380px] w-full rounded-2xl md:rounded-3xl shadow-sm border border-gray-100 dark:border-neutral-800 overflow-hidden flex flex-col bg-white dark:bg-neutral-900"
          >
            {/* Sfondo topografico SVG locale (zero dipendenze esterne) */}
            <div
              className="absolute inset-0 opacity-[0.06] dark:opacity-[0.08] pointer-events-none"
              style={{ backgroundImage: TOPOGRAPHY_BG_DATA_URI }}
              aria-hidden="true"
            />

            {/* Header & Camerino */}
            <div className="shrink-0 p-4 sm:p-6 border-b border-gray-100 dark:border-neutral-800 flex flex-col items-center bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl z-20 gap-3.5 sm:gap-5 shadow-sm relative">
              {/* Freccia SU (supporta sia mouse che tastiera e.detail === 0) */}
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail === 2) {
                    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  } else {
                    scrollContainerRef.current?.scrollBy({ top: -400, behavior: 'smooth' });
                  }
                }}
                className="absolute top-4 sm:top-6 left-4 sm:left-6 min-w-[40px] min-h-[40px] p-2 sm:p-2.5 flex items-center justify-center bg-gray-100/80 dark:bg-neutral-800/80 text-gray-600 dark:text-gray-300 hover:text-accent hover:bg-white dark:hover:bg-neutral-700 rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer"
                title="Scorri Su (Doppio clic: Inizio)"
                aria-label="Scorri verso l'alto nel cammino della conoscenza"
              >
                <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Freccia GIÙ */}
              <button
                type="button"
                onClick={(e) => {
                  if (e.detail === 2) {
                    scrollContainerRef.current?.scrollTo({
                      top: scrollContainerRef.current.scrollHeight,
                      behavior: 'smooth',
                    });
                  } else {
                    scrollContainerRef.current?.scrollBy({ top: 400, behavior: 'smooth' });
                  }
                }}
                className="absolute top-4 sm:top-6 right-4 sm:right-6 min-w-[40px] min-h-[40px] p-2 sm:p-2.5 flex items-center justify-center bg-gray-100/80 dark:bg-neutral-800/80 text-gray-600 dark:text-gray-300 hover:text-accent hover:bg-white dark:hover:bg-neutral-700 rounded-full shadow-sm hover:shadow-md transition-all cursor-pointer"
                title="Scorri Giù (Doppio clic: Fine)"
                aria-label="Scorri verso il basso nel cammino della conoscenza"
              >
                <ArrowDown className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <div className="text-center px-12 sm:px-16">
                <h2 className="text-lg sm:text-3xl font-bold bg-gradient-to-r from-accent to-purple-500 bg-clip-text text-transparent flex items-center justify-center gap-2 sm:gap-3">
                  <MapIcon className="w-6 h-6 sm:w-8 sm:h-8 text-accent shrink-0" />
                  <span className="leading-tight">Il Cammino della Conoscenza</span>
                </h2>
                <p className="text-xs sm:text-base text-gray-500 dark:text-gray-400 font-medium mt-1">
                  Sblocca personalizzazioni salendo di livello.
                </p>
              </div>

              {/* Camerino Preview */}
              <div className="bg-gray-50/80 dark:bg-neutral-800/80 backdrop-blur-sm p-3 sm:p-5 rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-neutral-700 w-full max-w-md flex flex-row sm:flex-col items-center justify-between sm:justify-center gap-4 shadow-inner transition-all duration-300">
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.1em] sm:tracking-[0.2em] text-gray-500 dark:text-gray-400 flex items-center gap-1 sm:gap-2 shrink-0">
                  <Star className="w-3 h-3 hidden sm:block" /> Camerino{' '}
                  <Star className="w-3 h-3 hidden sm:block" />
                </span>

                <div className="flex flex-col items-center justify-center mr-2 sm:mr-0 min-w-0 flex-1 max-w-full">
                  <div className="flex items-center justify-center h-12 sm:h-14 min-w-0 max-w-full w-full">
                    <LevelBadge
                      overrideConfig={previewConfig || settings.badgeConfig}
                      className="scale-100 sm:scale-125 transition-all duration-300 max-w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Contenitore interno scrollabile della timeline */}
            <div
              ref={scrollContainerRef}
              className="flex-1 overflow-y-auto overflow-x-hidden relative scrollbar-thin overscroll-contain"
              role="region"
              aria-label="Elenco tappe livelli e ricompense"
            >
              <div className="relative px-6 py-6 sm:p-12 z-10">
                <div
                  className="relative w-full max-w-4xl mx-auto pb-12 sm:pb-24 pt-6 sm:pt-8"
                  role="list"
                  aria-label="Tappe dei livelli da 1 a 100"
                >
                  {TIMELINE_DATA.map(([lvl, rewards], idx) => {
                    const unlocked = currentLevel >= lvl;
                    const isCurrentTarget =
                      !unlocked && (idx === 0 || currentLevel >= TIMELINE_DATA[idx - 1][0]);
                    const reqXp = getXpForLevel(lvl);

                    const isLast = idx === TIMELINE_DATA.length - 1;
                    const nextLvl = TIMELINE_DATA[idx + 1]?.[0];
                    const isMilestone = lvl % 5 === 0;

                    const isPathCompleted = nextLvl ? currentLevel >= nextLvl : currentLevel >= lvl;
                    const isPathInProgress = nextLvl
                      ? currentLevel >= lvl && currentLevel < nextLvl
                      : false;

                    const prevLvl = idx === 0 ? 1 : TIMELINE_DATA[idx - 1][0];
                    const prevReqXp = idx === 0 ? 0 : getXpForLevel(prevLvl);
                    const xpSpan = reqXp - prevReqXp;
                    const segmentProgress =
                      xpSpan > 0
                        ? Math.max(0, Math.min(100, ((settings.globalXp - prevReqXp) / xpSpan) * 100))
                        : 100;
                    const biome = getBiome(lvl);

                    return (
                      <LevelSerpentNode
                        key={lvl}
                        lvl={lvl}
                        rewards={rewards}
                        idx={idx}
                        isLast={isLast}
                        unlocked={unlocked}
                        isCurrentTarget={isCurrentTarget}
                        reqXp={reqXp}
                        isMilestone={isMilestone}
                        isPathCompleted={isPathCompleted}
                        isPathInProgress={isPathInProgress}
                        segmentProgress={segmentProgress}
                        biome={biome}
                        currentTargetRef={currentTargetRef}
                        scrollContainerRef={scrollContainerRef}
                        isEquipped={isEquipped}
                        onClickReward={handleClickReward}
                        onHoverReward={handleHoverReward}
                        onLeaveReward={handleLeaveReward}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
});
