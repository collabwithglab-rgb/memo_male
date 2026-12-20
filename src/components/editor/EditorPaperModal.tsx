'use client';

import React, { useMemo, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Grid3X3,
  AlignJustify,
  Square,
  X,
  Type,
  EyeOff,
  SunMedium,
  FileText,
  Clock,
} from 'lucide-react';
import {
  useSettingsStore,
  type FontFamily,
  type ObscureStyle,
} from '@/store/settingsStore';
import {
  PAPER_METRICS,
  type PaperType,
  type PaperScale,
  type PaperTone,
  type PaperContrast,
} from '@/types/paper';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const DATA_IMAGE_REGEX = /!\[[^\]]*\]\(data:image\/[^)]+\)/g;

export interface EditorPaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  content?: string;
  totalCloze?: number;
}

export const EditorPaperModal = React.memo(function EditorPaperModal({
  isOpen,
  onClose,
  content = '',
  totalCloze = 0,
}: EditorPaperModalProps) {
  const isClient = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  const paperType = useSettingsStore((s) => s.paperType);
  const paperScale = useSettingsStore((s) => s.paperScale);
  const paperTone = useSettingsStore((s) => s.paperTone);
  const paperContrast = useSettingsStore((s) => s.paperContrast);
  const fontFamily = useSettingsStore((s) => s.fontFamily);
  const obscureStyle = useSettingsStore((s) => s.obscureStyle);

  const setPaperType = useSettingsStore((s) => s.setPaperType);
  const setPaperScale = useSettingsStore((s) => s.setPaperScale);
  const setPaperTone = useSettingsStore((s) => s.setPaperTone);
  const setPaperContrast = useSettingsStore((s) => s.setPaperContrast);
  const setFontFamily = useSettingsStore((s) => s.setFontFamily);
  const setObscureStyle = useSettingsStore((s) => s.setObscureStyle);

  const paperTypes: { type: PaperType; label: string; icon: React.ReactNode }[] = [
    { type: 'grid', label: 'Quadretti', icon: <Grid3X3 className="w-3.5 h-3.5" /> },
    { type: 'lines', label: 'Righe', icon: <AlignJustify className="w-3.5 h-3.5" /> },
    { type: 'blank', label: 'Foglio Bianco', icon: <Square className="w-3.5 h-3.5" /> },
  ];

  const scales: PaperScale[] = ['small', 'medium', 'large'];

  const contrastLevels: { contrast: PaperContrast; label: string; lineClass: string }[] = [
    { contrast: 'subtle', label: 'Sottile', lineClass: 'h-[1px] opacity-40' },
    { contrast: 'standard', label: 'Standard', lineClass: 'h-[1.5px] opacity-75' },
    { contrast: 'bold', label: 'Marcata', lineClass: 'h-[2.5px] opacity-100' },
  ];

  const fontOptions: { id: FontFamily; label: string; fontClass: string }[] = [
    { id: 'sans', label: 'Moderno', fontClass: 'font-sans' },
    { id: 'serif', label: 'Editoriale', fontClass: 'font-serif' },
    { id: 'mono', label: 'Codice', fontClass: 'font-mono' },
    { id: 'legibility', label: 'Leggibile', fontClass: 'font-legibility' },
  ];

  const obscureOptions: {
    id: ObscureStyle;
    label: string;
    renderPreview: () => React.ReactNode;
  }[] = [
    {
      id: 'solid',
      label: 'Solido',
      renderPreview: () => (
        <span className="w-4 h-2 rounded-[2px] bg-gray-500 dark:bg-neutral-400 block shrink-0" />
      ),
    },
    {
      id: 'blur',
      label: 'Spoiler',
      renderPreview: () => (
        <span className="w-4 h-2 rounded-[2px] bg-gray-400/80 dark:bg-neutral-500/80 blur-[1px] block shrink-0" />
      ),
    },
    {
      id: 'minimal',
      label: 'Tratteggio',
      renderPreview: () => (
        <span className="w-4 h-0 border-b-2 border-dashed border-gray-600 dark:border-neutral-400 block shrink-0" />
      ),
    },
  ];

  const toneOptions: {
    id: PaperTone;
    label: string;
    sublabel: string;
    bgClass: string;
    borderClass: string;
  }[] = [
    {
      id: 'natural',
      label: 'Bianco Naturale',
      sublabel: 'Luce neutra',
      bgClass: 'bg-[#fdfcfb] dark:bg-[#0f0f0f]',
      borderClass: 'border-gray-200 dark:border-neutral-700',
    },
    {
      id: 'sepia',
      label: 'Carta Calda',
      sublabel: 'Avorio / Eye Care',
      bgClass: 'bg-[#fbf7ee] dark:bg-[#181613]',
      borderClass: 'border-amber-300/80 dark:border-amber-800/80',
    },
  ];

  // Calcola metriche solo quando la modale è aperta e rimuove data:image/... base64 prima del conteggio
  const { wordCount, readingTime, clozeCount } = useMemo(() => {
    if (!isOpen) {
      return { wordCount: 0, readingTime: '< 1 min', clozeCount: 0 };
    }
    const cleanText = content ? content.replace(DATA_IMAGE_REGEX, ' ').trim() : '';
    const words = cleanText ? cleanText.match(/[\p{L}\p{N}]+/gu) : null;
    const count = words ? words.length : 0;
    const rTime = count === 0 ? '< 1 min' : `~${Math.ceil(count / 200)} min`;
    const cCount = totalCloze > 0
      ? totalCloze
      : (cleanText.match(/(?<!\\)\[(?!\s*\]|\s*[xX]\s*\])[^\]\n]+\](?!\()/g)?.length || 0);

    return { wordCount: count, readingTime: rTime, clozeCount: cCount };
  }, [isOpen, content, totalCloze]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/25 sm:bg-transparent cursor-default"
            onClick={onClose}
            aria-hidden="true"
          />

          <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center sm:items-start sm:justify-end p-3 sm:p-6 sm:pt-20 editor-paper-modal-container">
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="pointer-events-auto w-full max-w-xs sm:max-w-sm bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-2xl rounded-2xl p-4 sm:p-5 space-y-4 max-h-[85dvh] overflow-y-auto modal-scrollbar editor-paper-modal-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="paper-modal-title"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-neutral-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-accent/10 text-accent">
                    <Grid3X3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 id="paper-modal-title" className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      Stile &amp; Rigatura Foglio
                    </h3>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Adatta testo, tonalità e studio
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  aria-label="Chiudi impostazioni foglio"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 1. Selezione Tipo Foglio */}
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Tipo di Pagina
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                  {paperTypes.map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      aria-pressed={paperType === item.type}
                      onClick={() => setPaperType(item.type)}
                      className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        paperType === item.type
                          ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                      }`}
                    >
                      {item.icon}
                      <span className="text-[11px] truncate max-w-full">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Selezione Scala & Contrasto */}
              {paperType !== 'blank' && (
                <div className="space-y-3 pt-0.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        Scala {paperType === 'grid' ? 'Quadretti' : 'Righe'}
                      </span>
                      <span className="text-[11px] text-accent font-medium">
                        {PAPER_METRICS[paperScale]?.detail}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                      {scales.map((sc) => {
                        const metric = PAPER_METRICS[sc];
                        const isSelected = paperScale === sc;
                        return (
                          <button
                            key={sc}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setPaperScale(sc)}
                            className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                            }`}
                          >
                            <span className="text-xs">{metric.label}</span>
                            <span className="text-[10px] opacity-75">{metric.pitch}px</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Contrasto Rigatura
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                      {contrastLevels.map((lvl) => {
                        const isSelected = paperContrast === lvl.contrast;
                        return (
                          <button
                            key={lvl.contrast}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setPaperContrast(lvl.contrast)}
                            className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                            }`}
                          >
                            <span className={`w-6 rounded-full bg-current ${lvl.lineClass}`} />
                            <span className="text-[11px]">{lvl.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 3. Tonalità Foglio / Eye Care */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <SunMedium className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Tonalità Foglio (Eye Care)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                  {toneOptions.map((t) => {
                    const isSelected = paperTone === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setPaperTone(t.id)}
                        className={`flex items-center gap-2 py-2 px-2.5 rounded-lg transition-all text-left cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full border ${t.borderClass} ${t.bgClass} shadow-2xs shrink-0`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs truncate leading-tight">{t.label}</p>
                          <p className="text-[10px] opacity-75 truncate leading-tight font-normal">
                            {t.sublabel}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Stile Tipografico */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Stile Tipografico
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                  {fontOptions.map((f) => {
                    const isSelected = fontFamily === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setFontFamily(f.id)}
                        className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                        }`}
                      >
                        <span className={`text-sm font-bold ${f.fontClass} leading-tight`}>Aa</span>
                        <span className="text-[10px] truncate max-w-full leading-tight mt-0.5">
                          {f.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Stile di Oscuramento */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    Oscuramento Active Recall
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100 dark:bg-neutral-800 rounded-xl">
                  {obscureOptions.map((opt) => {
                    const isSelected = obscureStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setObscureStyle(opt.id)}
                        className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 rounded-lg transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-neutral-700 text-gray-900 dark:text-white shadow-xs font-semibold'
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                        }`}
                      >
                        {opt.renderPreview()}
                        <span className="text-[11px] truncate max-w-full">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6. Metriche dell'Appunto */}
              <div className="pt-3 border-t border-gray-100 dark:border-neutral-800/80 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 tabular-nums">
                <div className="flex items-center gap-1.5" title="Conteggio parole totali">
                  <FileText className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>
                    {wordCount} {wordCount === 1 ? 'parola' : 'parole'}
                  </span>
                </div>
                <span className="text-gray-300 dark:text-neutral-700">•</span>
                <div className="flex items-center gap-1.5" title="Tempo di lettura stimato">
                  <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{readingTime}</span>
                </div>
                <span className="text-gray-300 dark:text-neutral-700">•</span>
                <div className="flex items-center gap-1.5" title="Parole o concetti nascosti (Active Recall)">
                  <EyeOff className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>{clozeCount} cloze</span>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
});
