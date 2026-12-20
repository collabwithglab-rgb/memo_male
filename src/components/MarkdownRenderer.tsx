/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
'use client';

import React, { useMemo, useRef, useState, useCallback, useLayoutEffect, useEffect } from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { motion } from 'framer-motion';
import {
  remarkActiveRecall,
  remarkRestoreBrackets,
  preprocessEscapedBrackets,
} from '../utils/tokenizer';
import { extractKeywords } from '../utils/nlp';
import 'katex/dist/katex.min.css';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface FloatingXpItem {
  id: string;
  type: 'know' | 'dontKnow';
  xpAwarded: number;
}

interface MarkdownContextType {
  revealedIds: Set<string>;
  ratedWords: Set<string>;
  activePopupIds: string[];
  floatingXpMap: Map<string, FloatingXpItem>;
  isSessionCompromised: boolean;
  appMode: string;
  hintMode: boolean;
  obscureStyle: string;
}

const MarkdownContext = React.createContext<MarkdownContextType | null>(null);
const PreBlockContext = React.createContext<boolean>(false);

const INTERNAL_TAB_ANCHORS: Record<string, number> = {
  '#dashboard': 0,
  '#profile': 1,
  '#news': 2,
  '#settings': 3,
  '#support': 4,
  '#privacy': 5,
};

function customUrlTransform(url: string): string {
  const trimmed = url.trim();
  if (/^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/svg\+xml/i.test(trimmed)) {
    return '';
  }
  if (/^tel:/i.test(trimmed)) {
    return trimmed;
  }
  return defaultUrlTransform(trimmed);
}

function isSafeLinkHref(href?: string): boolean {
  if (!href) return true;
  const trimmed = href.trim();
  // Blocca URL protocol-relative (//evil.com)
  if (trimmed.startsWith('//')) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;
  return /^(https?:|mailto:|tel:)/i.test(trimmed);
}

interface InteractiveWordProps {
  id: string;
  text: string;
  handleToggle: (id: string, forceState?: boolean) => void;
  setActivePopupIds: React.Dispatch<React.SetStateAction<string[]>>;
  setRatedWords: React.Dispatch<React.SetStateAction<Set<string>>>;
  setFloatingXp: React.Dispatch<React.SetStateAction<FloatingXpItem[]>>;
  onRateWord?: (id: string, type: 'know' | 'dontKnow', wordText?: string) => number | void;
}

