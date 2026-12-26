'use client';

import React, { memo, useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Brain,
  BookOpen,
  Gamepad2,
  Rocket,
  Bookmark,
  Search,
  SearchX,
  X,
} from 'lucide-react';
import { NewsCard, NEWS_POSTS, PATCH_POSTS } from '../ui/NewsCard';
import { useArticleInteractions } from '@/store/settingsStore';

const CATEGORY_FILTERS = [
  { id: 'Tutti', label: 'Tutti', icon: null },
  { id: 'Salvati', label: 'Salvati', icon: Bookmark },
  { id: 'Metodo', label: 'Metodo', icon: Brain },
  { id: 'Guide', label: 'Guide', icon: BookOpen },
  { id: 'Gamification', label: 'Game', icon: Gamepad2 },
  { id: 'Novità', label: 'Novità', icon: Rocket },
] as const;

function matchesCategory(category: string | undefined, filter: string): boolean {
  if (filter === 'Tutti') return true;
  if (!category) return false;
  if (filter === 'Metodo') {
    return ['Metodo di Studio', 'Scienza & Algoritmi', 'Consigli da Studente'].includes(category);
  }
  if (filter === 'Guide') {
    return ['Guida Editor', 'Guide & Trucchi', 'Power User'].includes(category);
  }
  if (filter === 'Gamification') {
    return category === 'Gamification';
  }
  if (filter === 'Novità') {
    return ['Origini & Filosofia', 'Sviluppo & Novità'].includes(category);
  }
  return false;
}

export interface HomeNewsTabProps {
  requestedSubTab?: { tab: 'articoli' | 'patch'; seq: number };
}

