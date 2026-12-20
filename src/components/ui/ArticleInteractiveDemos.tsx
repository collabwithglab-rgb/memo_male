'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  Check,
  X,
  Sparkles,
  RotateCcw,
  TrendingUp,
  Clock,
  Zap,
  Gamepad2,
  Flame,
  ArrowRight,
  ShieldCheck,
  PenTool,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useSettingsStore } from '@/store/settingsStore';
import { getLevelFromXp, getXpForLevel } from '@/utils/xpUtils';
import { getBiome } from '@/utils/biomesUtils';

/* =========================================================================
   1. InteractiveRecallDemo (Post #2 - Active Recall)
   ========================================================================= */

const CLAIMED_DEMO_STORAGE_KEY = 'memo_demo_recall_claimed_v1';

interface RecallSentence {
  id: number;
  category: string;
  before: string;
  hidden: string;
  after: string;
  hint: string;
}

const RECALL_SENTENCES: RecallSentence[] = [
  {
    id: 0,
    category: 'Biologia & Scienze',
    before: 'La fotosintesi clorofilliana consuma CO₂ e acqua per produrre glucosio, rilasciando',
    hidden: 'ossigeno',
    after: "nell'atmosfera come sottoprodotto vitale.",
    hint: 'Gas essenziale per la respirazione cellulare aerobia',
  },
  {
    id: 1,
    category: 'Fisica & Ingegneria',
    before:
      'Secondo la prima legge di Ohm, la differenza di potenziale (V) ai capi di un circuito è uguale al prodotto tra',
    hidden: 'corrente',
    after: 'e resistenza (V = I · R).',
    hint: 'Flusso ordinato di cariche elettriche misurato in Ampere',
  },
  {
    id: 2,
    category: 'Scienze Cognitive',
    before: "L'illusione di competenza durante lo studio svanisce solo quando costringi la mente all'",
    hidden: 'Active Recall',
    after: 'sforzandoti di estrarre il concetto senza sbirciare.',
    hint: 'Il metodo cardine di Memo Male (recupero attivo)',
  },
];

function loadClaimedSentenceIds(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CLAIMED_DEMO_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is number => typeof x === 'number');
    }
  } catch {}
  return [];
}