const InteractiveWord = React.memo(({
  id, text, handleToggle, setActivePopupIds, setRatedWords, setFloatingXp, onRateWord
}: InteractiveWordProps) => {
  const ctx = React.useContext(MarkdownContext);

  const containerRef = useRef<HTMLSpanElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const [popupCoords, setPopupCoords] = useState<{
    top: number;
    left: number;
    placement: 'top' | 'bottom';
  } | null>(null);

  const isActivePopup = Boolean(ctx?.activePopupIds.includes(id));

  // Unico layout effect: calcola posizione fixed (via portal, immunità totale al clipping di tabelle overflow-x-auto)
  useIsomorphicLayoutEffect(() => {
    if (!isActivePopup || !containerRef.current) {
      setPopupCoords(null);
      return;
    }

    const updatePosition = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const viewportW = window.innerWidth || document.documentElement.clientWidth;
      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      const isLandscape = window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches;

      const popupW = popupRef.current?.offsetWidth || 215;
      const popupH = popupRef.current?.offsetHeight || 48;
      const margin = 12;

      const topThreshold = isLandscape ? Math.max(125, viewportH * 0.45) : Math.max(110, viewportH * 0.25);
      const placement: 'top' | 'bottom' = rect.top < topThreshold ? 'bottom' : 'top';

      const idealLeft = rect.left + rect.width / 2 - popupW / 2;
      const clampedLeft = Math.max(margin, Math.min(viewportW - popupW - margin, idealLeft));

      const rawTop = placement === 'top' ? rect.top - popupH - 8 : rect.bottom + 8;
      const clampedTop = Math.max(margin, Math.min(viewportH - popupH - margin, rawTop));

      setPopupCoords({ top: clampedTop, left: clampedLeft, placement });
    };

    updatePosition();
    const rafId = window.requestAnimationFrame(updatePosition);
    const scrollContainer = document.getElementById('editor-scroll-container');

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    scrollContainer?.addEventListener('scroll', updatePosition, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      scrollContainer?.removeEventListener('scroll', updatePosition);
    };
  }, [isActivePopup]);

  if (!ctx) return null;
  const { revealedIds, ratedWords, floatingXpMap, isSessionCompromised, appMode, hintMode, obscureStyle } = ctx;

  const isRevealed = revealedIds.has(id);
  const isRated = ratedWords.has(id);
  const floatingXpItem = floatingXpMap.get(id);

  let displayedContent: React.ReactNode = text;
  if (!isRevealed && appMode === 'pro' && hintMode) {
    if (!text || text.length <= 1) {
      displayedContent = '•';
    } else if (text.length === 2) {
      displayedContent = text[0] + '•';
    } else {
      displayedContent = text[0] + '•'.repeat(text.length - 2) + text[text.length - 1];
    }
  }

  let classNameStr = 'cursor-pointer rounded-sm px-1.5 py-0.5 inline select-none transition-all touch-manipulation';

  if (isRevealed) {
    classNameStr += ' dark:text-emerald-300 text-gray-900 bg-transparent';
  } else {
    if (obscureStyle === 'solid') {
      classNameStr += ' bg-gray-300 dark:bg-neutral-700';
      // Contrasto WCAG AA in Hint Mode: grigio scuro su grigio chiaro (light mode)
      classNameStr += (appMode === 'pro' && hintMode)
        ? ' text-gray-800 dark:text-neutral-200 font-medium'
        : ' text-transparent dark:text-transparent';
    } else if (obscureStyle === 'blur') {
      classNameStr += ' bg-gray-200/50 dark:bg-neutral-800/50 text-inherit blur-[5px] hover:blur-[3px]';
    } else if (obscureStyle === 'minimal') {
      classNameStr += ' border-b-2 border-dashed border-gray-400 dark:border-neutral-500 bg-transparent';
      if (appMode === 'pro' && hintMode) classNameStr += ' text-gray-700 dark:text-neutral-300';
      else classNameStr += ' text-transparent dark:text-transparent';
    }
  }

  const activateToggle = () => {
    if (!isRevealed) {
      handleToggle(id);
      setActivePopupIds((prev) => {
        if (prev.includes(id)) return prev;
        const newIds = [...prev, id];
        return newIds.length > 3 ? newIds.slice(newIds.length - 3) : newIds;
      });
    } else {
      handleToggle(id);
    }
  };

  const handleRate = (type: 'know' | 'dontKnow') => {
    setRatedWords((prev) => new Set(prev).add(id));
    setActivePopupIds((prev) => prev.filter((pId) => pId !== id));
    const awarded = onRateWord ? onRateWord(id, type, text) : 0;
    const xpAwarded = typeof awarded === 'number' && Number.isFinite(awarded) ? awarded : 0;
    if (xpAwarded > 0) {
      setFloatingXp((prev) => [...prev.filter((f) => f.id !== id), { id, type, xpAwarded }]);
    }
  };

  const showPopup = isRevealed && !isRated && !isSessionCompromised && isActivePopup && popupCoords !== null && typeof document !== 'undefined';

  return (
    <span ref={containerRef} id={`word-interactive-${id}`} data-interactive-id={id} className="relative inline break-words">
      <span
        onClick={activateToggle}
        role="button"
        tabIndex={0}
        aria-label={isRevealed ? `Parola rivelata: ${text}` : 'Parola oscurata, premi Invio o Spazio per rivelare'}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            activateToggle();
          }
        }}
        className={classNameStr}
      >
        {displayedContent}
      </span>

      {showPopup && createPortal(
        <motion.div
          ref={popupRef}
          initial={{ opacity: 0, y: popupCoords.placement === 'top' ? 5 : -5, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
          style={{ position: 'fixed', top: popupCoords.top, left: popupCoords.left }}
          className="flex gap-1.5 z-[99999] p-1.5 bg-white dark:bg-neutral-800 shadow-xl rounded-xl border border-gray-100 dark:border-neutral-700 whitespace-nowrap w-max active-recall-srs-popup"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleRate('dontKnow');
            }}
            className="px-3 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-900/30 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Non sapevo (Scorciatoia: 1 o Freccia Sinistra)"
          >
            <span>Non sapevo</span>
            <kbd className="hidden sm:inline font-mono text-[9px] bg-red-100/80 dark:bg-red-800/40 text-red-700 dark:text-red-300 px-1 py-0.5 rounded font-semibold">1</kbd>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleRate('know');
            }}
            className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Sapevo (Scorciatoia: 2 o Freccia Destra)"
          >
            <span>Sapevo</span>
            <kbd className="hidden sm:inline font-mono text-[9px] bg-emerald-100/80 dark:bg-emerald-800/40 text-emerald-700 dark:text-emerald-300 px-1 py-0.5 rounded font-semibold">2</kbd>
          </button>
        </motion.div>,
        document.body
      )}

      {floatingXpItem && floatingXpItem.xpAwarded > 0 && (
        <motion.span
          initial={{ opacity: 0, y: 0, scale: 0.5 }}
          animate={{ opacity: [0, 1, 1, 0], y: -36, scale: [0.5, 1.15, 1, 1] }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          onAnimationComplete={() => setFloatingXp((prev) => prev.filter((f) => f.id !== id))}
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 font-bold text-sm pointer-events-none z-[99999] whitespace-nowrap block text-emerald-500 drop-shadow-md"
        >
          +{floatingXpItem.xpAwarded} XP
        </motion.span>
      )}
    </span>
  );
});
InteractiveWord.displayName = 'InteractiveWord';

