'use client';

import React, { useMemo, useRef, useEffect, useState, memo } from 'react';
import { useSettingsStore, selectStudyLogs } from '../store/settingsStore';
import { useNotesList, type Note } from '../hooks/useNotes';
import { Brain, Calendar, Clock, Trophy, TrendingUp, TrendingDown, Book, Star, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export interface GamifiedInsightsProps {
  onOpenNote?: (note: Note) => void;
}

export const GamifiedInsights = memo(function GamifiedInsights({ onOpenNote }: GamifiedInsightsProps) {
  const studyLogs = useSettingsStore(selectStudyLogs);
  const notes = useNotesList();
  const heatmapRef = useRef<HTMLDivElement>(null);
  const [activeCellIdx, setActiveCellIdx] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Mantieni `now` sincronizzato se la pagina resta aperta a cavallo di mezzanotte
  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    const interval = setInterval(updateNow, 60_000);
    const onVisibility = () => {
      if (!document.hidden) updateNow();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const insights = useMemo(() => {
    let newNotes = 0;
    let learning = 0;
    let mastered = 0;

    const activeNotes = notes.filter((n) => !n.deletedAt);

    activeNotes.forEach((note) => {
      if (!note.srs || note.srs.lastReviewDate === 0) newNotes++;
      else if (note.srs.interval < 21) learning++;
      else mastered++;
    });

    let perfectSessions = 0;
    let totalStudyVolume = 0;

    let morning = 0;
    let afternoon = 0;
    let evening = 0;
    let night = 0;

    let thisWeekTotal = 0;
    let lastWeekTotal = 0;

    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;

    const heatmapDays = 60;
    const heatmapCounts = new Array<number>(heatmapDays).fill(0);

    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const todayMidnightMs = today.getTime();

    const logs = studyLogs || [];

    logs.forEach((log) => {
      const knows = Number.isFinite(log.knows) ? log.knows : 0;
      const dontKnows = Number.isFinite(log.dontKnows) ? log.dontKnows : 0;
      const tot = knows + dontKnows;
      if (tot <= 0) return;
      totalStudyVolume += tot;

      if (dontKnows === 0 && knows > 0) perfectSessions++;

      const logTimestamp = Number.isFinite(log.timestamp) ? log.timestamp : now;
      const date = new Date(logTimestamp);
      const h = date.getHours();
      if (h >= 5 && h < 12) morning++;
      else if (h >= 12 && h < 17) afternoon++;
      else if (h >= 17 && h < 22) evening++;
      else night++;

      const diff = now - logTimestamp;
      if (diff >= 0 && diff <= SEVEN_DAYS) {
        thisWeekTotal += tot;
      } else if (diff > SEVEN_DAYS && diff <= SEVEN_DAYS * 2) {
        lastWeekTotal += tot;
      }

      // Math.round protegge dai giorni da 23h/25h del cambio ora legale (DST)
      const logMidnight = new Date(logTimestamp);
      logMidnight.setHours(0, 0, 0, 0);
      const daysAgo = Math.round((todayMidnightMs - logMidnight.getTime()) / ONE_DAY_MS);
      if (daysAgo >= 0 && daysAgo < heatmapDays) {
        // Somma le parole ripassate (knows + dontKnows), coerente con le etichette e i bucket
        heatmapCounts[heatmapDays - 1 - daysAgo] += tot;
      }
    });

    let habitTitle = 'Studente Bilanciato';
    let habitIcon = '⚖️';
    let habitDesc = 'Studi in modo distribuito durante la giornata.';
    const totalSessions = morning + afternoon + evening + night;

    if (totalSessions > 0) {
      if (night / totalSessions > 0.4) {
        habitTitle = 'Il Gufo 🦉';
        habitDesc = 'La notte ti porta consiglio. Ottima concentrazione al buio.';
        habitIcon = '🦉';
      } else if (morning / totalSessions > 0.4) {
        habitTitle = "L'Allodola 🌅";
        habitDesc = "La mattina ha l'oro in bocca. Studi appena sveglio.";
        habitIcon = '🌅';
      } else if (evening / totalSessions > 0.4) {
        habitTitle = 'Lo Stacanovista 🌇';
        habitDesc = 'Chiudi la giornata ripassando. Ottimo per la memoria a lungo termine.';
        habitIcon = '🌇';
      } else if (afternoon / totalSessions > 0.4) {
        habitTitle = 'Il Ricercatore ☀️';
        habitDesc = 'Il pomeriggio è il tuo momento di picco.';
        habitIcon = '☀️';
      }
    }

    let trend = 0;
    if (lastWeekTotal > 0) {
      trend = ((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100;
    } else if (thisWeekTotal > 0) {
      trend = 100;
    }
    trend = Number.isFinite(trend) ? trend : 0;

    let maxFails = 0;
    let nemesisNoteId: string | null = null;

    activeNotes.forEach((note) => {
      const dontKnows = Number.isFinite(note.studyStats?.dontKnows) ? note.studyStats!.dontKnows : 0;
      if (dontKnows > maxFails) {
        maxFails = dontKnows;
        nemesisNoteId = note.id;
      }
    });

    const nemesisNote = nemesisNoteId ? activeNotes.find((n) => n.id === nemesisNoteId) : null;
    const totalNotesCount = activeNotes.length;
    const safeTotalNotes = Math.max(1, totalNotesCount);

    return {
      newNotes,
      learning,
      mastered,
      perfectSessions,
      totalStudyVolume,
      totalNotes: totalNotesCount,
      masteredPercent: Math.min(100, Math.max(0, Math.round((mastered / safeTotalNotes) * 100))),
      learningPercent: Math.min(100, Math.max(0, Math.round((learning / safeTotalNotes) * 100))),
      newNotesPercent: Math.min(100, Math.max(0, Math.round((newNotes / safeTotalNotes) * 100))),
      habitTitle,
      habitDesc,
      habitIcon,
      trend,
      thisWeekTotal,
      nemesisNote,
      maxFails,
      heatmapCounts,
    };
  }, [notes, studyLogs, now]);

  useEffect(() => {
    if (heatmapRef.current) {
      heatmapRef.current.scrollLeft = heatmapRef.current.scrollWidth;
    }
  }, [insights.heatmapCounts]);

  if (insights.totalStudyVolume === 0) {
    return (
      <div className="mt-6 bg-white dark:bg-neutral-800/50 p-8 rounded-2xl border border-gray-100 dark:border-neutral-800 text-center flex flex-col items-center justify-center space-y-4">
        <div className="w-16 h-16 bg-blue-500/10 text-blue-500 rounded-full flex items-center justify-center mb-2">
          <Trophy className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
          Le tue statistiche prenderanno vita qui
        </h3>
        <p className="text-gray-500 dark:text-gray-400 max-w-md">
          Non hai ancora effettuato sessioni di studio. Inizia a ripassare i tuoi appunti usando
          l&apos;Active Recall per sbloccare il tuo profilo cognitivo, la tua abitudine e molto altro!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 mt-6">
      {/* RIGA 1: Memoria e Abitudini */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, rotate: -10, y: 10 }}
              whileInView={{ scale: 1, opacity: 1, rotate: 0, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.1 }}
            >
              <Brain className="w-5 h-5 text-indigo-500" />
            </motion.div>
            <h4 className="font-semibold text-gray-900 dark:text-white">Stato della Memoria (SRS)</h4>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-gray-500 dark:text-gray-400">Masterizzati (Padronanza)</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {insights.mastered} <span className="text-gray-400">({insights.masteredPercent}%)</span>
                </span>
              </div>
              <div className="h-2 w-full bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${insights.masteredPercent}%` }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-gray-500 dark:text-gray-400">In Apprendimento</span>
                <span className="text-amber-600 dark:text-amber-400">
                  {insights.learning} <span className="text-gray-400">({insights.learningPercent}%)</span>
                </span>
              </div>
              <div className="h-2 w-full bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${insights.learningPercent}%` }}
                  className="h-full bg-amber-500"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1 font-medium">
                <span className="text-gray-500 dark:text-gray-400">Nuovi (Da testare)</span>
                <span className="text-blue-600 dark:text-blue-400">
                  {insights.newNotes} <span className="text-gray-400">({insights.newNotesPercent}%)</span>
                </span>
              </div>
              <div className="h-2 w-full bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${insights.newNotesPercent}%` }}
                  className="h-full bg-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <motion.div
              initial={{ rotate: -30, opacity: 0, scale: 0.9, y: 10 }}
              whileInView={{ rotate: 0, opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ type: 'spring', stiffness: 120, damping: 15, delay: 0.2 }}
            >
              <Clock className="w-5 h-5 text-purple-500" />
            </motion.div>
            <h4 className="font-semibold text-gray-900 dark:text-white">Abitudini di Studio</h4>
          </div>
          <div className="text-center py-4 flex-1 flex flex-col justify-center">
            <motion.div
              initial={{ scale: 0.6, y: 30, opacity: 0, rotate: -10 }}
              whileInView={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ type: 'spring', stiffness: 150, damping: 18, delay: 0.1 }}
              className="text-4xl mb-2"
            >
              {insights.habitIcon}
            </motion.div>
            <h3 className="text-xl font-black text-gray-900 dark:text-white">{insights.habitTitle}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
              {insights.habitDesc}
            </p>
          </div>
        </div>
      </div>

      {/* RIGA 2: Heatmap & Trend */}
      <div className="bg-white dark:bg-neutral-800/50 p-5 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <motion.div
              initial={{ y: 20, opacity: 0, scale: 0.9 }}
              whileInView={{ y: 0, opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.3 }}
            >
              <Calendar className="w-5 h-5 text-accent" />
            </motion.div>
            <h4 className="font-semibold text-gray-900 dark:text-white">Attività (Ultimi 60 Giorni)</h4>
          </div>
          {insights.thisWeekTotal > 0 && (
            <div
              className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                insights.trend >= 0
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
              }`}
            >
              {insights.trend >= 0 ? (
                <TrendingUp className="w-3 h-3" />
              ) : (
                <TrendingDown className="w-3 h-3" />
              )}
              {insights.trend > 0 ? '+' : ''}
              {insights.trend.toFixed(0)}% vol. vs. scorsa sett.
            </div>
          )}
        </div>

        {/* HEATMAP GRID con pt-9 per non tagliare mai i tooltip */}
        <div
          className="overflow-x-auto pt-9 pb-3 scrollbar-thin scroll-smooth"
          ref={heatmapRef}
          role="grid"
          aria-label="Grafico di frequenza studio ultimi 60 giorni"
        >
          <div role="row" className="flex gap-1 w-max">
            {insights.heatmapCounts.map((count: number, i: number) => {
              let opacityClass = 'opacity-10';
              if (count > 0 && count <= 5) opacityClass = 'opacity-30';
              else if (count > 5 && count <= 15) opacityClass = 'opacity-60';
              else if (count > 15 && count <= 30) opacityClass = 'opacity-80';
              else if (count > 30) opacityClass = 'opacity-100';

              const daysAgo = 59 - i;
              const dayLabel =
                daysAgo === 0 ? 'Oggi' : daysAgo === 1 ? 'Ieri' : `${daysAgo} giorni fa`;
              const countLabel =
                count > 0
                  ? `${count} ${count === 1 ? 'parola ripassata' : 'parole ripassate'}`
                  : 'Nessuna sessione';
              const fullTooltip = `${dayLabel}: ${countLabel}`;
              const isTapped = activeCellIdx === i;

              return (
                <div
                  key={i}
                  className="group relative"
                  role="gridcell"
                  tabIndex={0}
                  aria-label={fullTooltip}
                  onClick={() => setActiveCellIdx((prev) => (prev === i ? null : i))}
                  onBlur={() => setActiveCellIdx((prev) => (prev === i ? null : prev))}
                >
                  <div
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-sm shrink-0 transition-opacity cursor-pointer ${
                      count === 0
                        ? 'bg-gray-100 dark:bg-neutral-800'
                        : `bg-accent ${opacityClass}`
                    }`}
                  />
                  <div
                    className={`absolute bottom-full mb-2 w-max px-2 py-1 bg-gray-900 dark:bg-neutral-700 text-white text-[10px] sm:text-xs rounded shadow-lg pointer-events-none transition-opacity z-50 ${
                      i < 6
                        ? 'left-0'
                        : i > 53
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2'
                    } ${
                      isTapped
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 group-focus:opacity-100'
                    }`}
                  >
                    {fullTooltip}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex justify-end items-center gap-2 text-[10px] text-gray-500 dark:text-gray-400 mt-1 uppercase font-bold tracking-wider">
          <span>Meno</span>
          <div className="w-3 h-3 bg-gray-100 dark:bg-neutral-800 rounded-sm" aria-hidden="true" />
          <div className="w-3 h-3 bg-accent opacity-30 rounded-sm" aria-hidden="true" />
          <div className="w-3 h-3 bg-accent opacity-60 rounded-sm" aria-hidden="true" />
          <div className="w-3 h-3 bg-accent opacity-80 rounded-sm" aria-hidden="true" />
          <div className="w-3 h-3 bg-accent opacity-100 rounded-sm" aria-hidden="true" />
          <span>Più</span>
        </div>
      </div>

      {/* RIGA 3: Produttività e Nemesi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-neutral-800/50 p-4 rounded-xl border border-gray-100 dark:border-neutral-800 flex items-center gap-3">
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            whileInView={{ scale: 1, opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.1 }}
            className="p-3 bg-yellow-500/10 rounded-xl text-yellow-500"
          >
            <Star className="w-6 h-6" />
          </motion.div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">
              Sessioni Perfette
            </p>
            <p className="text-xl font-black">{insights.perfectSessions}</p>
          </div>
        </div>
        <div className="bg-white dark:bg-neutral-800/50 p-4 rounded-xl border border-gray-100 dark:border-neutral-800 flex items-center gap-3">
          <motion.div
            initial={{ y: 15, opacity: 0, scale: 0.9 }}
            whileInView={{ y: 0, opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ type: 'spring', stiffness: 150, damping: 15, delay: 0.2 }}
            className="p-3 bg-blue-500/10 rounded-xl text-blue-500"
          >
            <Trophy className="w-6 h-6" />
          </motion.div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase">
              Volume di Studio
            </p>
            <p className="text-xl font-black">{insights.totalStudyVolume}</p>
          </div>
        </div>
        {insights.nemesisNote && (
          <button
            type="button"
            onClick={() => onOpenNote && onOpenNote(insights.nemesisNote!)}
            className="w-full text-left bg-white dark:bg-neutral-800/50 p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 flex items-center gap-3 cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-900/10 transition-colors group"
          >
            <motion.div
              initial={{ x: -15, opacity: 0, rotate: -10 }}
              whileInView={{ x: 0, opacity: 1, rotate: 0 }}
              viewport={{ once: true, margin: '-20px' }}
              transition={{ type: 'spring', stiffness: 120, damping: 12, delay: 0.3 }}
              className="p-3 bg-rose-500/10 rounded-xl text-rose-500 group-hover:scale-110 transition-transform"
            >
              <Book className="w-6 h-6" />
            </motion.div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-rose-500 font-bold uppercase flex items-center justify-between">
                La tua Nemesi
                <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
              </p>
              <p
                className="text-sm font-black truncate text-gray-900 dark:text-white"
                title={insights.nemesisNote.title}
              >
                {insights.nemesisNote.title}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium">
                {insights.maxFails} {insights.maxFails === 1 ? 'errore' : 'errori'} (Clicca per studiare)
              </p>
            </div>
          </button>
        )}
      </div>
    </div>
  );
});
