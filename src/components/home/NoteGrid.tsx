'use client';

import React, { memo, useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, Folder,
  RotateCcw, Trash2, Upload, X
} from 'lucide-react';
import { toast } from 'sonner';
import type { Note, Category } from '@/hooks/useNotes';
import { NoteCard } from './NoteCard';
import { ICON_MAP, getCategoryTheme } from '@/utils/categories';
import { getSrsStatusInfo, getNoteWeakCount } from '@/utils/srsUtils';

export interface NoteGridProps {
  notes: Note[];
  categories: Category[];
  isMobile: boolean;
  layoutDensity?: 'compact' | 'relaxed';
  onOpenNote: (note: Note) => void;
  onAddOrUpdateNote: (note: Note) => void;
  onDeleteNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onEmptyTrashRequest: () => void;
  onDeleteCategoryRequest: (category: Category) => void;
  onExportBackup: () => void;
  onImportBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  importStatus: 'idle' | 'success' | 'error';
  importMessage?: string;
}

function formatTimeAgo(timestamp: number, now: number): string {
  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (seconds < 60) return 'Adesso';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min fa`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h fa`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days === 1 ? '1 giorno' : `${days}g`} fa`;
  const months = Math.floor(days / 30);
  return `${months === 1 ? '1 mese' : `${months} mesi`} fa`;
}

export const NoteGrid = memo(function NoteGrid({
  notes,
  categories,
  isMobile,
  layoutDensity = 'relaxed',
  onOpenNote,
  onAddOrUpdateNote,
  onDeleteNote,
  onRestoreNote,
  onEmptyTrashRequest,
  onDeleteCategoryRequest,
  onExportBackup,
  onImportBackup,
  importStatus,
  importMessage,
}: NoteGridProps) {
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'az' | 'srsDue' | 'hardest'>('newest');
  const [filterOnlyDue, setFilterOnlyDue] = useState(false);
  const [filterOnlyWeak, setFilterOnlyWeak] = useState(false);
  const [visibleNotesCount, setVisibleNotesCount] = useState(15);
  const [isNotesSectionExpanded, setIsNotesSectionExpanded] = useState(false);
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = React.useDeferredValue(searchQuery);

  // Clock reattivo (evita Date.now() impuro nel render)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const deletingNoteIdRef = useRef<string | null>(null);
  const deleteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const categoriesScrollRef = useRef<HTMLDivElement>(null);
  const backupImportInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    deletingNoteIdRef.current = deletingNoteId;
  }, [deletingNoteId]);

  // Pulizia timer allo smontaggio
  useEffect(() => {
    return () => {
      if (deleteTimeoutRef.current) clearTimeout(deleteTimeoutRef.current);
    };
  }, []);

  // Se la categoria attualmente selezionata viene eliminata, torna a "Tutti"
  useEffect(() => {
    if (filterCategory && filterCategory !== 'trash') {
      const stillExists = categories.some((c) => c.id === filterCategory);
      if (!stillExists) {
        setFilterCategory(null);
      }
    }
  }, [categories, filterCategory]);

  // Reset ricerca alla chiusura della sezione appunti
  useEffect(() => {
    if (!isNotesSectionExpanded) {
      setSearchQuery('');
      setIsSortDropdownOpen(false);
    }
  }, [isNotesSectionExpanded]);

  // Mappa O(1) delle categorie per preservare React.memo su NoteCard
  const categoriesById = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  // Conteggio note per categoria (esclude cestino)
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of notes) {
      if (!note.deletedAt) {
        counts.set(note.category, (counts.get(note.category) || 0) + 1);
      }
    }
    return counts;
  }, [notes]);

  // Conteggio note in scadenza SRS e con parole deboli
  const { dueCount, weakCount } = useMemo(() => {
    let due = 0;
    let weak = 0;
    for (const note of notes) {
      if (!note.deletedAt) {
        if (getSrsStatusInfo(note).status === 'due') due++;
        if (getNoteWeakCount(note) > 0) weak++;
      }
    }
    return { dueCount: due, weakCount: weak };
  }, [notes]);

  const isTrashView = filterCategory === 'trash';

  const hasActiveFilters = Boolean(
    (!isTrashView && filterCategory) ||
      filterOnlyDue ||
      filterOnlyWeak ||
      filterTags.length > 0 ||
      searchQuery.trim().length > 0
  );

  const handleResetFilters = useCallback(() => {
    setFilterCategory(null);
    setFilterOnlyDue(false);
    setFilterOnlyWeak(false);
    setFilterTags([]);
    setSearchQuery('');
    setVisibleNotesCount(15);
  }, []);

  // Pipeline di filtraggio e ordinamento
  const filteredNotes = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();

    return notes
      .filter((n) => {
        if (isTrashView) {
          if (!n.deletedAt) return false;
        } else {
          if (n.deletedAt) return false;
        }

        if (!isTrashView && filterCategory && n.category !== filterCategory) {
          return false;
        }

        if (!isTrashView && filterOnlyDue) {
          if (getSrsStatusInfo(n).status !== 'due') return false;
        }

        if (!isTrashView && filterOnlyWeak) {
          if (getNoteWeakCount(n) <= 0) return false;
        }

        if (filterTags.length > 0) {
          if (!n.tags || !filterTags.every((t) => n.tags!.includes(t))) {
            return false;
          }
        }

        if (query) {
          if (n.title.toLowerCase().includes(query)) return true;
          if (n.tags && n.tags.some((tag) => tag.toLowerCase().includes(query))) return true;
          if (n.content && n.content.toLowerCase().includes(query)) return true;
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        if (sortOrder === 'newest') return b.updatedAt - a.updatedAt;
        if (sortOrder === 'oldest') return a.updatedAt - b.updatedAt;
        if (sortOrder === 'az') return a.title.localeCompare(b.title);
        if (sortOrder === 'srsDue') {
          const aDue = a.srs?.nextReviewDate ?? Infinity;
          const bDue = b.srs?.nextReviewDate ?? Infinity;
          if (aDue !== bDue) return aDue - bDue;
          return b.updatedAt - a.updatedAt;
        }
        if (sortOrder === 'hardest') {
          const aFails = getNoteWeakCount(a);
          const bFails = getNoteWeakCount(b);
          if (aFails !== bFails) return bFails - aFails;
          return b.updatedAt - a.updatedAt;
        }
        return 0;
      });
  }, [notes, isTrashView, filterCategory, filterTags, filterOnlyDue, filterOnlyWeak, deferredSearchQuery, sortOrder]);

  const handleOpenCard = useCallback(
    (note: Note) => {
      if (isTrashView || note.deletedAt) {
        toast.info("Ripristina l'appunto dal Cestino per aprirlo o modificarlo.");
        return;
      }
      onOpenNote(note);
    },
    [isTrashView, onOpenNote]
  );

  const handleTogglePin = useCallback(
    (note: Note) => {
      onAddOrUpdateNote({
        ...note,
        isPinned: !note.isPinned,
        updatedAt: Date.now(),
      });
    },
    [onAddOrUpdateNote]
  );

  // Usa deletingNoteIdRef così la callback resta referenzialmente stabile per React.memo su NoteCard
  const handleDeleteClick = useCallback(
    (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      if (deletingNoteIdRef.current === id) {
        onDeleteNote(id);
        setDeletingNoteId(null);
        if (deleteTimeoutRef.current) clearTimeout(deleteTimeoutRef.current);
      } else {
        setDeletingNoteId(id);
        if (deleteTimeoutRef.current) clearTimeout(deleteTimeoutRef.current);
        deleteTimeoutRef.current = setTimeout(() => {
          setDeletingNoteId((prev) => (prev === id ? null : prev));
        }, 3000);
      }
    },
    [onDeleteNote]
  );

  const handleToggleTag = useCallback((tag: string) => {
    setFilterTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
    setVisibleNotesCount(15);
  }, []);

  const handleToggleTrash = () => {
    setFilterCategory((prev) => (prev === 'trash' ? null : 'trash'));
    setFilterTags([]);
    setFilterOnlyDue(false);
    setFilterOnlyWeak(false);
    setVisibleNotesCount(15);
  };

  const handleExportClick = () => {
    onExportBackup();
    toast.success('Backup scaricato con successo!');
  };

  return (
    <div className="home-notes-container mt-10 flex-1 flex flex-col min-h-0">
      {/* Header Sezione: Titolo, Cestino & Svuota Cestino */}
      <div className="home-notes-section-header flex items-center justify-between gap-4 mb-2 shrink-0">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setIsNotesSectionExpanded(!isNotesSectionExpanded)}
            aria-expanded={isNotesSectionExpanded}
            className="flex items-center gap-2 text-gray-500 dark:text-neutral-400 hover:text-gray-700 dark:hover:text-neutral-200 transition-colors focus:outline-none group cursor-pointer py-1"
          >
            <h2 className="text-sm font-semibold uppercase tracking-wider transition-colors">
              I tuoi appunti {isTrashView && '- Cestino'}
            </h2>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isNotesSectionExpanded ? '' : '-rotate-90'
              }`}
            />
          </button>

          {isTrashView && filteredNotes.length > 0 && (
            <button
              type="button"
              onClick={onEmptyTrashRequest}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:text-rose-700 transition-colors cursor-pointer py-1 px-2 rounded-lg"
            >
              Svuota Cestino
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleToggleTrash}
          className={`min-w-[40px] min-h-[40px] p-2 rounded-xl transition-all duration-200 flex items-center justify-center cursor-pointer ${
            isTrashView
              ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400'
              : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-500 dark:hover:text-neutral-300 dark:hover:bg-neutral-800/60'
          }`}
          title={isTrashView ? 'Chiudi Cestino' : 'Apri Cestino'}
          aria-label={isTrashView ? 'Chiudi Cestino' : 'Apri Cestino'}
          aria-pressed={isTrashView}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Categorie e Ricerca - collassabili dietro chevron */}
      <AnimatePresence>
        {isNotesSectionExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`mb-4 shrink-0 relative z-20 ${
              isSortDropdownOpen ? 'overflow-visible' : 'overflow-hidden'
            }`}
          >
            {/* Layout responsive: su < sm Ricerca+Ordinamento ha una riga dedicata a tutta larghezza con text-base (no iOS zoom) */}
            <div className="flex flex-col sm:flex-row sm:items-center w-full gap-2.5 sm:gap-3 pt-2 pb-2 sm:pb-0">
              {/* Categorie e Freccette */}
              <div className="flex items-center flex-1 min-w-0 gap-0.5">
                <button
                  type="button"
                  onClick={() => categoriesScrollRef.current?.scrollBy({ left: -150, behavior: 'smooth' })}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-500 shrink-0 transition-colors cursor-pointer"
                  aria-label="Scorri categorie a sinistra"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div
                  ref={categoriesScrollRef}
                  className="flex gap-1.5 overflow-x-auto no-scrollbar whitespace-nowrap flex-1 min-w-0 px-1 scroll-smooth items-center"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFilterCategory(null);
                      setFilterOnlyDue(false);
                      setFilterOnlyWeak(false);
                      setVisibleNotesCount(15);
                    }}
                    className={`px-3 py-1.5 sm:py-1 rounded-full text-xs font-medium transition-all cursor-pointer shrink-0 ${
                      filterCategory === null && !filterOnlyDue && !filterOnlyWeak
                        ? 'bg-black text-white dark:bg-white dark:text-black shadow-sm'
                        : 'bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300 hover:bg-gray-200 dark:hover:bg-neutral-700'
                    }`}
                  >
                    Tutti
                  </button>

                  {/* Pillola In Scadenza — AMBER (coerente con NoteCard, HomeView, StudyHubSection) */}
                  {!isTrashView && (dueCount > 0 || filterOnlyDue) && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextDue = !filterOnlyDue;
                        setFilterOnlyDue(nextDue);
                        setFilterOnlyWeak(false);
                        if (nextDue) setFilterCategory(null);
                        setVisibleNotesCount(15);
                      }}
                      className={`px-3 py-1.5 sm:py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                        filterOnlyDue
                          ? 'bg-amber-500 text-white shadow-sm font-semibold'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-900/40 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>In Scadenza ({dueCount})</span>
                      {filterOnlyDue && <X className="w-3 h-3 ml-0.5 opacity-80" />}
                    </button>
                  )}

                  {/* Pillola Con Errori — ROSE (coerente con NoteCard, HomeView, StudyHubSection) */}
                  {!isTrashView && (weakCount > 0 || filterOnlyWeak) && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextWeak = !filterOnlyWeak;
                        setFilterOnlyWeak(nextWeak);
                        setFilterOnlyDue(false);
                        if (nextWeak) setFilterCategory(null);
                        setVisibleNotesCount(15);
                      }}
                      className={`px-3 py-1.5 sm:py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
                        filterOnlyWeak
                          ? 'bg-rose-500 text-white shadow-sm font-semibold'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Con Errori ({weakCount})</span>
                      {filterOnlyWeak && <X className="w-3 h-3 ml-0.5 opacity-80" />}
                    </button>
                  )}

                  {!isTrashView &&
                    (dueCount > 0 || filterOnlyDue || weakCount > 0 || filterOnlyWeak) && (
                      <div className="h-3.5 w-px bg-gray-200 dark:bg-neutral-800 shrink-0 mx-0.5" />
                    )}

                  {categories.map((cat) => {
                    const count = categoryCounts.get(cat.id) || 0;
                    if (count === 0) return null;
                    const colTheme = getCategoryTheme(cat.color);
                    const IconComp = ICON_MAP[cat.icon] || ICON_MAP.Folder;
                    const isSelected = filterCategory === cat.id;

                    return (
                      <div
                        key={cat.id}
                        className={`flex items-center rounded-full border transition-colors ${
                          isSelected
                            ? `${colTheme.bg} border-transparent text-white shadow-sm`
                            : `${colTheme.bg_soft} border-transparent ${colTheme.text} opacity-80 hover:opacity-100`
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setFilterCategory(isSelected ? null : cat.id);
                            setFilterOnlyDue(false);
                            setFilterOnlyWeak(false);
                            setVisibleNotesCount(15);
                          }}
                          className="px-3 py-1.5 sm:py-1 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <IconComp className="w-3.5 h-3.5" />
                          {cat.name} ({count})
                        </button>
                        {isSelected && cat.id !== 'tutorial' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteCategoryRequest(cat);
                            }}
                            className="pr-3 pl-1 py-1 hover:opacity-75 transition-opacity cursor-pointer"
                            title="Elimina categoria"
                            aria-label={`Elimina categoria ${cat.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => categoriesScrollRef.current?.scrollBy({ left: 150, behavior: 'smooth' })}
                  className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-500 shrink-0 transition-colors cursor-pointer"
                  aria-label="Scorri categorie a destra"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Barra di ricerca e Ordinamento */}
              <div className="relative shrink-0 flex items-center w-full sm:w-auto">
                <div className="flex items-center bg-gray-50 dark:bg-neutral-800/50 border border-gray-200 dark:border-neutral-700 rounded-full focus-within:ring-2 focus-within:ring-accent/50 focus-within:border-accent/50 transition-all h-10 sm:h-[30px] w-full sm:w-[190px] md:w-[215px]">
                  <input
                    type="search"
                    placeholder="Cerca appunti..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setVisibleNotesCount(15);
                    }}
                    aria-label="Cerca negli appunti"
                    className="flex-1 min-w-0 pl-3.5 sm:pl-2.5 pr-1 py-1 bg-transparent text-base sm:text-xs placeholder-gray-400 dark:placeholder-neutral-500 outline-none text-gray-900 dark:text-neutral-100"
                  />

                  <div className="relative shrink-0 pr-1.5 sm:pr-1 py-0.5 h-full flex items-center">
                    <div className="h-4 sm:h-3 w-px bg-gray-200 dark:bg-neutral-700 mx-1" />
                    <button
                      type="button"
                      onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                      aria-expanded={isSortDropdownOpen}
                      aria-haspopup="menu"
                      className="flex items-center gap-1 px-2 sm:px-1.5 py-1 sm:py-0.5 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 text-xs sm:text-[10px] font-medium text-gray-600 dark:text-neutral-300 transition-colors whitespace-nowrap cursor-pointer"
                      aria-label="Ordina appunti"
                    >
                      {sortOrder === 'newest'
                        ? 'Recenti'
                        : sortOrder === 'oldest'
                        ? 'Vecchi'
                        : sortOrder === 'az'
                        ? 'A-Z'
                        : sortOrder === 'srsDue'
                        ? 'Scadenze'
                        : 'Difficoltà'}
                      <ChevronDown
                        className={`w-3.5 h-3.5 sm:w-3 sm:h-3 transition-transform ${
                          isSortDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {isSortDropdownOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setIsSortDropdownOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 5, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 5, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 shadow-xl rounded-xl z-50 py-1 overflow-hidden"
                      >
                        <div className="flex flex-col">
                          {(
                            [
                              { id: 'newest', label: 'Più recenti' },
                              { id: 'oldest', label: 'Più vecchi' },
                              { id: 'az', label: 'A-Z' },
                              { id: 'srsDue', label: 'In scadenza prima' },
                              { id: 'hardest', label: 'Più errori prima' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setSortOrder(opt.id);
                                setVisibleNotesCount(15);
                                setIsSortDropdownOpen(false);
                              }}
                              className={`text-left px-4 py-2 sm:py-1.5 text-xs flex items-center justify-between hover:bg-gray-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer ${
                                sortOrder === opt.id
                                  ? 'text-accent font-medium bg-gray-50 dark:bg-neutral-800'
                                  : 'text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {sortOrder === opt.id && <Check className="w-3.5 h-3.5 text-accent" />}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pillole tag attivi */}
      {filterTags.length > 0 && (
        <div className="flex flex-wrap gap-2 items-center mb-3 shrink-0">
          {filterTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => handleToggleTag(tag)}
              className="text-xs font-medium px-2.5 py-1 rounded-full bg-accent/10 text-accent flex items-center gap-1 hover:bg-accent/20 transition-colors cursor-pointer"
            >
              #{tag}
              <X className="w-3 h-3" />
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFilterTags([])}
            className="text-xs text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-neutral-200 ml-1 cursor-pointer"
          >
            Rimuovi tag
          </button>
        </div>
      )}

      {/* Griglia / Lista Appunti con scroll dedicato */}
      <div className="home-notes-scroll-container flex-1 overflow-y-auto no-scrollbar pb-28 md:pb-8 -mx-2 px-2">
        <div className="space-y-3">
          {filteredNotes.slice(0, visibleNotesCount).map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              category={categoriesById.get(note.category)}
              isMobile={isMobile}
              layoutDensity={layoutDensity}
              isTrashView={isTrashView}
              filterTags={filterTags}
              isDeleting={deletingNoteId === note.id}
              onOpenNote={handleOpenCard}
              onTogglePin={handleTogglePin}
              onDelete={handleDeleteClick}
              onRestore={onRestoreNote}
              onToggleTag={handleToggleTag}
              timeAgoText={formatTimeAgo(note.updatedAt, now)}
            />
          ))}

          {filteredNotes.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Folder className="w-12 h-12 text-gray-200 dark:text-neutral-800 mb-3" />
              <p className="text-gray-500 dark:text-neutral-400 font-medium">
                {isTrashView
                  ? 'Il cestino è vuoto.'
                  : filterCategory
                  ? `La categoria "${categoriesById.get(filterCategory)?.name || filterCategory}" è vuota.`
                  : deferredSearchQuery
                  ? `Nessun appunto trovato per "${deferredSearchQuery}".`
                  : filterOnlyDue
                  ? 'Nessun appunto in scadenza oggi.'
                  : filterOnlyWeak
                  ? 'Nessun appunto con errori da correggere.'
                  : 'Nessun appunto presente.'}
              </p>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-200 hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Azzera filtri
                </button>
              )}
            </div>
          )}

          {filteredNotes.length > visibleNotesCount && (
            <div className="pt-6 pb-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleNotesCount((prev) => prev + 15)}
                className="px-6 py-2.5 bg-gray-100 dark:bg-neutral-800 text-gray-600 dark:text-neutral-300 font-medium rounded-full text-sm hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
              >
                Carica altri appunti ({filteredNotes.length - visibleNotesCount} rimanenti)
              </button>
            </div>
          )}

          {/* Export / Import Backup Footer (100% accessibile da tastiera) */}
          <div className="mt-8 pt-4 border-t border-gray-100 dark:border-neutral-800 flex flex-wrap justify-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handleExportClick}
              className="text-sm text-gray-500 dark:text-neutral-400 hover:text-gray-800 dark:hover:text-neutral-200 flex items-center gap-1.5 py-1.5 px-2 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Esporta backup
            </button>

            <button
              type="button"
              onClick={() => backupImportInputRef.current?.click()}
              className="text-sm text-gray-500 dark:text-neutral-400 hover:text-gray-800 dark:hover:text-neutral-200 flex items-center gap-1.5 py-1.5 px-2 rounded-lg transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Importa backup
            </button>
            <input
              ref={backupImportInputRef}
              type="file"
              accept=".json,.memo,.md,.markdown,.txt"
              className="hidden"
              onChange={onImportBackup}
              aria-hidden="true"
              tabIndex={-1}
            />
          </div>

          <AnimatePresence>
            {importStatus !== 'idle' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="status"
                className={`mt-4 shrink-0 text-center text-sm py-2 px-4 rounded-lg ${
                  importStatus === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                }`}
              >
                {importMessage ||
                  (importStatus === 'success'
                    ? 'Appunti importati con successo!'
                    : 'File non valido o corrotto. Usa un file .json, .memo, .md o .txt.')}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
});
