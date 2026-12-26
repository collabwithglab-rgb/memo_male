'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  History,
  Monitor,
  RefreshCw,
  FileText,
  Zap,
  ShieldCheck,
} from 'lucide-react';
import type { PatchHighlightIcon, PatchPost } from '@/data/newsData';

export interface WhatsNewModalProps {
  isOpen: boolean;
  version: string;
  previousVersion?: string | null;
  patchPost?: PatchPost;
  onClose: () => void;
  onOpenChangelogHistory: () => void;
}

const emptySubscribe = () => () => {};

const HIGHLIGHT_STYLES: Record<
  PatchHighlightIcon,
  { Icon: React.ElementType; chipClass: string }
> = {
  desktop: {
    Icon: Monitor,
    chipClass: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400 ring-sky-200/60 dark:ring-sky-800/50',
  },
  updater: {
    Icon: RefreshCw,
    chipClass: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400 ring-violet-200/60 dark:ring-violet-800/50',
  },
  files: {
    Icon: FileText,
    chipClass: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400 ring-amber-200/60 dark:ring-amber-800/50',
  },
  sparkles: {
    Icon: Sparkles,
    chipClass: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/50 dark:text-fuchsia-400 ring-fuchsia-200/60 dark:ring-fuchsia-800/50',
  },
  zap: {
    Icon: Zap,
    chipClass: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 ring-rose-200/60 dark:ring-rose-800/50',
  },
  shield: {
    Icon: ShieldCheck,
    chipClass: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400 ring-emerald-200/60 dark:ring-emerald-800/50',
  },
};

/**
 * Pop-up compatto e chiaro "Novità in Memo Male" mostrato al primo avvio dopo un aggiornamento
 * (sia Desktop Tauri che PWA/Web) e riapribile dalle Impostazioni.
 */
export function WhatsNewModal({
  isOpen,
  version,
  previousVersion,
  patchPost,
  onClose,
  onOpenChangelogHistory,
}: WhatsNewModalProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const primaryBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const timer = setTimeout(() => {
      primaryBtnRef.current?.focus();
    }, 40);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isClient) return null;

  const highlights = patchPost?.highlights ?? [];

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="whats-new-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
          />

          {/* Compact Bright Dialog Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-[420px] max-h-[85dvh] flex flex-col bg-white dark:bg-neutral-900 rounded-2xl border border-gray-200/80 dark:border-neutral-800 shadow-2xl overflow-hidden"
          >
            {/* Header chiaro e compatto */}
            <div className="relative px-4 pt-4 pb-3 bg-gradient-to-b from-violet-50/85 to-white dark:from-violet-950/30 dark:to-neutral-900 shrink-0">
              <button
                type="button"
                onClick={onClose}
                aria-label="Chiudi finestra novità"
                className="absolute top-3 right-3 p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-neutral-200 hover:bg-gray-100/90 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-100/80 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[11px] font-bold tracking-wide mb-2">
                <Sparkles className="w-3 h-3" />
                <span>v{version}</span>
              </div>

              <h2
                id="whats-new-modal-title"
                className="text-base font-bold text-gray-900 dark:text-white leading-snug pr-7"
              >
                Novità in Memo Male
              </h2>
              <p className="text-xs text-gray-500 dark:text-neutral-400 mt-0.5">
                {previousVersion
                  ? `Aggiornato dalla v${previousVersion} — ecco cosa cambia.`
                  : 'Ecco le principali novità di questa versione.'}
              </p>
            </div>

            {/* Body: elenco pulito delle vere novità */}
            <div className="px-4 py-3 overflow-y-auto modal-scrollbar space-y-2">
              {highlights.length > 0 ? (
                highlights.map((item) => {
                  const { Icon, chipClass } = HIGHLIGHT_STYLES[item.icon] ?? HIGHLIGHT_STYLES.sparkles;
                  return (
                    <div
                      key={item.title}
                      className="flex items-start gap-3 p-2.5 rounded-xl bg-gray-50/90 dark:bg-neutral-800/50 border border-gray-100 dark:border-neutral-800"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg ring-1 flex items-center justify-center shrink-0 mt-0.5 ${chipClass}`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-[13px] font-semibold text-gray-900 dark:text-white leading-tight">
                          {item.title}
                        </h3>
                        <p className="text-xs text-gray-600 dark:text-neutral-400 leading-relaxed mt-0.5">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-3 rounded-xl bg-gray-50/90 dark:bg-neutral-800/50 border border-gray-100 dark:border-neutral-800 text-xs text-gray-600 dark:text-neutral-300 leading-relaxed">
                  {patchPost?.preview ??
                    `Memo Male è stato aggiornato alla versione v${version}. Scopri tutti i dettagli nello storico della Bacheca Novità.`}
                </div>
              )}
            </div>

            {/* Footer compatto */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-gray-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
              <button
                type="button"
                onClick={onOpenChangelogHistory}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:text-gray-800 dark:text-neutral-400 dark:hover:text-neutral-200 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                Dettagli in Bacheca
              </button>
              <button
                ref={primaryBtnRef}
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-accent text-white hover:opacity-90 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
              >
                Ho capito
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
