'use client';

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, PanInfo, type Variants } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowDownToLine,
  Smartphone,
  Monitor,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';
import Image from 'next/image';
import type { PwaPlatform } from '@/hooks/usePwaInstallState';
import { RELEASES_URL } from '@/config/appConfig';

interface PwaTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptInstall?: boolean;
  platform?: PwaPlatform;
  onTriggerNativeInstall?: () => Promise<boolean>;
}

interface TutorialStep {
  step: number;
  title: string;
  badge: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
}

const IOS_STEPS: TutorialStep[] = [
  {
    step: 1,
    badge: 'Passo 1 di 3',
    title: 'Apri il menu del browser',
    description:
      'In Safari (o nel browser mobile), tocca il pulsante Condividi o i tre puntini nella barra degli strumenti.',
    imageSrc: '/pwa-tutorial/step1.webp',
    imageAlt: 'Schermata browser con evidenziato il menu del browser',
  },
  {
    step: 2,
    badge: 'Passo 2 di 3',
    title: 'Condividi la pagina',
    description:
      'Dal menu che compare, premi sulla voce "Condividi" con l\'icona della freccia verso l\'alto.',
    imageSrc: '/pwa-tutorial/step2.webp',
    imageAlt: 'Menu opzioni con evidenziato il pulsante Condividi',
  },
  {
    step: 3,
    badge: 'Passo 3 di 3',
    title: 'Aggiungi alla schermata Home',
    description:
      'Scorri il pannello e tocca "Aggiungi alla schermata Home" per usare Memo Male a schermo intero e 100% offline.',
    imageSrc: '/pwa-tutorial/step3.webp',
    imageAlt: 'Pannello di condivisione con evidenziato Aggiungi alla schermata Home',
  },
];

const slideVariants: Variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 36 : -36,
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: 'spring' as const, stiffness: 340, damping: 30 },
      opacity: { duration: 0.22, ease: 'easeOut' },
      scale: { duration: 0.22, ease: 'easeOut' },
    },
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -36 : 36,
    opacity: 0,
    scale: 0.98,
    transition: {
      x: { type: 'spring' as const, stiffness: 340, damping: 30 },
      opacity: { duration: 0.18, ease: 'easeIn' },
      scale: { duration: 0.18, ease: 'easeIn' },
    },
  }),
};

const emptySubscribe = () => () => {};

