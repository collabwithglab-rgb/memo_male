'use client';

import React, { memo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

export interface NewsEasterEggsProps {
  mounted: boolean;
  isPatch: boolean;
  showBocciato: boolean;
  onCloseBocciato: () => void;
  clickedOption: 'balbetta' | 'scena-muta' | null;
  onOptionClick: (opt: 'balbetta' | 'scena-muta') => void;
  isInterrogazione: boolean;
  onCloseInterrogazione: () => void;
  show30L: boolean;
  onClose30L: () => void;
  showAttachment: boolean;
  onCloseAttachment: () => void;
  showPanicNote: boolean;
  onClosePanicNote: () => void;
  panicText: string;
  onPanicTextChange: (text: string) => void;
}

/** Illustrazione SVG locale stile Polaroid "Mood sessione" (zero richieste esterne) */
function SessionMoodSvg() {
  return (
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full bg-slate-900 text-slate-100 rounded-sm"
      role="img"
      aria-label="Illustrazione umoristica mood sessione d'esame"
    >
      <defs>
        <linearGradient id="desk-glow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#desk-glow)" />
      {/* Luna & 03:47 */}
      <circle cx="164" cy="34" r="14" fill="#fde68a" opacity="0.9" />
      <circle cx="170" cy="30" r="12" fill="#1e1b4b" />
      <text x="16" y="34" fill="#94a3b8" fontFamily="monospace" fontSize="13" fontWeight="bold">
        03:47 AM
      </text>
      {/* Pila di libri */}
      <rect x="20" y="138" width="54" height="14" rx="2" fill="#3b82f6" />
      <rect x="24" y="124" width="50" height="14" rx="2" fill="#8b5cf6" />
      <rect x="18" y="110" width="56" height="14" rx="2" fill="#10b981" />
      {/* Tazza di caffè fumante */}
      <path d="M132 104 Q138 92 132 82" stroke="#cbd5e1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M144 102 Q150 90 144 80" stroke="#cbd5e1" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="122" y="112" width="38" height="40" rx="6" fill="#f8fafc" />
      <path d="M160 120 h10 a8 8 0 0 1 0 18 h-10" stroke="#f8fafc" strokeWidth="4" fill="none" />
      <text x="128" y="137" fill="#0f172a" fontFamily="monospace" fontSize="10" fontWeight="bold">
        CAF×5
      </text>
      {/* Faccina stanca */}
      <circle cx="96" cy="84" r="24" fill="#fde68a" />
      <line x1="85" y1="80" x2="91" y2="80" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
      <line x1="101" y1="80" x2="107" y2="80" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
      <path d="M88 94 Q96 89 104 94" stroke="#1e293b" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* Scrivania */}
      <rect x="0" y="152" width="200" height="48" fill="#1e293b" />
      <text x="100" y="180" textAnchor="middle" fill="#a78bfa" fontFamily="monospace" fontSize="11" fontWeight="bold">
        ACTIVE RECALL = SALVEZZA
      </text>
    </svg>
  );
}