export function InteractiveRecallDemo() {
  const [index, setIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [evaluation, setEvaluation] = useState<'known' | 'forgotten' | null>(null);
  const [particleId, setParticleId] = useState<number | null>(null);
  const [claimedIds, setClaimedIds] = useState<number[]>([]);
  const [demoXpEarned, setDemoXpEarned] = useState(0);

  useEffect(() => {
    setClaimedIds(loadClaimedSentenceIds());
  }, []);

  const current = RECALL_SENTENCES[index];
  const alreadyClaimedCurrent = claimedIds.includes(current.id);

  const handleReveal = () => {
    if (!isRevealed) {
      setIsRevealed(true);
    }
  };

  const handleEvaluate = (known: boolean) => {
    if (evaluation !== null) return;

    if (known) {
      setEvaluation('known');

      // Assegna +3 XP reali al massimo UNA volta per frase dimostrativa (anti-farming)
      if (!alreadyClaimedCurrent) {
        const nextClaimed = [...claimedIds, current.id];
        setClaimedIds(nextClaimed);
        setDemoXpEarned((prev) => prev + 3);
        setParticleId(Date.now());
        try {
          localStorage.setItem(CLAIMED_DEMO_STORAGE_KEY, JSON.stringify(nextClaimed));
        } catch {}
        try {
          useSettingsStore.getState().addXp(3);
        } catch {}
      }

      try {
        confetti({
          particleCount: 28,
          spread: 55,
          origin: { y: 0.65 },
          disableForReducedMotion: true,
          colors: ['#a855f7', '#10b981', '#3b82f6', '#f59e0b'],
        });
      } catch {}
    } else {
      setEvaluation('forgotten');
    }
  };

  const handleNext = () => {
    setIsRevealed(false);
    setEvaluation(null);
    setParticleId(null);
    setIndex((prev) => (prev + 1) % RECALL_SENTENCES.length);
  };

  return (
    <div className="my-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-violet-500/5 via-fuchsia-500/5 to-transparent dark:from-violet-950/20 dark:via-fuchsia-950/10 dark:to-neutral-900/40 border border-violet-200/80 dark:border-violet-800/40 shadow-sm relative overflow-hidden not-prose text-gray-900 dark:text-gray-100">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-violet-100 dark:border-violet-900/40">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300">
            <Brain className="w-4 h-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            Simulatore Active Recall
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-100/70 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 font-medium">
            {current.category}
          </span>
        </div>

        {demoXpEarned > 0 && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-mono"
          >
            <Sparkles className="w-3 h-3 text-emerald-500" />
            <span>+{demoXpEarned} XP</span>
          </motion.div>
        )}
      </div>

      {/* Sentence Cloze Box */}
      <div className="p-4 rounded-xl bg-white/80 dark:bg-neutral-800/80 backdrop-blur-sm border border-gray-200/60 dark:border-neutral-700/60 shadow-xs mb-3">
        <p className="text-base sm:text-lg leading-relaxed text-gray-800 dark:text-gray-200">
          <span>{current.before} </span>

          <button
            type="button"
            onClick={handleReveal}
            aria-label={isRevealed ? current.hidden : 'Tocca per svelare la parola nascosta'}
            className={`inline-flex items-center align-baseline px-2.5 py-0.5 my-0.5 mx-1 rounded-md text-base sm:text-lg font-bold transition-all duration-300 select-none cursor-pointer ${
              isRevealed
                ? 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-700 shadow-xs scale-105'
                : 'bg-gray-900 dark:bg-neutral-900 text-transparent border border-gray-700 dark:border-neutral-700 hover:scale-105 hover:border-violet-500 hover:shadow-md'
            }`}
          >
            {isRevealed ? (
              <motion.span
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 25 }}
              >
                {current.hidden}
              </motion.span>
            ) : (
              <span className="flex items-center gap-1.5 px-1 py-0.5 text-xs text-violet-300 dark:text-violet-400 font-mono">
                <Sparkles className="w-3 h-3 animate-pulse" />
                <span>[...] tocca</span>
              </span>
            )}
          </button>

          <span> {current.after}</span>
        </p>

        {!isRevealed && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 flex items-center gap-1 italic">
            <span>💡 Suggerimento:</span> {current.hint}
          </p>
        )}
      </div>

      {/* Interactive Controls & Feedback */}
      <div className="min-h-[46px] flex flex-col justify-center">
        {!isRevealed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span>
              👉 Prova a ricordare la parola a mente, poi clicca su <strong>[...]</strong>
            </span>
            <button
              type="button"
              onClick={handleNext}
              className="text-xs text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Cambia frase</span>
            </button>
          </div>
        ) : evaluation === null ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row items-center justify-between gap-2"
          >
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
              L&apos;avevi indovinata a mente?
            </span>
            <div className="flex items-center gap-2 relative">
              <button
                type="button"
                onClick={() => handleEvaluate(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Non la sapevo</span>
              </button>

              <button
                type="button"
                onClick={() => handleEvaluate(true)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 cursor-pointer relative"
              >
                <Check className="w-3.5 h-3.5" />
                <span>L&apos;ho ricordata!</span>
                {!alreadyClaimedCurrent && (
                  <span className="text-[10px] bg-white/20 px-1 rounded-sm">+3 XP</span>
                )}

                <AnimatePresence>
                  {particleId !== null && (
                    <motion.div
                      key={particleId}
                      initial={{ opacity: 1, y: 0, scale: 0.8 }}
                      animate={{ opacity: 0, y: -36, scale: 1.4 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      onAnimationComplete={() => setParticleId(null)}
                      className="absolute left-1/2 -translate-x-1/2 -top-2 pointer-events-none text-emerald-400 font-extrabold text-sm drop-shadow-[0_2px_8px_rgba(16,185,129,0.8)] z-30"
                    >
                      +3 XP!
                    </motion.div>
                  )}
                </AnimatePresence>
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 text-xs"
          >
            {evaluation === 'known' ? (
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40 flex-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  <strong>Ottimo recupero!</strong> Ponte neuronale consolidato. Prossimo ripasso:{' '}
                  <strong>in 3 giorni</strong>.
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800/40 flex-1">
                <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  <strong>Nessun problema!</strong> Lo sforzo ha già fissato l&apos;errore. Prossimo
                  ripasso: <strong>domani (1g)</strong>.
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="px-3 py-1.5 rounded-lg font-bold bg-violet-600 hover:bg-violet-500 text-white shadow-xs transition-colors shrink-0 flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Prossima</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   2. ForgettingCurveSlider (Post #6 - Spaced Repetition SM-2)
   ========================================================================= */

interface DayData {
  day: number;
  label: string;
  passive: number;
  sm2: number;
  intervalNote: string;
  explanation: string;
}

const FORGETTING_DAYS: DayData[] = [
  {
    day: 1,
    label: 'Giorno 1',
    passive: 58,
    sm2: 96,
    intervalNote: '1° Ripasso (24h)',
    explanation:
      "Dopo sole 24 ore la rilettura passiva perde già il 42% dei dettagli. Il 1° micro-ripasso SM-2 ripristina la traccia mnestica al 96%.",
  },
  {
    day: 3,
    label: 'Giorno 3',
    passive: 35,
    sm2: 94,
    intervalNote: 'Consolidamento',
    explanation:
      "Senza ripasso resta appena 1/3 delle informazioni. Con SM-2 la ritenzione è stabilizzata al 94% senza dover riaprire l'intero libro.",
  },
  {
    day: 7,
    label: 'Giorno 7',
    passive: 24,
    sm2: 92,
    intervalNote: '2° Ripasso (in 6g)',
    explanation:
      'A una settimana chi legge passivamente deve ristudiare tutto da zero. Chi usa Memo Male fa il 2° richiamo dilazionato e mantiene il 92%.',
  },
  {
    day: 14,
    label: 'Giorno 14',
    passive: 18,
    sm2: 90,
    intervalNote: 'Memoria Duratura',
    explanation:
      "Meno di 1/5 delle nozioni sopravvive all'oblio naturale. L'algoritmo SM-2 espande l'intervallo a 15-16 giorni: lo sforzo è minimo e mirato.",
  },
  {
    day: 30,
    label: 'Giorno 30',
    passive: 10,
    sm2: 88,
    intervalNote: "Pronto per l'Esame",
    explanation:
      "A 1 mese dallo studio, la rilettura passiva è quasi azzerata (10%). La memoria dilazionata SM-2 ha cristallizzato i concetti all'88%!",
  },
];

export function ForgettingCurveSlider() {
  const [selectedIdx, setSelectedIdx] = useState(2);
  const current = FORGETTING_DAYS[selectedIdx];
  const retentionGap = current.sm2 - current.passive;

  return (
    <div className="my-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-500/5 via-violet-500/5 to-transparent dark:from-amber-950/20 dark:via-violet-950/15 dark:to-neutral-900/40 border border-amber-200/80 dark:border-amber-800/40 shadow-sm not-prose text-gray-900 dark:text-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2.5 border-b border-amber-100 dark:border-amber-900/40">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300">
            <TrendingUp className="w-4 h-4" />
          </span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Curva dell&apos;Oblio vs SM-2
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Confronto ritenzione nel tempo (Ebbinghaus 1885 vs SuperMemo-2)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold font-mono">
          <Zap className="w-3.5 h-3.5 text-emerald-500" />
          <span>+{retentionGap}% ritenzione</span>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-1.5 mb-3 p-1 bg-gray-100 dark:bg-neutral-800/80 rounded-xl">
        {FORGETTING_DAYS.map((d, i) => {
          const isSelected = selectedIdx === i;
          return (
            <button
              key={d.day}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedIdx(i)}
              className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all text-center cursor-pointer flex flex-col items-center gap-0.5 ${
                isSelected
                  ? 'bg-white dark:bg-neutral-700 text-violet-700 dark:text-violet-300 shadow-xs border border-violet-200 dark:border-violet-600'
                  : 'text-gray-500 dark:text-neutral-400 hover:text-gray-800 dark:hover:text-neutral-200'
              }`}
            >
              <span>{d.label}</span>
              <span
                className={`text-[10px] font-mono ${
                  isSelected ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : 'opacity-60'
                }`}
              >
                {d.sm2}%
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-5 px-1 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={FORGETTING_DAYS.length - 1}
          step={1}
          value={selectedIdx}
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          className="w-full accent-amber-500 cursor-pointer h-1.5 bg-gray-200 dark:bg-neutral-700 rounded-lg"
          aria-label="Slider temporale curva dell'oblio"
        />
      </div>

      <div className="space-y-3.5 mb-5 p-4 rounded-xl bg-white/80 dark:bg-neutral-800/80 backdrop-blur-sm border border-gray-200/60 dark:border-neutral-700/60 shadow-xs">
        <div>
          <div className="flex justify-between items-center text-xs font-bold mb-1.5">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Con Memo Male (Ripasso SM-2 Dilazionato)
            </span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400 text-sm font-black">
              {current.sm2}%
            </span>
          </div>
          <div className="h-4 w-full bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden p-0.5 border border-emerald-500/20">
            <motion.div
              initial={false}
              animate={{ width: `${current.sm2}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 25 }}
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full shadow-[0_0_12px_rgba(16,185,129,0.4)]"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center text-xs font-medium mb-1.5">
            <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Rilettura Passiva (Senza Spaced Repetition)
            </span>
            <span className="font-mono text-rose-600 dark:text-rose-400 text-sm font-bold">
              {current.passive}%
            </span>
          </div>
          <div className="h-4 w-full bg-gray-100 dark:bg-neutral-700 rounded-full overflow-hidden p-0.5 border border-rose-500/20">
            <motion.div
              initial={false}
              animate={{ width: `${current.passive}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 25 }}
              className="h-full bg-gradient-to-r from-rose-500 to-amber-500 rounded-full opacity-80"
            />
          </div>
        </div>
      </div>

      <motion.div
        key={current.day}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/40 text-xs text-gray-700 dark:text-gray-300 leading-relaxed"
      >
        <div className="flex items-center gap-2 mb-1">
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span className="font-bold text-amber-900 dark:text-amber-300">
            Fase: {current.intervalNote}
          </span>
        </div>
        <p>{current.explanation}</p>
      </motion.div>
    </div>
  );
}

/* =========================================================================
   3. AutoMagicLivePreview (Post #7 - OCR & Auto-Magic)
   ========================================================================= */

interface TextSample {
  title: string;
  subject: string;
  rawText: string;
  tokens: Array<{
    text: string;
    type: 'plain' | 'masked' | 'highlight';
  }>;
}

const AUTOMAGIC_SAMPLES: TextSample[] = [
  {
    title: 'Fisica Moderna',
    subject: 'Relatività Speciale',
    rawText:
      'La teoria della relatività ristretta formulata da Albert Einstein nel 1905 stabilisce che la velocità della luce nel vuoto è costante ed è pari a circa 300.000 km/s per tutti gli osservatori, indipendentemente dal loro moto relativo.',
    tokens: [
      { text: 'La teoria della ', type: 'plain' },
      { text: 'relatività ristretta', type: 'highlight' },
      { text: ' formulata da ', type: 'plain' },
      { text: 'Albert Einstein', type: 'masked' },
      { text: ' nel ', type: 'plain' },
      { text: '1905', type: 'masked' },
      { text: ' stabilisce che la ', type: 'plain' },
      { text: 'velocità della luce', type: 'masked' },
      { text: ' nel vuoto è costante ed è pari a circa ', type: 'plain' },
      { text: '300.000 km/s', type: 'masked' },
      { text: ' per tutti gli osservatori, indipendentemente dal loro moto relativo.', type: 'plain' },
    ],
  },
  {
    title: 'Diritto Pubblico',
    subject: 'Costituzione Italiana',
    rawText:
      "L'articolo 1 della Costituzione sancisce che l'Italia è una Repubblica democratica, fondata sul lavoro. La sovranità appartiene al popolo, che la esercita nelle forme e nei limiti della Costituzione.",
    tokens: [
      { text: "L'", type: 'plain' },
      { text: 'articolo 1', type: 'highlight' },
      { text: " della Costituzione sancisce che l'Italia è una ", type: 'plain' },
      { text: 'Repubblica democratica', type: 'masked' },
      { text: ', fondata sul ', type: 'plain' },
      { text: 'lavoro', type: 'masked' },
      { text: '. La ', type: 'plain' },
      { text: 'sovranità', type: 'masked' },
      { text: ' appartiene al ', type: 'plain' },
      { text: 'popolo', type: 'masked' },
      { text: ', che la esercita nelle forme e nei limiti della Costituzione.', type: 'plain' },
    ],
  },
];

export function AutoMagicLivePreview() {
  const [sampleIdx, setSampleIdx] = useState(0);
  const [isAutoMagicActive, setIsAutoMagicActive] = useState(false);
  const [revealedSet, setRevealedSet] = useState<Record<number, boolean>>({});

  const sample = AUTOMAGIC_SAMPLES[sampleIdx];

  const handleToggle = () => {
    setIsAutoMagicActive((prev) => {
      const next = !prev;
      if (!next) setRevealedSet({});
      return next;
    });
  };

  const toggleTokenReveal = (idx: number) => {
    setRevealedSet((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleSwitchSample = (idx: number) => {
    setSampleIdx(idx);
    setRevealedSet({});
  };

  return (
    <div className="my-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-fuchsia-500/5 via-violet-500/5 to-transparent dark:from-fuchsia-950/20 dark:via-violet-950/15 dark:to-neutral-900/40 border border-fuchsia-200/80 dark:border-fuchsia-800/40 shadow-sm not-prose text-gray-900 dark:text-gray-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-fuchsia-100 dark:border-fuchsia-900/40">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-fuchsia-100 dark:bg-fuchsia-900/40 text-fuchsia-600 dark:text-fuchsia-300">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-fuchsia-800 dark:text-fuchsia-300">
              Auto-Magic NLP Sandbox
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Simulazione estrazione automatica di parole chiave e concetti
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 self-start sm:self-auto bg-gray-100 dark:bg-neutral-800 p-0.5 rounded-lg text-xs font-medium">
          {AUTOMAGIC_SAMPLES.map((s, idx) => (
            <button
              key={s.title}
              type="button"
              aria-pressed={sampleIdx === idx}
              onClick={() => handleSwitchSample(idx)}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer text-xs ${
                sampleIdx === idx
                  ? 'bg-white dark:bg-neutral-700 text-fuchsia-700 dark:text-fuchsia-300 shadow-xs font-bold'
                  : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-white/80 dark:bg-neutral-800/80 backdrop-blur-sm border border-gray-200/60 dark:border-neutral-700/60 shadow-xs mb-3 min-h-[110px] flex items-center">
        <p className="text-sm sm:text-base leading-relaxed text-gray-800 dark:text-gray-200 transition-all duration-300">
          {!isAutoMagicActive
            ? sample.rawText
            : sample.tokens.map((token, i) => {
                if (token.type === 'plain') {
                  return <span key={i}>{token.text}</span>;
                }

                if (token.type === 'highlight') {
                  return (
                    <span
                      key={i}
                      className="bg-amber-200/70 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 font-semibold px-1 py-0.5 rounded-sm border-b-2 border-amber-400 shadow-xs mx-0.5"
                    >
                      {token.text}
                    </span>
                  );
                }

                const isRevealed = Boolean(revealedSet[i]);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleTokenReveal(i)}
                    className={`inline-flex items-center align-baseline px-2 py-0.5 my-0.5 mx-1 rounded-md text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      isRevealed
                        ? 'bg-fuchsia-100 dark:bg-fuchsia-900/40 text-fuchsia-700 dark:text-fuchsia-300 border border-fuchsia-300 dark:border-fuchsia-700'
                        : 'bg-gray-900 dark:bg-neutral-900 text-fuchsia-300 dark:text-fuchsia-400 border border-gray-700 hover:border-fuchsia-500'
                    }`}
                    title={isRevealed ? 'Tocca per coprire' : 'Tocca per rivelare'}
                  >
                    {isRevealed ? (
                      token.text
                    ) : (
                      <span className="font-mono text-[11px] flex items-center gap-1">
                        <span>[{token.text.slice(0, 1)}...]</span>
                      </span>
                    )}
                  </button>
                );
              })}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleToggle}
          className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
            isAutoMagicActive
              ? 'bg-gray-200 dark:bg-neutral-700 text-gray-800 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-neutral-600'
              : 'bg-gradient-to-r from-fuchsia-600 to-violet-600 hover:from-fuchsia-500 hover:to-violet-500 text-white shadow-fuchsia-500/20'
          }`}
        >
          <Sparkles className={`w-4 h-4 ${isAutoMagicActive ? 'text-gray-500' : 'text-amber-300'}`} />
          <span>{isAutoMagicActive ? 'Ripristina testo grezzo' : 'Attiva Auto-Magic ✨'}</span>
        </button>

        {isAutoMagicActive ? (
          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-[11px] text-fuchsia-700 dark:text-fuchsia-300 font-medium flex items-center gap-1.5"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>4 concetti chiave oscurati • 1 concetto evidenziato</span>
          </motion.div>
        ) : (
          <span className="text-[11px] text-gray-500 dark:text-gray-400">
            Clicca per vedere l&apos;algoritmo riconoscere date, nomi e numeri!
          </span>
        )}
      </div>
    </div>
  );
}

/* =========================================================================
   4. XpCalculatorDemo (Post #8 - Allineato al 100% alla formula XP reale!)
   Formula reale Memo Male:
   - 3 XP per parola richiamata correttamente
   - Tettop giornaliero anti-farming: 500 XP/giorno
   - Daily Goal per mantenere vivo lo Streak: 50 XP/giorno (17 parole)
   ========================================================================= */

const DAILY_XP_CAP = 500;
const DAILY_STREAK_GOAL_XP = 50;
const XP_PER_WORD = 3;
const BIOME_THRESHOLDS = [6, 11, 16, 21, 26, 36, 46, 56, 66, 81];

export function XpCalculatorDemo() {
  const [wordsPerDay, setWordsPerDay] = useState(25);
  const [daysCount, setDaysCount] = useState(30);

  const rawDailyXp = wordsPerDay * XP_PER_WORD;
  const totalDailyXp = Math.min(DAILY_XP_CAP, rawDailyXp);
  const streakGoalMet = totalDailyXp >= DAILY_STREAK_GOAL_XP;

  const totalPeriodXp = totalDailyXp * daysCount;
  const projectedLevel = getLevelFromXp(totalPeriodXp);
  const projectedBiome = getBiome(projectedLevel);

  const nextBiomeLevel = BIOME_THRESHOLDS.find((t) => t > projectedLevel) ?? 100;
  const nextBiome = getBiome(nextBiomeLevel);
  const xpNeededForNextBiome = getXpForLevel(nextBiomeLevel);
  const daysToNextBiome = Math.max(1, Math.ceil(xpNeededForNextBiome / Math.max(1, totalDailyXp)));

  return (
    <div className="my-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent dark:from-emerald-950/20 dark:via-teal-950/15 dark:to-neutral-900/40 border border-emerald-200/80 dark:border-emerald-800/40 shadow-sm not-prose text-gray-900 dark:text-gray-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2.5 border-b border-emerald-100 dark:border-emerald-900/40">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">
            <Gamepad2 className="w-4 h-4" />
          </span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Calcolatore XP &amp; Progressione Biomi
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              3 XP a parola ricordata • Cap 500 XP/giorno • Daily Goal Streak: 50 XP
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
            streakGoalMet
              ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
          }`}
        >
          <Flame className={`w-3.5 h-3.5 ${streakGoalMet ? 'text-orange-500' : 'text-amber-500'}`} />
          <span>{streakGoalMet ? 'Streak Attivo' : 'Sotto 50 XP/g'}</span>
        </div>
      </div>

      <div className="space-y-4 mb-5 p-4 rounded-xl bg-white/80 dark:bg-neutral-800/80 backdrop-blur-sm border border-gray-200/60 dark:border-neutral-700/60 shadow-xs">
        <div>
          <div className="flex justify-between items-center text-xs font-bold mb-2 gap-2">
            <label htmlFor="xp-demo-words-slider" className="text-gray-700 dark:text-gray-300">
              Parole richiamate correttamente al giorno:
            </label>
            <span className="font-mono text-emerald-600 dark:text-emerald-400 text-sm font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shrink-0">
              {wordsPerDay} parole/giorno
            </span>
          </div>
          <input
            id="xp-demo-words-slider"
            type="range"
            min={5}
            max={180}
            step={5}
            value={wordsPerDay}
            onChange={(e) => setWordsPerDay(Number(e.target.value))}
            aria-label="Numero di parole richiamate correttamente al giorno"
            className="w-full accent-emerald-600 cursor-pointer"
          />
        </div>

        <div>
          <span className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-2">
            Orizzonte di studio costante:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={daysCount === d}
                onClick={() => setDaysCount(d)}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center ${
                  daysCount === d
                    ? 'bg-emerald-600 text-white shadow-xs font-bold'
                    : 'bg-gray-100 dark:bg-neutral-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-neutral-600'
                }`}
              >
                {d} giorni
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 rounded-xl bg-white/60 dark:bg-neutral-800/60 border border-gray-200/50 dark:border-neutral-700/50 text-center">
          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 block">
            Guadagno Giornaliero
          </span>
          <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400">
            +{totalDailyXp} XP
          </span>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 block mt-0.5">
            {rawDailyXp > DAILY_XP_CAP
              ? `Cap giornaliero raggiunto (${DAILY_XP_CAP} XP)`
              : `${wordsPerDay} × ${XP_PER_WORD} XP`}
          </span>
        </div>

        <div className="p-3 rounded-xl bg-white/60 dark:bg-neutral-800/60 border border-gray-200/50 dark:border-neutral-700/50 text-center">
          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 block">
            Livello in {daysCount} giorni
          </span>
          <span className="text-xl font-black font-mono text-violet-600 dark:text-violet-400">
            Livello {projectedLevel}
          </span>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 block mt-0.5">
            Totale: {totalPeriodXp.toLocaleString('it-IT')} XP
          </span>
        </div>

        <div className="p-3 rounded-xl bg-white/60 dark:bg-neutral-800/60 border border-gray-200/50 dark:border-neutral-700/50 text-center">
          <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400 block">
            Bioma Raggiunto
          </span>
          <span
            className={`text-sm font-bold block truncate bg-gradient-to-r ${projectedBiome.textGradient} bg-clip-text text-transparent`}
          >
            {projectedBiome.name}
          </span>
          <span
            className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold block mt-0.5 truncate"
            title={`Prossimo: ${nextBiome.name} (Lvl ${nextBiomeLevel})`}
          >
            {nextBiome.name} (Lvl {nextBiomeLevel}) in ~{daysToNextBiome}g
          </span>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   5. ArticleActionCTA (Universal Bottom Action Banner)
   ========================================================================= */

export interface ArticleActionCTAProps {
  title: string;
  description: string;
  buttonText: string;
  targetTab?: 'dashboard' | 'profile' | 'settings';
  action?: 'focus-editor' | 'scroll-biomes' | 'scroll-review' | 'scroll-study-hub';
  badge?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export function ArticleActionCTA({
  title,
  description,
  buttonText,
  targetTab = 'dashboard',
  action = 'focus-editor',
  badge = '100% Gratuito & Privato',
  icon: Icon = PenTool,
}: ArticleActionCTAProps) {
  const handleClick = useCallback(() => {
    window.dispatchEvent(new CustomEvent('memo:close-news-modal'));

    const tabMap: Record<string, number> = {
      dashboard: 0,
      profile: 1,
      news: 2,
      settings: 3,
    };
    const tabIndex = tabMap[targetTab] ?? 0;

    window.dispatchEvent(
      new CustomEvent('memo:navigate-tab', {
        detail: { tabIndex, action },
      })
    );
  }, [targetTab, action]);

  return (
    <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-violet-600/10 via-fuchsia-600/10 to-transparent dark:from-violet-950/40 dark:via-fuchsia-950/20 dark:to-neutral-900/60 border border-violet-200/80 dark:border-violet-800/50 shadow-sm not-prose text-gray-900 dark:text-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="space-y-1.5 text-center sm:text-left">
        <div className="flex items-center justify-center sm:justify-start gap-2">
          <span className="p-1 rounded-md bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-300">
            <Icon className="w-4 h-4" />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            {badge}
          </span>
        </div>
        <h4 className="text-base sm:text-lg font-black tracking-tight text-gray-900 dark:text-white">
          {title}
        </h4>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 max-w-md">{description}</p>
      </div>

      <button
        type="button"
        onClick={handleClick}
        className="w-full sm:w-auto px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer shrink-0"
      >
        <span>{buttonText}</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
