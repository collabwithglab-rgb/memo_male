'use client';

import React, { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Check, Pin, RotateCcw, Trash2 } from 'lucide-react';
import type { Note, Category } from '@/hooks/useNotes';
import { ICON_MAP, getCategoryTheme } from '@/utils/categories';
import { getSrsStatusInfo, getNoteWeakCount } from '@/utils/srsUtils';

export interface NoteCardProps {
  note: Note;
  category?: Category;
  isMobile: boolean;
  layoutDensity?: 'compact' | 'relaxed';
  isTrashView: boolean;
  filterTags: string[];
  isDeleting: boolean;
  onOpenNote: (note: Note) => void;
  onTogglePin: (note: Note) => void;
  onDelete: (e: React.MouseEvent, noteId: string) => void;
  onRestore: (noteId: string) => void;
  onToggleTag: (tag: string) => void;
  timeAgoText: string;
}

export const NoteCard = memo(function NoteCard({
  note,
  category,
  isMobile,
  layoutDensity = 'relaxed',
  isTrashView,
  filterTags,
  isDeleting,
  onOpenNote,
  onTogglePin,
  onDelete,
  onRestore,
  onToggleTag,
  timeAgoText,
}: NoteCardProps) {
  const colTheme = useMemo(() => getCategoryTheme(category?.color), [category]);
  const IconComp = category ? ICON_MAP[category.icon] || ICON_MAP.Folder : null;

  const srsInfo = useMemo(() => getSrsStatusInfo(note), [note]);
  const failCount = useMemo(() => getNoteWeakCount(note), [note]);

  const healthStatus = useMemo(() => {
    if (failCount > 0) {
      return {
        type: 'weak' as const,
        label: `${failCount} ${failCount === 1 ? 'errore da correggere' : 'errori da correggere'}`,
        glowClass: 'from-rose-500/[0.07] dark:from-rose-500/[0.12] via-rose-500/[0.015] to-transparent',
      };
    }

    if (srsInfo.status === 'due') {
      return {
        type: 'due' as const,
        label: srsInfo.label || 'Da ripassare oggi',
        glowClass: 'from-amber-500/[0.07] dark:from-amber-500/[0.12] via-amber-500/[0.015] to-transparent',
      };
    }

    if (srsInfo.status === 'new') {
      return {
        type: 'new' as const,
        label: 'Nuovo appunto (da iniziare)',
        glowClass: 'from-blue-500/[0.07] dark:from-blue-500/[0.12] via-blue-500/[0.015] to-transparent',
      };
    }

    if (srsInfo.status === 'mastered' || srsInfo.status === 'learning') {
      return {
        type: 'mastered' as const,
        label: srsInfo.status === 'mastered' ? 'Memoria consolidata' : 'In pari con i ripassi',
        glowClass: 'from-emerald-500/[0.07] dark:from-emerald-500/[0.12] via-emerald-500/[0.015] to-transparent',
      };
    }

    return null;
  }, [failCount, srsInfo]);

  const snippet = useMemo(() => {
    if (!note.content) return '';
    return note.content
      .slice(0, 220)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[|\]|==|\*\*|\*/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 110);
  }, [note.content]);

  return (
    <div className="relative rounded-xl">
      {/* Sfondi per le azioni Swipe Mobile */}
      <div className="absolute inset-y-0 left-0 right-1/2 bg-red-100 dark:bg-red-950/40 rounded-l-xl flex items-center gap-2 px-4 sm:hidden pointer-events-none overflow-hidden">
        <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
        <span className="text-xs font-semibold text-red-700 dark:text-red-300">
          {isTrashView ? 'Elimina' : 'Cestino'}
        </span>
      </div>
      <div className="absolute inset-y-0 left-1/2 right-0 bg-amber-100 dark:bg-amber-950/40 rounded-r-xl flex items-center justify-end gap-2 px-4 sm:hidden pointer-events-none overflow-hidden">
        <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
          {isTrashView ? 'Ripristina' : note.isPinned ? 'Rimuovi pin' : 'Fissa'}
        </span>
        {isTrashView ? (
          <RotateCcw className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        ) : (
          <Pin className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        )}
      </div>

      <motion.article
        layout="position"
        {...(isMobile
          ? {
              drag: 'x' as const,
              dragDirectionLock: true,
              dragConstraints: { left: 0, right: 0 },
              dragElastic: 0.55,
              onDragEnd: (_e, info) => {
                if (!isMobile) return;
                if (info.offset.x > 80) {
                  onDelete({ stopPropagation: () => {} } as React.MouseEvent, note.id);
                } else if (info.offset.x < -80) {
                  if (isTrashView) {
                    onRestore(note.id);
                  } else {
                    onTogglePin(note);
                  }
                }
              },
            }
          : {})}
        className={`relative z-10 group flex flex-col overflow-hidden ${
          layoutDensity === 'compact' ? 'p-3' : 'p-4'
        } rounded-xl transition-colors duration-200 ${
          isDeleting
            ? 'bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800'
            : 'bg-white dark:bg-neutral-900 border border-gray-100 dark:border-neutral-800 hover:border-gray-200 dark:hover:border-neutral-700 hover:shadow-sm'
        }`}
      >
        {/* Sfumatura stato di salute */}
        {healthStatus && (
          <div
            className={`absolute inset-x-0 bottom-0 h-4 sm:h-5 pointer-events-none bg-gradient-to-t ${healthStatus.glowClass} transition-opacity duration-300`}
            title={healthStatus.label}
            aria-hidden="true"
          />
        )}

        <div className="flex items-start justify-between gap-3 mb-1.5 sm:mb-2 w-full">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0 shrink-0 max-w-full">
              {!isTrashView && (
                <button
                  type="button"
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePin(note);
                  }}
                  className={`relative z-20 min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-1.5 sm:p-1 -ml-1.5 sm:-ml-1 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    note.isPinned
                      ? 'text-amber-500'
                      : 'text-gray-300 hover:text-amber-500 dark:text-neutral-600'
                  }`}
                  title={note.isPinned ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
                  aria-label={note.isPinned ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
                >
                  <Pin className={`w-4 h-4 ${note.isPinned ? 'fill-current' : ''}`} />
                </button>
              )}
              {isTrashView && note.isPinned && (
                <Pin className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
              )}

              {/* Trigger principale della card: stretched button pattern (nessun <button> annidato!) */}
              <h3 className="font-semibold text-base sm:text-lg truncate leading-tight min-w-0">
                <button
                  type="button"
                  onClick={() => onOpenNote(note)}
                  aria-label={
                    isTrashView
                      ? `Appunto nel cestino: ${note.title}`
                      : `Apri appunto: ${note.title}`
                  }
                  className="text-left truncate max-w-full cursor-pointer focus:outline-none after:content-[''] after:absolute after:inset-0 after:z-10 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent"
                >
                  {note.title}
                </button>
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <span
                className={`relative z-20 pointer-events-none flex items-center gap-1 text-[10px] sm:text-xs font-medium px-2 py-0.5 rounded-full ${colTheme.bg_soft} ${colTheme.text} shrink-0`}
              >
                {IconComp && <IconComp className="w-3 h-3" />}
                {category ? category.name : 'Senza Categoria'}
              </span>

              {note.tags &&
                note.tags.length > 0 &&
                note.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onPointerDownCapture={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleTag(tag);
                    }}
                    className={`relative z-20 text-[11px] font-medium border px-2 py-0.5 rounded-md shrink-0 transition-colors cursor-pointer ${
                      filterTags.includes(tag)
                        ? 'bg-accent/20 border-accent/40 text-accent font-semibold'
                        : 'text-gray-500 dark:text-neutral-400 bg-gray-50 dark:bg-neutral-800/50 border-gray-100 dark:border-neutral-800 hover:border-accent/30 hover:text-accent'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 relative z-20">
            <span className="text-[11px] sm:text-xs font-medium text-gray-400 dark:text-neutral-500 pointer-events-none">
              {timeAgoText}
            </span>

            <div className="flex items-center gap-0.5 -mr-1.5">
              {isTrashView && (
                <button
                  type="button"
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRestore(note.id);
                  }}
                  className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-full flex items-center justify-center text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                  title="Ripristina appunto"
                  aria-label="Ripristina appunto"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onPointerDownCapture={(e) => e.stopPropagation()}
                onClick={(e) => onDelete(e, note.id)}
                className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  isDeleting
                    ? 'bg-red-500 text-white'
                    : 'text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
                }`}
                title={isTrashView ? 'Elimina definitivamente' : 'Sposta nel cestino'}
                aria-label={
                  isDeleting
                    ? 'Conferma eliminazione'
                    : isTrashView
                    ? 'Elimina definitivamente'
                    : 'Sposta nel cestino'
                }
              >
                {isDeleting ? <Check className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {snippet && (
          <p className="text-xs sm:text-sm text-gray-500 dark:text-neutral-400 line-clamp-2 sm:truncate whitespace-normal sm:whitespace-nowrap pointer-events-none">
            {snippet}
          </p>
        )}
      </motion.article>
    </div>
  );
});
