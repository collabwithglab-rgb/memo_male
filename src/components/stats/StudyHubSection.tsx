'use client';

import React, { useState, useMemo, memo, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Zap,
  Target,
  Flame,
  Clock,
  CheckCircle2,
  Sparkles,
  BookOpen,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useNotesList, useNotesCategories, type Note } from '@/hooks/useNotes';
import {
  getDueNotes,
  getWeakNotes,
  getNewNotesToLearn,
  getSrsStatusInfo,
  getSrsStage,
  getNoteWeakCount,
} from '@/utils/srsUtils';
import { ICON_MAP, getCategoryTheme } from '@/utils/categories';
import { toast } from 'sonner';

export interface StudyHubSectionProps {
  onOpenNote?: (note: Note, startInStudyMode?: boolean, focusWeakWords?: boolean) => void;
  onStartStudyQueue?: (noteIds: string[], focusWeakWords?: boolean) => void;
}

type FilterTab = 'attention' | 'weak' | 'due' | 'new' | 'consolidated';

function formatTimeAgo(timestamp: number | undefined, now: number): string {
  if (!timestamp || timestamp === 0) return 'Mai ripassato';
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return 'Adesso';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m fa`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h fa`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days === 1 ? '1 giorno' : `${days}g`} fa`;
  const months = Math.floor(days / 30);
  return `${months === 1 ? '1 mese' : `${months} mesi`} fa`;
}

export const StudyHubSection = memo(function StudyHubSection({
  onOpenNote,
  onStartStudyQueue,
}: StudyHubSectionProps) {
  const notes = useNotesList();
  const categories = useNotesCategories();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('attention');
  const [showAllNotes, setShowAllNotes] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const activeNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);

  const weakNotes = useMemo(() => getWeakNotes(activeNotes), [activeNotes]);
  const dueNotes = useMemo(() => getDueNotes(activeNotes), [activeNotes]);
  const newNotes = useMemo(() => getNewNotesToLearn(activeNotes), [activeNotes]);

  const totalWeakWords = useMemo(
    () => weakNotes.reduce((acc, note) => acc + getNoteWeakCount(note), 0),
    [weakNotes]
  );

  const consolidatedNotes = useMemo(() => {
    const dueIds = new Set(dueNotes.map((n) => n.id));
    const weakIds = new Set(weakNotes.map((n) => n.id));
    const newIds = new Set(newNotes.map((n) => n.id));
    return activeNotes.filter((n) => !dueIds.has(n.id) && !weakIds.has(n.id) && !newIds.has(n.id));
  }, [activeNotes, dueNotes, weakNotes, newNotes]);

  const { readinessScore, retentionLevel } = useMemo(() => {
    if (activeNotes.length === 0) {
      return {
        readinessScore: 100,
        retentionLevel: {
          label: 'Nessun appunto',
          color: 'text-gray-500 dark:text-gray-400',
          bg: 'bg-gray-400',
          badgeBg:
            'bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-neutral-700',
        },
      };
    }

    let totalScore = 0;

    activeNotes.forEach((note) => {
      const weakCount = getNoteWeakCount(note);
      if (weakCount > 0) {
        totalScore += Math.max(20, 100 - weakCount * 20);
      } else if (note.srs && typeof note.srs.nextReviewDate === 'number' && note.srs.repetition > 0) {
        const diffDays = Math.round((now - note.srs.nextReviewDate) / (24 * 60 * 60 * 1000));
        if (diffDays > 0) {
          totalScore += Math.max(30, 75 - diffDays * 8);
        } else if (diffDays === 0) {
          totalScore += 75;
        } else {
          const stage = getSrsStage(note.srs);
          totalScore += stage === 'master' ? 98 : 88;
        }
      } else {
        totalScore += 55;
      }
    });

    const score = Math.round(totalScore / activeNotes.length);

    let level = {
      label: 'Critico 🔥',
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-500',
      badgeBg:
        'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/50',
    };

    if (score >= 85) {
      level = {
        label: 'Eccellente 🧠',
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-500',
        badgeBg:
          'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/50',
      };
    } else if (score >= 70) {
      level = {
        label: 'Buono 👍',
        color: 'text-sky-600 dark:text-sky-400',
        bg: 'bg-sky-500',
        badgeBg:
          'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-900/50',
      };
    } else if (score >= 50) {
      level = {
        label: 'Da Rinforzare ⚠️',
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-500',
        badgeBg:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900/50',
      };
    }

    return { readinessScore: score, retentionLevel: level };
  }, [activeNotes, now]);

  const hasPriorityNotes = weakNotes.length > 0 || dueNotes.length > 0 || newNotes.length > 0;

  const filteredNotes = useMemo(() => {
    switch (activeFilter) {
      case 'weak':
        return weakNotes;
      case 'due':
        return dueNotes;
      case 'new':
        return newNotes;
      case 'consolidated':
        return consolidatedNotes;
      case 'attention':
      default: {
        const setIds = new Set<string>();
        const list: Note[] = [];

        weakNotes.forEach((n) => {
          if (!setIds.has(n.id)) {
            setIds.add(n.id);
            list.push(n);
          }
        });
        dueNotes.forEach((n) => {
          if (!setIds.has(n.id)) {
            setIds.add(n.id);
            list.push(n);
          }
        });
        newNotes.forEach((n) => {
          if (!setIds.has(n.id)) {
            setIds.add(n.id);
            list.push(n);
          }
        });

        if (list.length === 0) return consolidatedNotes;
        return list;
      }
    }
  }, [activeFilter, weakNotes, dueNotes, newNotes, consolidatedNotes]);

  const visibleNotes = useMemo(() => {
    if (showAllNotes || filteredNotes.length <= 4) return filteredNotes;
    return filteredNotes.slice(0, 4);
  }, [filteredNotes, showAllNotes]);

  // Include newNotes.length nel conteggio della coda coerente con handleStartCompleteQueue
  const queueCount = dueNotes.length || weakNotes.length || newNotes.length || activeNotes.length;

  const handleStartCompleteQueue = useCallback(() => {
    if (!onStartStudyQueue && !onOpenNote) return;

    if (dueNotes.length > 0) {
      const ids = dueNotes.map((n) => n.id);
      if (onStartStudyQueue) onStartStudyQueue(ids, false);
      else if (onOpenNote) onOpenNote(dueNotes[0], true, false);
      toast.success(`Coda avviata: ${ids.length} in scadenza oggi!`);
      return;
    }

    if (weakNotes.length > 0) {
      const ids = weakNotes.map((n) => n.id);
      if (onStartStudyQueue) onStartStudyQueue(ids, true);
      else if (onOpenNote) onOpenNote(weakNotes[0], true, true);
      toast.info(`Nessuna scadenza. Focus sui ${ids.length} appunti con errori.`);
      return;
    }

    if (newNotes.length > 0) {
      const ids = newNotes.map((n) => n.id);
      if (onStartStudyQueue) onStartStudyQueue(ids, false);
      else if (onOpenNote) onOpenNote(newNotes[0], true, false);
      toast.info(`Avvio studio dei ${ids.length} nuovi appunti.`);
      return;
    }

    if (activeNotes.length > 0) {
      const ids = activeNotes.map((n) => n.id);
      if (onStartStudyQueue) onStartStudyQueue(ids, false);
      else if (onOpenNote) onOpenNote(activeNotes[0], true, false);
      toast.success('Tutti gli appunti sono in pari! Avvio ripasso libero.');
      return;
    }

    toast.info('Nessun appunto disponibile per lo studio.');
  }, [dueNotes, weakNotes, newNotes, activeNotes, onStartStudyQueue, onOpenNote]);

  const handleStartWeakQueue = useCallback(() => {
    if (weakNotes.length === 0) {
      toast.success('Nessun errore registrato! Sei in pari.');
      return;
    }

    if (onStartStudyQueue) {
      onStartStudyQueue(
        weakNotes.map((n) => n.id),
        true
      );
      toast.success(`Active Recall avviato: focus su ${totalWeakWords} punti deboli!`);
    } else if (onOpenNote) {
      onOpenNote(weakNotes[0], true, true);
      toast.success('Active Recall avviato: focus sui punti deboli!');
    }
  }, [weakNotes, totalWeakWords, onStartStudyQueue, onOpenNote]);

  const listHeading =
    activeFilter === 'weak'
      ? 'Appunti da Correggere'
      : activeFilter === 'due'
      ? 'Appunti in Scadenza Oggi'
      : activeFilter === 'new'
      ? 'Appunti da Iniziare'
      : activeFilter === 'consolidated'
      ? 'Appunti Consolidati'
      : hasPriorityNotes
      ? 'Appunti con Priorità di Studio'
      : 'Appunti Consolidati (Tutti in Pari)';

  return (
    <div
      id="study-hub-section"
      className="bg-gray-50 dark:bg-neutral-800/50 p-4 sm:p-5 rounded-xl border border-gray-100 dark:border-neutral-800 space-y-4"
    >
      {/* HEADER DELLA CARD */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15 }}
            className="p-2 bg-accent/10 rounded-xl text-accent shrink-0"
          >
            <Zap className="w-4 h-4 fill-accent/20" />
          </motion.div>
          <div>
            <h4 className="font-semibold text-sm text-gray-900 dark:text-white">
              Stato dello Studio &amp; Ripassi
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Spaced Repetition SM-2 &amp; Active Recall
            </p>
          </div>
        </div>

        {/* Tasti Azione Rapida con flex-wrap sicuro su schermi stretti */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {weakNotes.length > 0 && (
            <button
              type="button"
              onClick={handleStartWeakQueue}
              className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200/50 dark:border-rose-900/40 text-xs font-bold transition-all active:scale-95 cursor-pointer"
              title="Avvia Active Recall mirato sulle parole deboli"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Errori ({totalWeakWords})</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleStartCompleteQueue}
            disabled={activeNotes.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-accent hover:bg-accent/90 text-white text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Avvia Coda ({queueCount})</span>
          </button>
        </div>
      </div>

      {/* INDICE DI PRONTEZZA & RITENZIONE */}
      <div className="pt-1">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-2">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-gray-900 dark:text-white leading-none">
              {readinessScore}%
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              ritenzione stimata su {activeNotes.length}{' '}
              {activeNotes.length === 1 ? 'appunto' : 'appunti'}
            </span>
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${retentionLevel.badgeBg}`}>
            {retentionLevel.label}
          </span>
        </div>

        <div className="h-2 w-full bg-gray-200 dark:bg-neutral-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${readinessScore}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full ${retentionLevel.bg}`}
          />
        </div>
      </div>

      {/* GRID 4 SCHEDE DI SALUTE */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1" role="group" aria-label="Filtri stato studio">
        <button
          type="button"
          aria-pressed={activeFilter === 'weak'}
          onClick={() => setActiveFilter(activeFilter === 'weak' ? 'attention' : 'weak')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            activeFilter === 'weak'
              ? 'bg-rose-50/90 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 ring-2 ring-rose-400/20'
              : 'bg-white/70 dark:bg-neutral-900/40 border-gray-100 dark:border-neutral-800 hover:bg-rose-50/40 dark:hover:bg-rose-950/20'
          }`}
        >
          <div className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Da Correggere
            </p>
            <p className="text-xl font-black text-rose-600 dark:text-rose-400 leading-tight">
              {weakNotes.length}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
              {totalWeakWords > 0 ? `${totalWeakWords} errori` : 'Nessuno'}
            </p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={activeFilter === 'due'}
          onClick={() => setActiveFilter(activeFilter === 'due' ? 'attention' : 'due')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            activeFilter === 'due'
              ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 ring-2 ring-amber-400/20'
              : 'bg-white/70 dark:bg-neutral-900/40 border-gray-100 dark:border-neutral-800 hover:bg-amber-50/40 dark:hover:bg-amber-950/20'
          }`}
        >
          <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              In Scadenza
            </p>
            <p className="text-xl font-black text-amber-600 dark:text-amber-400 leading-tight">
              {dueNotes.length}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
              {dueNotes.length > 0 ? 'Oggi' : 'In pari'}
            </p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={activeFilter === 'consolidated'}
          onClick={() =>
            setActiveFilter(activeFilter === 'consolidated' ? 'attention' : 'consolidated')
          }
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            activeFilter === 'consolidated'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 ring-2 ring-emerald-400/20'
              : 'bg-white/70 dark:bg-neutral-900/40 border-gray-100 dark:border-neutral-800 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20'
          }`}
        >
          <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Consolidate
            </p>
            <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 leading-tight">
              {consolidatedNotes.length}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">A lungo termine</p>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={activeFilter === 'new'}
          onClick={() => setActiveFilter(activeFilter === 'new' ? 'attention' : 'new')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            activeFilter === 'new'
              ? 'bg-sky-50/90 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 ring-2 ring-sky-400/20'
              : 'bg-white/70 dark:bg-neutral-900/40 border-gray-100 dark:border-neutral-800 hover:bg-sky-50/40 dark:hover:bg-sky-950/20'
          }`}
        >
          <div className="p-2.5 bg-sky-500/10 text-sky-500 rounded-xl shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Da Iniziare
            </p>
            <p className="text-xl font-black text-sky-600 dark:text-sky-400 leading-tight">
              {newNotes.length}
            </p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">Nuovi argomenti</p>
          </div>
        </button>
      </div>

      {/* ELENCO NOTE PRIORITARIE */}
      <div className="pt-2 border-t border-gray-200/60 dark:border-neutral-700/50 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-gray-500 dark:text-gray-400">
          <span className="uppercase tracking-wider">{listHeading}</span>
          <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
            {filteredNotes.length} {filteredNotes.length === 1 ? 'appunto' : 'appunti'}
          </span>
        </div>

        {filteredNotes.length === 0 ? (
          <div className="py-4 text-center text-xs text-gray-500 dark:text-gray-400 flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Nessun appunto in questa categoria. Tutto in perfetto ordine!</span>
          </div>
        ) : (
          <div className="space-y-1.5">
            {visibleNotes.map((note) => {
              const catObj = categories.find((c) => c.id === note.category);
              const catTheme = getCategoryTheme(catObj?.color);
              const IconComp = catObj ? ICON_MAP[catObj.icon] || ICON_MAP.Folder : BookOpen;
              const srsInfo = getSrsStatusInfo(note);
              const weakCount = getNoteWeakCount(note);
              const isWeak = weakCount > 0;

              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote && onOpenNote(note, true, isWeak)}
                  className="w-full text-left bg-white dark:bg-neutral-900/60 hover:bg-gray-100 dark:hover:bg-neutral-800/80 p-2.5 sm:p-3 rounded-xl border border-gray-100 dark:border-neutral-800/80 transition-colors group flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 flex-1 flex items-center gap-2.5">
                    <span className={`p-2 rounded-lg shrink-0 ${catTheme.bg_soft} ${catTheme.text}`}>
                      <IconComp className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                          {note.title || 'Appunto senza titolo'}
                        </p>
                        {catObj && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${catTheme.bg_soft} ${catTheme.text} shrink-0`}
                          >
                            {catObj.name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                        <span>{formatTimeAgo(note.srs?.lastReviewDate, now)}</span>
                        <span>•</span>
                        {isWeak ? (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5" /> {weakCount}{' '}
                            {weakCount === 1 ? 'errore' : 'errori'}
                          </span>
                        ) : srsInfo.isDue ? (
                          <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" /> {srsInfo.label || 'Scade oggi'}
                          </span>
                        ) : srsInfo.state === 'new' ? (
                          <span className="text-sky-600 dark:text-sky-400 font-semibold">Nuovo</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            Consolidato
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-bold text-accent shrink-0">
                    <span className="hidden sm:inline text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">
                      Ripassa
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {filteredNotes.length > 4 && (
          <div className="pt-1 text-center">
            <button
              type="button"
              onClick={() => setShowAllNotes(!showAllNotes)}
              className="text-xs font-bold text-accent hover:underline cursor-pointer py-1 px-2"
            >
              {showAllNotes ? 'Mostra meno appunti' : `Mostra tutti (${filteredNotes.length})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
});