export function PwaTutorialModal({
  isOpen,
  onClose,
  canPromptInstall = false,
  platform = 'desktop',
  onTriggerNativeInstall,
}: PwaTutorialModalProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [restartKey, setRestartKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showIosGuideOnOther, setShowIosGuideOnOther] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const showVisualGuide = platform === 'ios' || showIosGuideOnOther;

  const closeResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastStepChangeAtRef = useRef<number>(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    return () => {
      if (closeResetTimerRef.current) clearTimeout(closeResetTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    onClose();
    if (closeResetTimerRef.current) clearTimeout(closeResetTimerRef.current);
    closeResetTimerRef.current = setTimeout(() => {
      setCurrentStep(0);
      setDirection(1);
      setRestartKey(0);
      setIsPaused(false);
      setShowIosGuideOnOther(false);
    }, 250);
  }, [onClose]);

  const goToStep = useCallback(
    (newStep: number, dir?: number) => {
      const computedDir = dir !== undefined ? dir : newStep >= currentStep ? 1 : -1;
      lastStepChangeAtRef.current = Date.now();
      setDirection(computedDir);
      setCurrentStep(newStep);
      setRestartKey((k) => k + 1);
    },
    [currentStep]
  );

  const handleNext = useCallback(() => {
    if (!showVisualGuide) {
      handleClose();
      return;
    }
    if (currentStep < IOS_STEPS.length - 1) {
      goToStep(currentStep + 1, 1);
    } else {
      handleClose();
    }
  }, [showVisualGuide, currentStep, goToStep, handleClose]);

  const handlePrev = useCallback(() => {
    if (!showVisualGuide) return;
    if (currentStep > 0) {
      goToStep(currentStep - 1, -1);
    }
  }, [showVisualGuide, currentStep, goToStep]);

  const handleProgressComplete = useCallback(() => {
    if (isPaused || !showVisualGuide || prefersReducedMotion) return;
    // Protezione contro scatti rapidi indotti da override CSS di animation-duration
    const now = Date.now();
    if (now - lastStepChangeAtRef.current < 500) return;
    lastStepChangeAtRef.current = now;
    setDirection(1);
    setCurrentStep((prev) => (prev < IOS_STEPS.length - 1 ? prev + 1 : 0));
    setRestartKey((k) => k + 1);
  }, [isPaused, showVisualGuide, prefersReducedMotion]);

  // Focus trap, ripristino focus e scorciatoie tastiera
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const focusTimer = setTimeout(() => {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusable?.[0]?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        return;
      }
      if (showVisualGuide && e.key === 'ArrowRight') {
        handleNext();
        return;
      }
      if (showVisualGuide && e.key === 'ArrowLeft') {
        handlePrev();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, showVisualGuide, handleClose, handleNext, handlePrev]);

  const handleDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipeThreshold = 40;
    if (info.offset.x < -swipeThreshold) {
      handleNext();
    } else if (info.offset.x > swipeThreshold) {
      handlePrev();
    }
  };

  const handleNativeInstall = async () => {
    if (!onTriggerNativeInstall) return;
    const accepted = await onTriggerNativeInstall();
    if (accepted) {
      handleClose();
    }
  };

  if (!isClient) return null;

  const current = IOS_STEPS[currentStep];

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-tutorial-title"
        >
          {/* Sfondo oscurato con blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-md cursor-pointer"
            onClick={handleClose}
          />

          {/* Finestra Principale compatibile anche con landscape compatto */}
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 14 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="relative w-full max-w-sm sm:max-w-md max-h-[90dvh] bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-neutral-800 overflow-hidden flex flex-col z-10 my-auto"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            onTouchCancel={() => setIsPaused(false)}
          >
            {/* Header del Modal */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-neutral-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <ArrowDownToLine className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="pwa-tutorial-title" className="text-sm sm:text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    Installa Memo Male
                  </h3>
                  <p className="text-[11px] text-gray-500 dark:text-neutral-400">
                    Usala come app veloce, offline e con aggiornamenti automatici
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                aria-label="Chiudi guida installazione"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Corpo scrollabile */}
            <div className="p-4 sm:p-5 flex flex-col items-center select-none overflow-y-auto modal-scrollbar">
              {/* Installazione nativa 1-click su Android / Desktop Chrome & Edge */}
              {canPromptInstall && onTriggerNativeInstall && (
                <div className="w-full mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-col gap-2.5 text-center">
                  <p className="text-xs text-amber-900 dark:text-amber-200 font-medium">
                    Il tuo browser supporta l&apos;installazione diretta con un clic!
                  </p>
                  <button
                    type="button"
                    onClick={handleNativeInstall}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white text-xs font-bold shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowDownToLine className="w-4 h-4" />
                    Installa ora sul dispositivo
                  </button>
                </div>
              )}

              {/* Istruzioni mirate per Computer (Desktop) */}
              {platform === 'desktop' && (
                <div className="w-full space-y-3 mb-3">
                  <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 text-left space-y-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                      <Monitor className="w-4 h-4 text-accent shrink-0" />
                      <span>App Desktop (Windows &amp; macOS)</span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-neutral-300 leading-relaxed">
                      Puoi scaricare l&apos;applicazione nativa leggera (con aggiornamenti automatici) oppure installare la versione web PWA dal browser: clicca l&apos;icona di installazione nella barra degli indirizzi di Chrome/Edge (o su Safari macOS: <strong>File → Aggiungi al Dock</strong>).
                    </p>
                    <a
                      href={RELEASES_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline pt-0.5"
                    >
                      Scarica installer Desktop su GitHub Releases
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}

              {/* Istruzioni mirate per Android */}
              {platform === 'android' && !canPromptInstall && (
                <div className="w-full mb-3.5 p-3.5 rounded-2xl bg-gray-50 dark:bg-neutral-800/70 border border-gray-200/70 dark:border-neutral-700/70 flex items-start gap-2.5 text-left">
                  <Smartphone className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-600 dark:text-neutral-300 leading-relaxed">
                    Su Android Chrome o Edge apri il menu (<strong>⋮</strong>) in alto a destra e tocca <strong>&ldquo;Installa app&rdquo;</strong> o <strong>&ldquo;Aggiungi a schermata Home&rdquo;</strong>. L&apos;app funzionerà a schermo intero e 100% offline.
                  </p>
                </div>
              )}

              {/* Su Desktop/Android la guida iPhone è secondaria ed espandibile */}
              {platform !== 'ios' && (
                <button
                  type="button"
                  onClick={() => setShowIosGuideOnOther((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gray-50/80 dark:bg-neutral-800/50 hover:bg-gray-100 dark:hover:bg-neutral-800 border border-gray-200/70 dark:border-neutral-700/70 text-xs font-medium text-gray-700 dark:text-neutral-300 transition-colors cursor-pointer mb-3"
                  aria-expanded={showIosGuideOnOther}
                >
                  <span className="flex items-center gap-2">
                    <Smartphone className="w-3.5 h-3.5 text-amber-500" />
                    Guida installazione su iPhone / iPad (Safari)
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${showIosGuideOnOther ? 'rotate-180' : ''}`}
                  />
                </button>
              )}

              {/* Guida visiva iOS a 3 passi */}
              {showVisualGuide && (
                <>
                  <div className="flex items-center justify-between w-full mb-3">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/50">
                      {current.badge}
                    </span>
                    <span className="text-[11px] text-gray-400 dark:text-neutral-500 flex items-center gap-1">
                      <Smartphone className="w-3 h-3" />
                      Scorri o usa le frecce
                    </span>
                  </div>

                  <div className="w-full relative flex items-center justify-center cursor-grab active:cursor-grabbing group overflow-hidden">
                    <motion.div
                      drag="x"
                      dragDirectionLock
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.2}
                      onDragEnd={handleDragEnd}
                      className="relative w-full h-[230px] sm:h-[290px] rounded-2xl overflow-hidden border border-gray-200/80 dark:border-neutral-800 bg-gray-50/70 dark:bg-neutral-950/70 flex items-center justify-center shadow-inner"
                    >
                      <AnimatePresence mode="wait" custom={direction}>
                        <motion.div
                          key={currentStep}
                          custom={direction}
                          variants={slideVariants}
                          initial="enter"
                          animate="center"
                          exit="exit"
                          className="w-full h-full flex items-center justify-center p-3"
                        >
                          <Image
                            src={current.imageSrc}
                            alt={current.imageAlt}
                            width={500}
                            height={600}
                            draggable={false}
                            className="max-h-full max-w-full w-auto h-auto object-contain rounded-xl drop-shadow-sm select-none"
                          />
                        </motion.div>
                      </AnimatePresence>

                      {currentStep > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePrev();
                          }}
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-neutral-800/90 shadow-md border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-200 flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-105 transition-all cursor-pointer z-10"
                          aria-label="Passo precedente"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      )}

                      {currentStep < IOS_STEPS.length - 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNext();
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 dark:bg-neutral-800/90 shadow-md border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-200 flex items-center justify-center opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:scale-105 transition-all cursor-pointer z-10"
                          aria-label="Passo successivo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </motion.div>
                  </div>

                  <div className="w-full text-center mt-3.5 px-1 min-h-[64px] flex flex-col justify-center">
                    <h4 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white transition-opacity duration-200">
                      {current.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-neutral-300 mt-1 leading-relaxed">
                      {current.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2 mt-3.5 py-1">
                    {IOS_STEPS.map((step, idx) => {
                      const isActive = idx === currentStep;
                      return (
                        <button
                          key={step.step}
                          type="button"
                          onClick={() => goToStep(idx)}
                          className={`relative h-2 transition-all duration-300 ease-out rounded-full cursor-pointer focus:outline-none ${
                            isActive
                              ? 'w-10 bg-amber-500/20 dark:bg-amber-400/25 overflow-hidden ring-1 ring-amber-500/30'
                              : 'w-2.5 bg-gray-200 dark:bg-neutral-700 hover:bg-gray-300 dark:hover:bg-neutral-600 hover:scale-125'
                          }`}
                          aria-label={`Vai al passo ${step.step}`}
                          aria-current={isActive ? 'step' : undefined}
                        >
                          {isActive &&
                            (prefersReducedMotion ? (
                              <div className="h-full w-full bg-amber-500 dark:bg-amber-400 rounded-full" />
                            ) : (
                              <div
                                key={`progress-fill-${currentStep}-${restartKey}`}
                                className="h-full w-full bg-amber-500 dark:bg-amber-400 rounded-full origin-left will-change-transform"
                                style={{
                                  animation: 'pwa-story-fill 8s linear forwards',
                                  animationPlayState: isPaused ? 'paused' : 'running',
                                }}
                                onAnimationEnd={handleProgressComplete}
                              />
                            ))}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Footer con Azioni */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50/80 dark:bg-neutral-900/80 border-t border-gray-100 dark:border-neutral-800 shrink-0">
              <button
                type="button"
                onClick={handlePrev}
                disabled={!showVisualGuide || currentStep === 0}
                className={`text-xs font-semibold px-3 py-2 rounded-lg transition-colors cursor-pointer ${
                  !showVisualGuide || currentStep === 0
                    ? 'opacity-0 pointer-events-none'
                    : 'text-gray-600 dark:text-neutral-300 hover:bg-gray-200 dark:hover:bg-neutral-800'
                }`}
              >
                Indietro
              </button>

              <button
                type="button"
                onClick={handleNext}
                className="text-xs font-bold px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {!showVisualGuide || currentStep === IOS_STEPS.length - 1 ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Ho capito!
                  </>
                ) : (
                  <>
                    Avanti
                    <ChevronRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