function CodeElement({ className, children, ...props }: any) {
  const isInPre = React.useContext(PreBlockContext);
  if (isInPre) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }
  return (
    <code
      className="bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded-md text-sm font-mono text-accent"
      {...props}
    >
      {children}
    </code>
  );
}

interface MarkdownRendererProps {
  content: string;
  studyMode: boolean;
  manualMode: boolean;
  autoMode: boolean;
  settings: any;
  revealedIds: Set<string>;
  toggleRevealed: (id: string, forceState?: boolean) => void;
  setActiveTab: (tab: number) => void;
  setAppState: (state: 'home' | 'editor') => void;
  setStudyMode: (mode: boolean) => void;
  isSessionCompromised?: boolean;
  onRateWord?: (id: string, type: 'know' | 'dontKnow', wordText?: string) => number | void;
  idPrefix?: string;
  keywords?: Set<string>;
  weakWordsFilter?: Set<string>;
  activePopupIds?: string[];
  setActivePopupIds?: React.Dispatch<React.SetStateAction<string[]>>;
  ratedWords?: Set<string>;
  setRatedWords?: React.Dispatch<React.SetStateAction<Set<string>>>;
  floatingXp?: FloatingXpItem[];
  setFloatingXp?: React.Dispatch<React.SetStateAction<FloatingXpItem[]>>;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  studyMode,
  manualMode,
  autoMode,
  settings,
  revealedIds,
  toggleRevealed,
  setActiveTab,
  setAppState,
  setStudyMode,
  isSessionCompromised,
  onRateWord,
  idPrefix = '',
  keywords: keywordsProp,
  weakWordsFilter,
  activePopupIds: propsActivePopupIds,
  setActivePopupIds: propsSetActivePopupIds,
  ratedWords: propsRatedWords,
  setRatedWords: propsSetRatedWords,
  floatingXp: propsFloatingXp,
  setFloatingXp: propsSetFloatingXp,
}) => {
  const toggleRevealedRef = useRef(toggleRevealed);
  const onRateWordRef = useRef(onRateWord);

  useEffect(() => {
    toggleRevealedRef.current = toggleRevealed;
  }, [toggleRevealed]);

  useEffect(() => {
    onRateWordRef.current = onRateWord;
  }, [onRateWord]);

  const [internalRatedWords, setInternalRatedWords] = useState<Set<string>>(new Set());
  const [internalFloatingXp, setInternalFloatingXp] = useState<FloatingXpItem[]>([]);
  const [internalActivePopupIds, setInternalActivePopupIds] = useState<string[]>([]);

  const ratedWords = propsRatedWords ?? internalRatedWords;
  const setRatedWords = propsSetRatedWords ?? setInternalRatedWords;
  const floatingXp = propsFloatingXp ?? internalFloatingXp;
  const setFloatingXp = propsSetFloatingXp ?? setInternalFloatingXp;
  const activePopupIds = propsActivePopupIds ?? internalActivePopupIds;
  const setActivePopupIds = propsSetActivePopupIds ?? setInternalActivePopupIds;

  useEffect(() => {
    if (!studyMode) {
      setRatedWords(new Set());
      setActivePopupIds([]);
    }
  }, [studyMode, setRatedWords, setActivePopupIds]);

  useEffect(() => {
    setRatedWords(new Set());
    setActivePopupIds([]);
  }, [content, idPrefix, setRatedWords, setActivePopupIds]);

  useEffect(() => {
    setActivePopupIds((prev) => prev.filter((id) => revealedIds.has(id)));
  }, [revealedIds, setActivePopupIds]);

  const floatingXpMap = useMemo(() => new Map(floatingXp.map((f) => [f.id, f])), [floatingXp]);

  const contextValue = useMemo(
    () => ({
      revealedIds,
      ratedWords,
      activePopupIds,
      floatingXpMap,
      isSessionCompromised: isSessionCompromised || false,
      appMode: settings.appMode,
      hintMode: settings.hintMode,
      obscureStyle: settings.obscureStyle,
    }),
    [revealedIds, ratedWords, activePopupIds, floatingXpMap, isSessionCompromised, settings.appMode, settings.hintMode, settings.obscureStyle]
  );

  const handleToggle = useCallback((id: string, forceState?: boolean) => {
    toggleRevealedRef.current(id, forceState);
  }, []);

  const handleRateWordStable = useCallback(
    (wordId: string, type: 'know' | 'dontKnow', wordText?: string) => {
      return onRateWordRef.current?.(wordId, type, wordText);
    },
    []
  );

  const tokenizerSettings = useMemo(
    () => ({
      autoObscureCapitals: settings.autoObscureCapitals,
      autoObscureNumbers: settings.autoObscureNumbers,
      autoObscureMinLength: settings.autoObscureMinLength,
      blacklist: settings.blacklist,
      noteLanguage: settings.noteLanguage,
    }),
    [settings.autoObscureCapitals, settings.autoObscureNumbers, settings.autoObscureMinLength, settings.blacklist, settings.noteLanguage]
  );

  const components: any = useMemo(
    () => ({
      span: ({ className, children, ...props }: any) => {
        if (className === 'active-recall-token') {
          const id = props['data-id'];
          const isObscured = props['data-obscure'] === 'true';
          const isHighlight = props['data-highlight'] === 'true';
          const text = props['data-text'];

          const colorStr = props['data-highlight-color'] || 'amber';

          if (isHighlight) {
            const colorClasses: Record<string, string> = {
              amber: 'bg-amber-200 dark:bg-amber-900/50',
              emerald: 'bg-emerald-200 dark:bg-emerald-900/50',
              sky: 'bg-sky-200 dark:bg-sky-900/50',
              rose: 'bg-rose-200 dark:bg-rose-900/50',
              purple: 'bg-purple-200 dark:bg-purple-900/50',
            };
            const bgClass = colorClasses[colorStr] || colorClasses['amber'];
            return <mark className={`${bgClass} text-inherit rounded-sm px-1 py-0.5`}>{text}</mark>;
          }

          if (isObscured && studyMode && (manualMode || autoMode)) {
            return (
              <InteractiveWord
                id={id}
                text={text}
                handleToggle={handleToggle}
                setActivePopupIds={setActivePopupIds}
                setRatedWords={setRatedWords}
                setFloatingXp={setFloatingXp}
                onRateWord={handleRateWordStable}
              />
            );
          }

          return <span className={className} {...props}>{text}</span>;
        }
        return <span className={className} {...props}>{children}</span>;
      },

      a: ({ href, children, ...props }: any) => {
        const safeHref = isSafeLinkHref(href) ? href : undefined;
        const lowerHref = typeof href === 'string' ? href.trim().toLowerCase() : '';
        const isExternal = /^https?:/i.test(lowerHref);

        const handleLinkClick = (e: React.MouseEvent) => {
          if (lowerHref.startsWith('#')) {
            if (lowerHref in INTERNAL_TAB_ANCHORS) {
              e.preventDefault();
              setActiveTab(INTERNAL_TAB_ANCHORS[lowerHref]);
              setAppState('home');
              setStudyMode(false);
            } else {
              // Ancora generica interna: scorri all'elemento se presente senza chiudere l'editor
              const targetId = lowerHref.slice(1);
              const targetEl = targetId ? document.getElementById(targetId) : null;
              if (targetEl) {
                e.preventDefault();
                targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                e.preventDefault();
              }
            }
          }
        };

        return (
          <a
            href={safeHref}
            onClick={handleLinkClick}
            className="text-accent hover:underline font-semibold transition-colors"
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            {...props}
          >
            {children}
          </a>
        );
      },

      h1: ({ children }: any) => <h1 className="text-3xl font-bold mt-8 mb-4 leading-tight">{children}</h1>,
      h2: ({ children }: any) => <h2 className="text-2xl font-bold mt-6 mb-3 leading-tight">{children}</h2>,
      h3: ({ children }: any) => <h3 className="text-xl font-bold mt-5 mb-2 leading-snug">{children}</h3>,
      h4: ({ children }: any) => <h4 className="text-lg font-bold mt-4 mb-2">{children}</h4>,
      p: ({ children }: any) => <div className="markdown-paragraph mb-4 leading-relaxed">{children}</div>,
      ul: ({ children }: any) => <ul className="list-disc ml-6 mb-4 space-y-1">{children}</ul>,
      ol: ({ children }: any) => <ol className="list-decimal ml-6 mb-4 space-y-1">{children}</ol>,
      li: ({ children }: any) => <li className="leading-relaxed">{children}</li>,
      blockquote: ({ children }: any) => (
        <blockquote className="border-l-4 border-accent/50 pl-4 italic text-gray-600 dark:text-gray-400 my-4 bg-gray-50/50 dark:bg-neutral-800/50 py-2 pr-4 rounded-r-lg">
          {children}
        </blockquote>
      ),
      pre: ({ children }: any) => (
        <PreBlockContext.Provider value={true}>
          <pre className="bg-gray-100 dark:bg-neutral-800 p-4 rounded-xl overflow-x-auto my-4 text-sm font-mono border border-gray-200 dark:border-neutral-700 shadow-sm text-gray-900 dark:text-neutral-100">
            {children}
          </pre>
        </PreBlockContext.Provider>
      ),
      code: CodeElement,
      table: ({ children }: any) => (
        <div className="overflow-x-auto my-6">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-neutral-700 border border-gray-200 dark:border-neutral-700 rounded-lg">
            {children}
          </table>
        </div>
      ),
      th: ({ children }: any) => (
        <th className="px-4 py-3 bg-gray-50 dark:bg-neutral-800/80 text-left text-xs font-medium text-gray-500 dark:text-neutral-400 uppercase tracking-wider">
          {children}
        </th>
      ),
      td: ({ children }: any) => (
        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700 dark:text-neutral-300 border-t border-gray-200 dark:border-neutral-700">
          {children}
        </td>
      ),
      hr: () => <hr className="my-8 border-gray-200 dark:border-neutral-800" />,
      img: ({ src, alt }: any) => (
        <img
          src={src}
          alt={alt || 'Immagine allegata'}
          className="rounded-xl max-w-full h-auto my-4 shadow-sm border border-gray-100 dark:border-neutral-800"
        />
      ),
    }),
    [studyMode, manualMode, autoMode, handleToggle, handleRateWordStable, setActiveTab, setAppState, setStudyMode, setActivePopupIds, setRatedWords, setFloatingXp]
  );

  const keywords = useMemo(() => {
    if (keywordsProp) return keywordsProp;
    if (!autoMode) return new Set<string>();
    return extractKeywords(content, tokenizerSettings);
  }, [keywordsProp, content, autoMode, tokenizerSettings]);

  const remarkPlugins = useMemo(
    () => [
      remarkGfm,
      remarkMath,
      [remarkActiveRecall, { manualOn: manualMode, autoOn: autoMode, settings: tokenizerSettings, keywords, idPrefix, weakWordsFilter }],
      remarkRestoreBrackets,
    ],
    [manualMode, autoMode, tokenizerSettings, keywords, idPrefix, weakWordsFilter]
  );

  const preprocessedContent = useMemo(() => preprocessEscapedBrackets(content), [content]);

  const rehypePlugins = useMemo(() => {
    return [[rehypeKatex, { strict: false, throwOnError: false, trust: false }]];
  }, []);

  return (
    <MarkdownContext.Provider value={contextValue}>
      <div className={`markdown-body ${settings?.paperType && settings.paperType !== 'blank' ? 'paper-ruled-content' : ''} text-gray-900 dark:text-neutral-100`}>
        <ReactMarkdown
          urlTransform={customUrlTransform}
          remarkPlugins={remarkPlugins as any}
          rehypePlugins={rehypePlugins as any}
          components={components}
        >
          {preprocessedContent}
        </ReactMarkdown>
      </div>
    </MarkdownContext.Provider>
  );
};