export const NewsEasterEggs = memo(function NewsEasterEggs({
  mounted,
  isPatch,
  showBocciato,
  onCloseBocciato,
  clickedOption,
  onOptionClick,
  isInterrogazione,
  onCloseInterrogazione,
  show30L,
  onClose30L,
  showAttachment,
  onCloseAttachment,
  showPanicNote,
  onClosePanicNote,
  panicText,
  onPanicTextChange,
}: NewsEasterEggsProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!showBocciato && !isInterrogazione && !show30L) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showBocciato) onCloseBocciato();
      if (isInterrogazione) onCloseInterrogazione();
      if (show30L) onClose30L();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBocciato, isInterrogazione, show30L, onCloseBocciato, onCloseInterrogazione, onClose30L]);

  if (!mounted || typeof document === 'undefined') return null;

  return (
    <>
      {/* Polaroid locale "Mood sessione" */}
      <AnimatePresence>
        {showAttachment && !isPatch && (
          <motion.div
            initial={{ opacity: 0, rotate: -14, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 4, scale: 1 }}
            exit={{ opacity: 0, rotate: -14, scale: 0.7 }}
            className="absolute top-20 sm:top-28 right-4 sm:right-12 z-50 p-3 bg-white dark:bg-neutral-900 shadow-2xl border border-gray-200 dark:border-neutral-700 pointer-events-auto rounded-sm"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-12 h-5 bg-yellow-200/90 rotate-2 shadow-sm border border-yellow-300/50" />
            <button
              type="button"
              onClick={onCloseAttachment}
              aria-label="Chiudi allegato"
              className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-gray-900 text-white flex items-center justify-center shadow-md hover:bg-gray-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <div className="w-40 h-40 sm:w-48 sm:h-48 relative overflow-hidden">
              <SessionMoodSvg />
            </div>
            <p className="text-center font-mono font-bold text-sm mt-2.5 text-gray-800 dark:text-neutral-200">
              Mood sessione
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Post-it Appunti Disperati (dimensioni sicure anche con tastiera mobile o landscape) */}
      <AnimatePresence>
        {showPanicNote && !isPatch && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.92 }}
            className="absolute bottom-20 sm:bottom-24 inset-x-4 sm:inset-x-auto sm:right-8 sm:w-72 h-52 sm:h-64 max-h-[52dvh] bg-yellow-100 shadow-2xl border border-yellow-300 z-50 p-4 flex flex-col pointer-events-auto rounded-2xl"
          >
            <div className="flex justify-between items-center mb-2.5 border-b border-yellow-300/60 pb-2 shrink-0">
              <span className="font-bold text-sm text-yellow-900 uppercase tracking-wider">
                Appunti disperati
              </span>
              <button
                type="button"
                onClick={onClosePanicNote}
                className="w-8 h-8 rounded-full flex items-center justify-center text-yellow-900 hover:text-red-600 hover:bg-yellow-200/70 transition-colors cursor-pointer"
                aria-label="Chiudi appunti disperati"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              autoFocus
              value={panicText}
              onChange={(e) => {
                const charCount = e.target.value.length;
                onPanicTextChange('A'.repeat(charCount));
              }}
              placeholder="Scrivi qui i tuoi riassunti..."
              className="w-full flex-1 bg-transparent resize-none focus:outline-none text-red-600 font-black text-xl sm:text-2xl break-all"
              style={{ lineHeight: '1.2' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* OVERLAY FULLSCREEN VIA PORTAL */}
      {createPortal(
        <AnimatePresence>
          {showBocciato && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Modalità Professore Pignolo"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseBocciato}
              className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
            >
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.35, type: 'spring' }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-2xl rounded-2xl w-full max-w-sm overflow-hidden z-20 relative"
              >
                <div className="bg-gray-100 dark:bg-neutral-800 px-4 py-3 border-b border-gray-200 dark:border-neutral-700 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl" aria-hidden="true">🧐</span>
                    <span className="font-bold text-gray-900 dark:text-white">Professore Pignolo</span>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseBocciato}
                    aria-label="Chiudi dialogo"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-200 dark:hover:bg-neutral-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-6">
                  <p className="text-gray-800 dark:text-gray-200 font-medium text-lg leading-snug">
                    &ldquo;Sì, il concetto è giusto... ma mi saprebbe contestualizzare la risposta
                    partendo dal Big Bang?&rdquo;
                  </p>
                  <div className="mt-6 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => !clickedOption && onOptionClick('balbetta')}
                      className={`w-full font-semibold py-3 px-4 rounded-lg text-center transition-all duration-300 cursor-pointer ${
                        clickedOption === 'balbetta'
                          ? 'bg-red-500 text-white scale-95 shadow-inner'
                          : clickedOption
                          ? 'opacity-50 cursor-not-allowed bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400'
                          : 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 hover:bg-violet-200 dark:hover:bg-violet-900/50'
                      }`}
                    >
                      {clickedOption === 'balbetta'
                        ? 'Ehm... cioè... in pratica... 📉'
                        : 'Balbetta qualcosa'}
                    </button>
                    <button
                      type="button"
                      onClick={() => !clickedOption && onOptionClick('scena-muta')}
                      className={`w-full font-semibold py-3 px-4 rounded-lg text-center transition-all duration-300 cursor-pointer ${
                        clickedOption === 'scena-muta'
                          ? 'bg-red-500 text-white scale-95 shadow-inner'
                          : clickedOption
                          ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-neutral-800 text-gray-500 dark:text-gray-400'
                          : 'bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-neutral-700'
                      }`}
                    >
                      {clickedOption === 'scena-muta' ? '*rumore di grilli* 🦗' : 'Fai scena muta'}
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Il timbro BOCCIATO appare SOLO dopo che l'utente sceglie una risposta */}
              {clickedOption && (
                <motion.div
                  initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 3 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    opacity: { duration: 0.12 },
                    scale: { type: 'spring', stiffness: 220, damping: 14 },
                  }}
                  className="absolute bottom-14 sm:bottom-20 z-30 pointer-events-none"
                >
                  <div
                    className="border-4 sm:border-8 border-red-600 text-red-600 font-black text-4xl sm:text-6xl px-5 py-3 sm:px-6 sm:py-4 rounded-xl rotate-[-10deg] uppercase tracking-widest shadow-[0_0_50px_rgba(220,38,38,0.5)] backdrop-blur-sm bg-white/85 whitespace-nowrap"
                  >
                    Bocciato!
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {isInterrogazione && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Interrogazione a sorpresa"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={onCloseInterrogazione}
              className="fixed inset-0 z-[150] bg-black/95 flex flex-col items-center justify-center backdrop-blur-xl overflow-hidden p-4 cursor-pointer"
            >
              <button
                type="button"
                onClick={onCloseInterrogazione}
                aria-label="Chiudi animazione interrogazione"
                className="absolute top-4 right-4 z-50 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Chiudi</span>
              </button>

              {!prefersReducedMotion && (
                <motion.div
                  animate={{ x: ['-15%', '15%', '-8%', '10%', '0%'], opacity: [0.3, 0.55, 0.3] }}
                  transition={{ duration: 4, repeat: Infinity, repeatType: 'mirror' }}
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] sm:w-[900px] h-[600px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.15)_0%,transparent_70%)] pointer-events-none"
                />
              )}

              {prefersReducedMotion ? (
                <div className="flex flex-col items-center text-center gap-6">
                  <div className="bg-red-600 text-white font-black text-5xl sm:text-7xl px-10 py-6 uppercase border-8 border-red-900 rounded-2xl">
                    TOCCA A TE
                  </div>
                  <div className="bg-white text-black px-8 py-4 rounded-2xl font-bold text-xl sm:text-2xl shadow-2xl">
                    Buona fortuna. 💀
                  </div>
                </div>
              ) : (
                <>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: [0, 1, 1, 0], scale: [0.9, 1, 1, 1.08] }}
                    transition={{ duration: 2.4, times: [0, 0.15, 0.85, 1] }}
                    className="absolute flex flex-col items-center text-center px-6 pointer-events-none"
                  >
                    <div className="text-gray-400 font-mono text-sm sm:text-xl mb-3 sm:mb-6 uppercase tracking-[0.3em] flex items-center gap-3">
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                      Silenzio in aula
                    </div>
                    <div className="text-white font-black text-3xl sm:text-6xl leading-tight">
                      Il prof sta scorrendo
                      <br />
                      il registro...
                    </div>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, scale: 0.3 }}
                    animate={{ opacity: [0, 0, 1], scale: [0.3, 0.3, 1] }}
                    transition={{ duration: 2.7, times: [0, 0.85, 1] }}
                    className="absolute flex flex-col items-center pointer-events-none"
                  >
                    <div className="bg-red-600 text-white font-black text-[12vw] sm:text-6xl md:text-8xl px-8 py-6 text-center uppercase shadow-[0_0_120px_rgba(220,38,38,0.8)] border-8 border-red-900 rotate-[-4deg] leading-none">
                      TOCCA
                      <br />A TE
                    </div>
                    <motion.div
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 3.1, type: 'spring' }}
                      className="mt-10 bg-white text-black px-8 py-4 rounded-2xl font-bold text-2xl sm:text-3xl shadow-2xl flex items-center gap-3"
                    >
                      <span>Buona fortuna.</span>
                      <span className="text-3xl">💀</span>
                    </motion.div>
                  </motion.div>
                </>
              )}
            </motion.div>
          )}

          {show30L && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Passa l'esame con 30L"
              initial={{ opacity: 0, y: -40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              onClick={onClose30L}
              className="fixed inset-0 z-[150] flex flex-col items-center justify-center p-4 bg-yellow-500/20 backdrop-blur-md cursor-pointer"
            >
              <div className="drop-shadow-[0_0_60px_rgba(250,204,21,0.9)]">
                <svg width="360" height="200" viewBox="0 0 400 240" className="overflow-visible max-w-full">
                  <defs>
                    <linearGradient id="gold-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#fef08a" />
                      <stop offset="50%" stopColor="#facc15" />
                      <stop offset="100%" stopColor="#ca8a04" />
                    </linearGradient>
                  </defs>
                  <text
                    x="50%"
                    y="50%"
                    dominantBaseline="middle"
                    textAnchor="middle"
                    fill="url(#gold-grad)"
                    stroke="#b45309"
                    strokeWidth="8"
                    strokeLinejoin="round"
                    className="font-black"
                    style={{ fontSize: '168px', paintOrder: 'stroke fill' }}
                  >
                    30L
                  </text>
                </svg>
              </div>

              <motion.div
                initial={{ opacity: 0, scale: 0.7, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: prefersReducedMotion ? 0 : 1.1, type: 'spring', bounce: 0.4 }}
                className="mt-4 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border-2 border-red-500/50 shadow-[0_20px_60px_rgba(220,38,38,0.35)] px-6 sm:px-10 py-5 rounded-3xl flex items-center gap-4 sm:gap-6 max-w-xl"
              >
                <span className="text-5xl sm:text-6xl shrink-0" aria-hidden="true">🤡</span>
                <div className="flex flex-col">
                  <span className="text-gray-900 dark:text-white font-black text-3xl sm:text-5xl leading-none">
                    ILLUSO.
                  </span>
                  <span className="text-gray-600 dark:text-gray-400 font-bold text-lg sm:text-2xl mt-1">
                    Torna a studiare.
                  </span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
});
