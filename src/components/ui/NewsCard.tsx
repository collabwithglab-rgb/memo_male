'use client';

import React, { useState, useEffect, useRef, memo, useCallback, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Pin,
  Search,
  X,
  Terminal,
  ChevronLeft,
  Undo2,
  Share,
  MoreHorizontal,
  ListTodo,
  Paperclip,
  Pen,
  Info,
  SquarePen,
  Bookmark,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { NEWS_POSTS, PATCH_POSTS, type NewsPost, type PatchPost } from '@/data/newsData';
import { HumanTerminal } from './HumanTerminal';
import { NewsEasterEggs } from './NewsEasterEggs';
import { useArticleInteractions } from '@/store/settingsStore';

export { NEWS_POSTS, PATCH_POSTS, type NewsPost, type PatchPost };

export interface NewsCardProps {
  post: NewsPost | PatchPost;
  variant?: 'article' | 'patch';
}

const emptySubscribe = () => () => {};

function formatTitle(title: string, isPatch: boolean) {
  if (!isPatch) return title;
  const match = title.match(/^((?:Patch|Release)\s+)?(v?[0-9]+\.[0-9]+\.[0-9]+)(.*)$/);
  if (match) {
    return (
      <span className="flex flex-wrap items-center gap-2.5">
        <span className="px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 text-xs sm:text-sm font-bold tracking-wide shrink-0">
          {match[1] ? `${match[1].trim()} ` : ''}
          {match[2]}
        </span>
        <span className="opacity-90">{match[3].replace(/^[\s—-]+/, '')}</span>
      </span>
    );
  }
  return title;
}

export const NewsCard = memo(function NewsCard({ post, variant = 'article' }: NewsCardProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [expanded, setExpanded] = useState(false);

  const {
    readArticleIds,
    bookmarkedArticleIds,
    toggleBookmarkArticle,
    markArticleAsRead,
  } = useArticleInteractions();

  const isPatch = variant === 'patch';
  const isRead = !isPatch && readArticleIds.includes(post.id);
  const isBookmarked = !isPatch && bookmarkedArticleIds.includes(post.id);

  // Easter Egg States
  const [activePost, setActivePost] = useState(post);
  const isActiveBookmarked = !isPatch && bookmarkedArticleIds.includes(activePost.id);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [isStrikeMode, setIsStrikeMode] = useState(false);
  const [showAttachment, setShowAttachment] = useState(false);
  const [showPanicNote, setShowPanicNote] = useState(false);
  const [panicText, setPanicText] = useState('');
  const [showBocciato, setShowBocciato] = useState(false);
  const [clickedOption, setClickedOption] = useState<'balbetta' | 'scena-muta' | null>(null);
  const [isInterrogazione, setIsInterrogazione] = useState(false);
  const [show30L, setShow30L] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [overscrollY, setOverscrollY] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const overscrollResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCloseModal = useCallback(() => {
    setExpanded(false);
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      const { scrollTop, scrollHeight, clientHeight } = container;
      const isAtTop = scrollTop <= 0;
      const isAtBottom = Math.ceil(scrollTop + clientHeight) >= scrollHeight - 2;

      if (isAtTop && e.deltaY < 0) {
        if (overscrollResetTimerRef.current) clearTimeout(overscrollResetTimerRef.current);
        setOverscrollY((prev) => Math.min(prev - e.deltaY * 0.18, 55));
        overscrollResetTimerRef.current = setTimeout(() => setOverscrollY(0), 120);
      } else if (isAtBottom && e.deltaY > 0) {
        if (overscrollResetTimerRef.current) clearTimeout(overscrollResetTimerRef.current);
        setOverscrollY((prev) => Math.max(prev - e.deltaY * 0.18, -55));
        overscrollResetTimerRef.current = setTimeout(() => setOverscrollY(0), 120);
      } else if (overscrollY !== 0) {
        setOverscrollY(0);
      }
    },
    [overscrollY]
  );

  useEffect(() => {
    setActivePost(post);
  }, [post]);

  // Chiusura da CTA interattive
  useEffect(() => {
    window.addEventListener('memo:close-news-modal', handleCloseModal);
    return () => window.removeEventListener('memo:close-news-modal', handleCloseModal);
  }, [handleCloseModal]);

  // Chiusura con tasto Escape
  useEffect(() => {
    if (!expanded) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMoreMenuOpen) {
          setIsMoreMenuOpen(false);
          return;
        }
        if (showPanicNote) {
          setShowPanicNote(false);
          return;
        }
        if (showAttachment) {
          setShowAttachment(false);
          return;
        }
        if (!showBocciato && !isInterrogazione && !show30L) {
          setExpanded(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [expanded, isMoreMenuOpen, showPanicNote, showAttachment, showBocciato, isInterrogazione, show30L]);

  // Reading detection: +10 XP Bonus Bibliofilo
  const hasAutoMarkedRef = useRef(false);

  useEffect(() => {
    if (expanded && !isPatch) {
      hasAutoMarkedRef.current = false;
      const timer = setTimeout(() => {
        if (!hasAutoMarkedRef.current) {
          hasAutoMarkedRef.current = true;
          markArticleAsRead(activePost.id, activePost.title);
        }
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [expanded, isPatch, activePost.id, activePost.title, markArticleAsRead]);

  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current || isPatch || hasAutoMarkedRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    if (
      scrollTop > (scrollHeight - clientHeight) * 0.45 ||
      scrollTop + clientHeight >= scrollHeight - 200
    ) {
      hasAutoMarkedRef.current = true;
      markArticleAsRead(activePost.id, activePost.title);
    }
  }, [isPatch, activePost.id, activePost.title, markArticleAsRead]);

  // Ridimensionamento canvas con supporto devicePixelRatio (nitido su Retina)
  useEffect(() => {
    if (!expanded || !isDrawingMode || !canvasRef.current) return;
    const canvas = canvasRef.current;

    const resizeCanvas = () => {
      const ctx = canvas.getContext('2d');
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.offsetWidth;
      const cssH = canvas.offsetHeight;
      if (cssW <= 0 || cssH <= 0) return;

      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [expanded, isDrawingMode]);

  // Blocca lo scroll del body SOLO quando questa modale è effettivamente aperta
  useEffect(() => {
    if (!expanded) {
      setActivePost(post);
      setOverscrollY(0);
      if (overscrollResetTimerRef.current) {
        clearTimeout(overscrollResetTimerRef.current);
      }
      setIsDrawingMode(false);
      setIsMoreMenuOpen(false);
      setIsFlipped(false);
      setIsStrikeMode(false);
      setShowAttachment(false);
      setShowPanicNote(false);
      setPanicText('');
      setShowBocciato(false);
      setClickedOption(null);
      setIsInterrogazione(false);
      setShow30L(false);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      if (overscrollResetTimerRef.current) {
        clearTimeout(overscrollResetTimerRef.current);
      }
    };
  }, [expanded, post]);

  useEffect(() => {
    if (!clickedOption) return;
    const timer = setTimeout(() => {
      setShowBocciato(false);
      setClickedOption(null);
    }, 1900);
    return () => clearTimeout(timer);
  }, [clickedOption]);

  useEffect(() => {
    if (!isInterrogazione) return;
    const timer = setTimeout(() => setIsInterrogazione(false), 5500);
    return () => clearTimeout(timer);
  }, [isInterrogazione]);

  useEffect(() => {
    if (!show30L) return;
    const timer = setTimeout(() => setShow30L(false), 4000);
    return () => clearTimeout(timer);
  }, [show30L]);

  const borderColor = post.pinned
    ? isPatch
      ? 'border-violet-500/40 shadow-sm shadow-violet-500/20'
      : 'border-accent/40 shadow-sm shadow-accent/20'
    : 'border-gray-100 dark:border-neutral-800';

  const titleClass = isPatch
    ? 'font-mono font-bold text-lg text-gray-900 dark:text-white leading-tight flex items-center gap-2'
    : 'font-bold text-xl text-accent leading-tight flex items-center gap-2';

  const accentTextClass = isPatch ? 'text-violet-500' : 'text-accent';

  const toggleDrawingMode = useCallback(() => {
    setIsDrawingMode((prev) => {
      const next = !prev;
      if (!next && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          ctx.restore();
        }
      }
      return next;
    });
  }, []);

  const handleRandomPost = useCallback(() => {
    const available = NEWS_POSTS.filter((p) => p.id !== activePost.id);
    if (available.length > 0) {
      const random = available[Math.floor(Math.random() * available.length)];
      setActivePost(random);
      setOverscrollY(0);
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }
  }, [activePost.id]);

  const handleShare = useCallback(async () => {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Memo Male',
          text: "Ho scoperto Memo Male per studiare con Active Recall e Spaced Repetition offline!",
          url,
        });
        return;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard?.writeText(url);
      toast.success('Link copiato negli appunti!');
    } catch {
      toast.error('Impossibile copiare il link.');
    }
  }, []);

  const getCanvasPoint = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    if ('touches' in e && e.touches[0]) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    const mouseEvent = e as React.MouseEvent<HTMLCanvasElement>;
    return {
      x: mouseEvent.clientX - rect.left,
      y: mouseEvent.clientY - rect.top,
    };
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingMode || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing || !isDrawingMode || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPoint(e, canvas);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => setIsDrawing(false);

  const modalTitleId = `news-modal-title-${variant}-${activePost.id}`;

  return (
    <>
      <motion.article
        layout
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className={`group bg-gray-50 dark:bg-neutral-800/50 p-4 sm:p-5 rounded-xl border ${borderColor} text-left w-full flex flex-col relative z-10 transition-all duration-300 hover:shadow-md ${
          isPatch
            ? 'hover:border-violet-500/50 dark:hover:border-violet-500/50'
            : 'hover:border-accent/50 dark:hover:border-accent/50'
        }`}
      >
        {!isPatch &&
          (('category' in post && post.category) || ('readTime' in post && post.readTime) || isRead) && (
            <div className="flex items-center justify-between mb-2 text-xs font-semibold gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                {'category' in post && post.category && (
                  <span className="px-2 py-0.5 rounded-md bg-accent/10 text-accent border border-accent/20 text-[11px]">
                    {post.category}
                  </span>
                )}
                {'readTime' in post && post.readTime && (
                  <span className="text-gray-500 dark:text-neutral-400 font-mono text-[11px] flex items-center gap-1">
                    ⏱️ {post.readTime}
                  </span>
                )}
                {isRead && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" strokeWidth={2.5} />
                    Letto
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleBookmarkArticle(post.id);
                }}
                aria-label={isBookmarked ? 'Rimuovi dai preferiti' : 'Salva tra i preferiti'}
                aria-pressed={isBookmarked}
                title={isBookmarked ? 'Rimuovi dai preferiti' : 'Salva nei preferiti'}
                className={`relative z-20 min-w-[36px] min-h-[36px] p-2 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 border-0 ${
                  isBookmarked
                    ? 'text-amber-500 bg-amber-500/10 dark:bg-amber-500/20 hover:bg-amber-500/25 shadow-xs'
                    : 'text-gray-400 dark:text-neutral-500 hover:text-amber-500 hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          )}

        <div className="flex justify-between items-center gap-4">
          <h3 className={titleClass}>
            {post.pinned && <Pin className={`w-5 h-5 shrink-0 ${accentTextClass}`} aria-hidden="true" />}
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-left cursor-pointer focus:outline-none after:content-[''] after:absolute after:inset-0 after:z-10 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-accent"
            >
              {formatTitle(post.title, isPatch)}
            </button>
          </h3>
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/5 flex items-center justify-center shrink-0 group-hover:bg-black/10 dark:group-hover:bg-white/10 transition-colors"
          >
            {isPatch ? (
              <Terminal className={`w-4 h-4 opacity-70 group-hover:opacity-100 transition-all ${accentTextClass}`} />
            ) : (
              <Search className={`w-4 h-4 opacity-50 group-hover:opacity-100 transition-all ${accentTextClass}`} />
            )}
          </div>
        </div>

        {!isPatch && post.preview && (
          <div className="text-sm sm:text-base text-gray-600 dark:text-neutral-300 leading-relaxed line-clamp-2 mt-3 pointer-events-none">
            <p>{post.preview}</p>
          </div>
        )}
      </motion.article>

      {isClient &&
        createPortal(
          <AnimatePresence>
            {expanded && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={modalTitleId}
                className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6"
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                  onClick={handleCloseModal}
                />

                <motion.div
                  initial={{ opacity: 0, rotateX: 16, y: 30, scale: 0.96, rotate: 0 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0, scale: 1, rotate: isFlipped ? 180 : 0 }}
                  exit={{ opacity: 0, rotateX: -16, y: 30, scale: 0.96, rotate: 0 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.65 }}
                  className={`relative w-full max-w-3xl ${
                    isPatch
                      ? 'h-auto max-h-[88dvh]'
                      : 'h-[88dvh] max-h-[min(850px,92dvh)] min-h-0'
                  } flex flex-col bg-white dark:bg-neutral-900 rounded-2xl border ${
                    isPatch
                      ? 'border-violet-500/30'
                      : 'border-gray-200 dark:border-neutral-800'
                  } shadow-2xl overflow-hidden z-10`}
                >
                  {isPatch ? (
                    <div className="flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-violet-500/20 shrink-0 bg-white/80 dark:bg-neutral-900/80 backdrop-blur-md">
                      <h3 id={modalTitleId} className={titleClass}>
                        {activePost.pinned && <Pin className={`w-5 h-5 shrink-0 ${accentTextClass}`} />}
                        {formatTitle(activePost.title, true)}
                      </h3>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        aria-label="Chiudi finestra changelog"
                        className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 dark:bg-neutral-800 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors text-gray-500 shrink-0 cursor-pointer border-0"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 sm:p-4 shrink-0 bg-transparent absolute top-0 left-0 right-0 z-40 pointer-events-none">
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        aria-label="Torna indietro"
                        className="pointer-events-auto flex items-center justify-center w-10 h-10 rounded-full bg-gray-100/95 dark:bg-neutral-800/95 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors shadow-md cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5 pr-0.5" strokeWidth={2.5} />
                      </button>
                      <div className="flex items-center gap-2 sm:gap-2.5 pointer-events-auto pr-1">
                        <button
                          type="button"
                          onClick={handleRandomPost}
                          aria-label="Articolo casuale"
                          title="Articolo casuale"
                          className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100/95 dark:bg-neutral-800/95 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors shadow-md cursor-pointer border-0"
                        >
                          <Undo2 className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBookmarkArticle(activePost.id)}
                          aria-label={isActiveBookmarked ? 'Rimuovi dai preferiti' : 'Salva tra i preferiti'}
                          aria-pressed={isActiveBookmarked}
                          title={isActiveBookmarked ? 'Rimuovi dai preferiti' : 'Salva tra i preferiti'}
                          className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors shadow-md cursor-pointer border-0 ${
                            isActiveBookmarked
                              ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-500'
                              : 'bg-gray-100/95 dark:bg-neutral-800/95 text-gray-900 dark:text-gray-100 hover:bg-gray-200 dark:hover:bg-neutral-700'
                          }`}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${isActiveBookmarked ? 'fill-amber-500' : ''}`}
                            strokeWidth={2.5}
                          />
                        </button>
                        <div className="flex items-center gap-1 bg-gray-100/95 dark:bg-neutral-800/95 rounded-full px-1.5 text-gray-900 dark:text-gray-100 shadow-md h-10 relative">
                          <button
                            type="button"
                            onClick={handleShare}
                            aria-label="Condividi"
                            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer bg-transparent border-0 text-gray-900 dark:text-gray-100"
                          >
                            <Share className="w-4 h-4" strokeWidth={2.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                            aria-label="Opzioni extra"
                            aria-expanded={isMoreMenuOpen}
                            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer bg-transparent border-0 text-gray-900 dark:text-gray-100"
                          >
                            <MoreHorizontal className="w-5 h-5" strokeWidth={2.5} />
                          </button>

                          {isMoreMenuOpen && (
                            <div
                              className="fixed inset-0 z-[45]"
                              onClick={() => setIsMoreMenuOpen(false)}
                            />
                          )}
                          <AnimatePresence>
                            {isMoreMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                                className="absolute top-12 right-0 bg-white dark:bg-neutral-800 rounded-xl shadow-xl border border-gray-100 dark:border-neutral-700 py-1.5 w-64 z-50 overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMoreMenuOpen(false);
                                    setClickedOption(null);
                                    setShowBocciato(true);
                                  }}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-neutral-700 text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors border-b border-gray-100 dark:border-neutral-700/50 cursor-pointer"
                                >
                                  Modalità Professore Pignolo
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMoreMenuOpen(false);
                                    setIsInterrogazione(true);
                                  }}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-neutral-700 text-sm font-medium text-red-500 transition-colors border-b border-gray-100 dark:border-neutral-700/50 cursor-pointer"
                                >
                                  Interrogazione a Sorpresa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsMoreMenuOpen(false);
                                    setShow30L(true);
                                  }}
                                  className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-neutral-700 text-sm font-bold text-violet-600 dark:text-violet-400 transition-colors cursor-pointer"
                                >
                                  Passa l&apos;esame con 30L
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Overlays Easter Egg */}
                  <NewsEasterEggs
                    mounted={isClient}
                    isPatch={isPatch}
                    showBocciato={showBocciato}
                    onCloseBocciato={() => {
                      setShowBocciato(false);
                      setClickedOption(null);
                    }}
                    clickedOption={clickedOption}
                    onOptionClick={setClickedOption}
                    isInterrogazione={isInterrogazione}
                    onCloseInterrogazione={() => setIsInterrogazione(false)}
                    show30L={show30L}
                    onClose30L={() => setShow30L(false)}
                    showAttachment={showAttachment}
                    onCloseAttachment={() => setShowAttachment(false)}
                    showPanicNote={showPanicNote}
                    onClosePanicNote={() => setShowPanicNote(false)}
                    panicText={panicText}
                    onPanicTextChange={setPanicText}
                  />

                  {/* Canvas per disegnare (touch-none previene scroll accidentale mobile) */}
                  {!isPatch && (
                    <canvas
                      ref={canvasRef}
                      className={`absolute inset-0 z-30 ${
                        isDrawingMode
                          ? 'pointer-events-auto cursor-crosshair touch-none'
                          : 'pointer-events-none'
                      }`}
                      style={{ width: '100%', height: '100%' }}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      onTouchCancel={stopDrawing}
                    />
                  )}

                  <div
                    ref={scrollContainerRef}
                    onWheel={handleWheel}
                    onScroll={handleScroll}
                    className={`overflow-y-auto relative z-10 select-text modal-scrollbar ${
                      isPatch
                        ? 'p-4 sm:p-6 sm:px-8 min-h-0'
                        : 'min-h-0 flex-1 px-5 sm:px-10 pt-20 sm:pt-24 pb-32 sm:pb-36'
                    }`}
                    style={{ overscrollBehaviorY: 'contain' }}
                  >
                    {isPatch ? (
                      <div className="font-mono text-xs sm:text-sm bg-neutral-950/95 backdrop-blur-xl text-gray-200 rounded-xl border border-white/10 shadow-[inset_0_1px_1px_rgba(255,255,255,0.1),0_8px_20px_rgba(0,0,0,0.45)] overflow-hidden">
                        <div className="bg-white/5 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-2 flex items-center gap-2 border-b border-white/5 relative">
                          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FF5F56]" />
                          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#FFBD2E]" />
                          <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#27C93F]" />
                          <div className="absolute left-1/2 -translate-x-1/2 text-[10px] sm:text-xs text-white/50 font-bold tracking-widest select-none pointer-events-none">
                            memomale@changelog:~
                          </div>
                        </div>
                        <div className="p-3.5 sm:p-5 overflow-x-auto">
                          <div className="space-y-2 leading-relaxed">
                            {activePost.content}
                            <HumanTerminal />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <motion.div
                        animate={{ y: overscrollY }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="flex flex-col max-w-2xl mx-auto w-full"
                      >
                        {(('category' in activePost && activePost.category) ||
                          ('readTime' in activePost && activePost.readTime)) && (
                          <div className="flex items-center gap-2 mb-3 text-xs font-semibold">
                            {'category' in activePost && activePost.category && (
                              <span className="px-2.5 py-0.5 rounded-md bg-accent/10 text-accent border border-accent/20 text-xs">
                                {activePost.category}
                              </span>
                            )}
                            {'readTime' in activePost && activePost.readTime && (
                              <span className="text-gray-500 dark:text-neutral-400 font-mono text-xs flex items-center gap-1">
                                ⏱️ {activePost.readTime} di lettura
                              </span>
                            )}
                          </div>
                        )}
                        <h1
                          id={modalTitleId}
                          className="text-2xl sm:text-4xl font-black text-gray-900 dark:text-white tracking-tight leading-tight mb-5"
                        >
                          {activePost.title}
                        </h1>
                        <div
                          key={activePost.id}
                          onClick={(e) => {
                            if (!isStrikeMode) return;
                            const target = e.target as HTMLElement;
                            // Non interferire con le demo interattive e i CTA
                            if (target.closest('.not-prose')) return;
                            const p = target.closest('p');
                            if (p) {
                              p.classList.toggle('line-through');
                              p.classList.toggle('opacity-40');
                              p.classList.toggle('text-red-500');
                              p.classList.toggle('dark:text-red-400');
                            }
                          }}
                          className={`text-base text-gray-700 dark:text-neutral-300 font-sans leading-relaxed [&_strong]:text-gray-900 dark:[&_strong]:text-white [&_a]:text-accent [&_code]:bg-gray-100 dark:[&_code]:bg-neutral-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs ${
                            isStrikeMode
                              ? '[&_p]:cursor-crosshair [&_p:hover]:bg-red-500/10 [&_p]:transition-all [&_p]:rounded [&_p]:px-1 [&_p]:-mx-1'
                              : ''
                          }`}
                        >
                          {activePost.content}
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {!isPatch && (
                    <div className="absolute bottom-3.5 sm:bottom-5 left-0 right-0 px-4 sm:px-6 flex items-center justify-between pointer-events-none z-40">
                      <div className="flex items-center gap-1 sm:gap-2 text-gray-900 dark:text-gray-100 bg-gray-100/95 dark:bg-neutral-800/95 backdrop-blur-md px-2.5 py-1.5 rounded-full pointer-events-auto shadow-lg border border-gray-200/50 dark:border-neutral-700/50">
                        <button
                          type="button"
                          onClick={() => setIsStrikeMode((prev) => !prev)}
                          aria-label="Attiva o disattiva modalità barra testo"
                          aria-pressed={isStrikeMode}
                          title="Modalità pennarello rosso / barra testo"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <ListTodo
                            className={`w-5 h-5 transition-all ${
                              isStrikeMode ? 'text-violet-500 scale-110' : ''
                            }`}
                            strokeWidth={2.5}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAttachment((prev) => !prev)}
                          aria-label="Mostra allegato mood sessione"
                          aria-pressed={showAttachment}
                          title="Mood sessione"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Paperclip
                            className={`w-5 h-5 transition-all ${
                              showAttachment ? 'text-violet-500 scale-110' : ''
                            }`}
                            strokeWidth={2.5}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={toggleDrawingMode}
                          aria-label="Attiva o disattiva modalità disegno"
                          aria-pressed={isDrawingMode}
                          title="Disegna a mano libera"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Pen
                            className={`w-5 h-5 transition-all ${
                              isDrawingMode ? 'text-violet-500 scale-110' : ''
                            }`}
                            strokeWidth={2.5}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsFlipped((prev) => !prev)}
                          aria-label="Capovolgi finestra articolo"
                          aria-pressed={isFlipped}
                          title="Capovolgi card"
                          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <Info
                            className={`w-5 h-5 transition-all ${
                              isFlipped ? 'text-violet-500 scale-110' : ''
                            }`}
                            strokeWidth={2.5}
                          />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPanicNote((prev) => !prev);
                          setPanicText('');
                        }}
                        aria-label="Apri appunti disperati"
                        aria-pressed={showPanicNote}
                        title="Appunti disperati (Post-it)"
                        className="text-gray-900 dark:text-gray-100 bg-gray-100/95 dark:bg-neutral-800/95 backdrop-blur-md w-12 h-12 flex items-center justify-center rounded-full pointer-events-auto cursor-pointer hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors shadow-lg border border-gray-200/50 dark:border-neutral-700/50"
                      >
                        <SquarePen className="w-5 h-5" strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
});