export const HomeNewsTab = memo(function HomeNewsTab({ requestedSubTab }: HomeNewsTabProps) {
  const [newsTab, setNewsTab] = useState<'articoli' | 'patch'>(requestedSubTab?.tab ?? 'articoli');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tutti');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (!requestedSubTab) return;
    setNewsTab(requestedSubTab.tab);
  }, [requestedSubTab]);

  const { bookmarkedArticleIds } = useArticleInteractions();

  const displayedArticles = useMemo(() => {
    return NEWS_POSTS.filter((p) => {
      if (selectedCategory === 'Salvati') {
        if (!bookmarkedArticleIds.includes(p.id)) return false;
      } else if (!matchesCategory(p.category, selectedCategory)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inTitle = p.title.toLowerCase().includes(q);
        const inCategory = p.category?.toLowerCase().includes(q) ?? false;
        const inPreview = p.preview?.toLowerCase().includes(q) ?? false;
        return inTitle || inCategory || inPreview;
      }

      return true;
    }).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  }, [selectedCategory, searchQuery, bookmarkedArticleIds]);

  const sortedPatches = useMemo(
    () =>
      PATCH_POSTS.map((p, i) => ({ ...p, pinned: i === 0 })).sort(
        (a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
      ),
    []
  );

  const itemsToRender = newsTab === 'articoli' ? displayedArticles : sortedPatches;

  return (
    <div className="flex-1 flex flex-col items-center px-3.5 py-6 pb-24 sm:p-10 md:pb-10 bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border-t border-l border-r sm:border-b border-gray-200 dark:border-neutral-800 shadow-sm overflow-y-auto no-scrollbar">
      <motion.div
        animate={{ rotate: [0, -8, 8, -4, 4, 0] }}
        transition={{ duration: 1.5, ease: 'easeInOut', repeat: Infinity, repeatDelay: 5 }}
        className="mb-6 shrink-0"
      >
        <Bell className="w-12 h-12 text-violet-500" />
      </motion.div>
      <h2 className="text-2xl font-bold mb-2 text-center">Bacheca Novità</h2>
      <p className="text-gray-500 dark:text-gray-400 text-center mb-6">
        Aggiornamenti, guide metodologiche, changelog e comunicazioni su Memo Male.
      </p>

      {/* Pill Toggle Articoli / Patch */}
      <div
        role="tablist"
        aria-label="Sezioni bacheca novità"
        className="flex items-center gap-1 p-1 mb-6 bg-gray-100 dark:bg-neutral-800/80 rounded-full relative shrink-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={newsTab === 'articoli'}
          onClick={() => setNewsTab('articoli')}
          className={`relative px-6 py-2 rounded-full text-sm font-semibold transition-colors z-10 cursor-pointer ${
            newsTab === 'articoli'
              ? 'text-accent'
              : 'text-gray-500 dark:text-neutral-400 hover:text-gray-700 dark:hover:text-neutral-200'
          }`}
        >
          {newsTab === 'articoli' && (
            <motion.div
              layoutId="newsTabIndicator"
              className="absolute inset-0 bg-accent/10 dark:bg-accent/20 border border-accent/20 dark:border-accent/30 rounded-full shadow-sm -z-10"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
            />
          )}
          Articoli
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={newsTab === 'patch'}
          onClick={() => setNewsTab('patch')}
          className={`relative px-6 py-2 rounded-full text-sm font-semibold transition-colors z-10 cursor-pointer ${
            newsTab === 'patch'
              ? 'text-violet-700 dark:text-violet-300'
              : 'text-gray-500 dark:text-neutral-400 hover:text-gray-700 dark:hover:text-neutral-200'
          }`}
        >
          {newsTab === 'patch' && (
            <motion.div
              layoutId="newsTabIndicator"
              className="absolute inset-0 bg-violet-100 dark:bg-violet-900/40 border border-violet-200 dark:border-violet-800/50 rounded-full shadow-sm -z-10"
              transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
            />
          )}
          Patch
        </button>
      </div>

      {/* Ricerca e Filtri Categoria (Solo Articoli) */}
      {newsTab === 'articoli' && (
        <div className="w-full max-w-2xl mb-6 space-y-3.5 shrink-0">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-neutral-500 pointer-events-none" />
            <input
              type="text"
              aria-label="Cerca articoli, guide o parole chiave"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setSearchQuery('');
              }}
              placeholder="Cerca articoli, guide o parole chiave..."
              className="w-full pl-10 pr-20 py-2.5 text-base sm:text-sm bg-gray-50 dark:bg-neutral-800/80 border border-gray-200 dark:border-neutral-700/80 rounded-full focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-neutral-500 transition-all shadow-xs"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Cancella ricerca"
                  title="Cancella ricerca"
                  className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer border-0"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-block text-[10px] font-mono text-gray-400 dark:text-neutral-500 bg-gray-100 dark:bg-neutral-700/60 px-1.5 py-0.5 rounded border border-gray-200 dark:border-neutral-600/50 select-none">
                  ESC
                </kbd>
              )}
            </div>
          </div>

          <div className="w-full overflow-x-auto no-scrollbar scroll-smooth py-1 -my-1 touch-pan-x">
            <div className="flex items-center gap-1.5 w-max mx-auto px-1">
              {CATEGORY_FILTERS.map((item) => {
                const isSelected = selectedCategory === item.id;
                const Icon = item.icon;
                const savedCount = item.id === 'Salvati' ? bookmarkedArticleIds.length : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedCategory(item.id)}
                    className={`inline-flex items-center justify-center gap-1.5 shrink-0 px-3 py-1.5 min-h-[36px] sm:min-h-[32px] rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer border active:scale-95 ${
                      isSelected
                        ? 'bg-accent text-white border-accent shadow-sm shadow-accent/25 font-bold'
                        : 'bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 border-transparent hover:bg-gray-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                    <span>
                      {savedCount !== null && savedCount > 0 ? `Salvati (${savedCount})` : item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Lista Articoli / Patch */}
      <div className="w-full max-w-2xl space-y-6 text-left pb-8">
        <AnimatePresence mode="wait">
          {newsTab === 'articoli' && displayedArticles.length === 0 ? (
            <motion.div
              key="empty-state"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="p-8 rounded-2xl bg-gray-50/80 dark:bg-neutral-800/40 border border-gray-200/80 dark:border-neutral-700/60 text-center flex flex-col items-center justify-center space-y-3 mt-4"
            >
              {selectedCategory === 'Salvati' && !searchQuery.trim() ? (
                <>
                  <div className="w-12 h-12 rounded-full bg-amber-500/10 dark:bg-amber-500/20 flex items-center justify-center text-amber-500 mb-1">
                    <Bookmark className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white">
                    Nessun articolo salvato nei preferiti
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 max-w-sm">
                    Clicca sull&apos;icona del segnalibro su qualsiasi articolo della Bacheca per
                    ritrovarlo subito qui.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('Tutti')}
                    className="px-4 py-2 rounded-xl bg-accent text-white font-semibold text-xs shadow-xs hover:bg-accent/90 transition-all cursor-pointer mt-2"
                  >
                    Esplora tutti gli articoli
                  </button>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-full bg-violet-500/10 dark:bg-violet-500/20 flex items-center justify-center text-violet-500 mb-1">
                    <SearchX className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-gray-900 dark:text-white">
                    Nessun articolo trovato {searchQuery.trim() ? `per "${searchQuery}"` : ''}
                  </h4>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 max-w-sm">
                    Prova con un termine diverso (es. &ldquo;Active Recall&rdquo;, &ldquo;SM-2&rdquo;,
                    &ldquo;Auto-Magic&rdquo;, &ldquo;XP&rdquo;) o azzera i filtri.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('Tutti');
                    }}
                    className="px-4 py-2 rounded-xl bg-accent text-white font-semibold text-xs shadow-xs hover:bg-accent/90 transition-all cursor-pointer mt-2"
                  >
                    Cancella ricerca e filtri
                  </button>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              key={`${newsTab}-${selectedCategory}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="space-y-6"
            >
              {itemsToRender.map((post) => (
                <div key={`${newsTab}-${post.id}`}>
                  <NewsCard post={post} variant={newsTab === 'articoli' ? 'article' : 'patch'} />
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});
