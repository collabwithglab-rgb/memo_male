'use client';

import React, { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export interface NewsEasterEggsProps {
  mounted: boolean;
  isPatch: boolean;
  showPanicNote: boolean;
  onClosePanicNote: () => void;
  panicText: string;
  onPanicTextChange: (text: string) => void;
}

export const NewsEasterEggs = memo(function NewsEasterEggs({
  mounted,
  isPatch,
  showPanicNote,
  onClosePanicNote,
  panicText,
  onPanicTextChange,
}: NewsEasterEggsProps) {
  if (!mounted || typeof document === 'undefined') return null;

  return (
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
  );
});
