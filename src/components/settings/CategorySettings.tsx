'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useNotes, useNotesCategories, type Category } from '@/hooks/useNotes';
import { ICON_MAP, CATEGORY_COLORS, getCategoryTheme } from '@/utils/categories';
import { CreateCategoryModal } from '../CreateCategoryModal';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react';

export const CategorySettings = React.memo(function CategorySettings() {
  const categories = useNotesCategories();
  const { addCategory } = useNotes();
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2 pl-2">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Le Mie Categorie
          </h3>
          <p className="text-xs text-gray-500 dark:text-neutral-400">
            Organizza i tuoi appunti per materia o argomento di studio
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsCategoryModalOpen(true)}
          className="flex items-center gap-1 px-3 py-2 sm:py-1.5 bg-accent text-white rounded-full text-xs font-semibold hover:opacity-90 transition-opacity shadow-sm cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Nuova Categoria
        </button>
      </div>

      <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-800 divide-y divide-gray-100 dark:divide-neutral-800 overflow-hidden">
        {categories.length === 0 && (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400 text-sm">
            Non hai ancora creato nessuna categoria personalizzata.
          </div>
        )}
        {categories.map((cat) => (
          <CategoryRow key={cat.id} cat={cat} />
        ))}
      </div>

      <CreateCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onSave={(name, color, icon) => {
          const id = addCategory(name, color, icon);
          if (!id) {
            toast.error('Esiste già una categoria con questo nome.');
            return null;
          }
          return id;
        }}
      />
    </section>
  );
});

const CategoryRow = React.memo(function CategoryRow({ cat }: { cat: Category }) {
  const { renameCategory, deleteCategory } = useNotes();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(cat.name);
  const [color, setColor] = useState(cat.color);
  const [icon, setIcon] = useState(cat.icon);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    };
  }, []);

  const handleStartEdit = () => {
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setName(cat.name);
    setColor(cat.color);
    setIcon(cat.icon);
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Inserisci un nome valido per la categoria.');
      return;
    }
    const ok = renameCategory(cat.id, trimmed, color, icon);
    if (!ok) {
      toast.error('Esiste già una categoria con questo nome.');
      return;
    }
    setIsEditing(false);
  };

  const IconComp = ICON_MAP[cat.icon] || ICON_MAP.Folder;
  const colTheme = getCategoryTheme(cat.color);

  if (isEditing) {
    return (
      <div className="p-4 bg-gray-50/50 dark:bg-neutral-800/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <input
            type="text"
            value={name}
            maxLength={50}
            aria-label="Nome categoria"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveEdit();
              if (e.key === 'Escape') handleCancelEdit();
            }}
            className="flex-1 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-lg px-3 py-2 text-base sm:text-sm focus:ring-2 focus:ring-accent outline-none"
            placeholder="Nome categoria"
          />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCancelEdit}
              className="flex-1 sm:flex-none px-3.5 py-2 bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-300 rounded-lg text-sm font-medium hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="button"
              onClick={handleSaveEdit}
              className="flex-1 sm:flex-none px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity cursor-pointer"
            >
              Salva
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mb-2 font-medium">COLORE</p>
          <div className="flex flex-wrap gap-2.5" role="group" aria-label="Seleziona colore categoria">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={color === c.id}
                onClick={() => setColor(c.id)}
                aria-label={`Colore ${c.id}`}
                className={`w-8 h-8 rounded-full ${c.bg} transition-transform cursor-pointer ${
                  color === c.id
                    ? `ring-2 ring-offset-2 dark:ring-offset-neutral-800 ${c.ring} scale-110`
                    : 'hover:scale-105'
                }`}
              />
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs text-gray-500 dark:text-neutral-400 mb-2 font-medium">ICONA</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Seleziona icona categoria">
            {Object.keys(ICON_MAP).map((iconName) => {
              const I = ICON_MAP[iconName];
              return (
                <button
                  key={iconName}
                  type="button"
                  aria-pressed={icon === iconName}
                  onClick={() => setIcon(iconName)}
                  aria-label={`Icona ${iconName}`}
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    icon === iconName
                      ? 'bg-gray-200 dark:bg-neutral-700 text-black dark:text-white'
                      : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <I className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-4 flex items-center justify-between group">
      <div className="flex items-center space-x-3 min-w-0 flex-1 mr-2">
        <div className={`p-2 rounded-lg shrink-0 ${colTheme.bg_soft}`}>
          <IconComp className={`w-5 h-5 ${colTheme.text}`} />
        </div>
        <span className="font-medium text-gray-700 dark:text-gray-200 truncate">{cat.name}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0 opacity-100 sm:opacity-75 sm:group-hover:opacity-100 transition-opacity">
        <button
          type="button"
          onClick={handleStartEdit}
          className="min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-lg flex items-center justify-center text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          title="Modifica categoria"
          aria-label={`Modifica categoria ${cat.name}`}
        >
          <Pencil className="w-4 h-4" />
        </button>
        {cat.id !== 'tutorial' && (
          <button
            type="button"
            onClick={() => {
              if (confirmDelete) {
                if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
                deleteCategory(cat.id);
              } else {
                setConfirmDelete(true);
                if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
                deleteTimerRef.current = setTimeout(() => setConfirmDelete(false), 3000);
              }
            }}
            className={`min-w-[40px] min-h-[40px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              confirmDelete
                ? 'bg-red-500 text-white shadow-sm'
                : 'text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
            }`}
            title={confirmDelete ? "Clicca per confermare l'eliminazione" : 'Elimina categoria'}
            aria-label={
              confirmDelete ? `Conferma eliminazione categoria ${cat.name}` : `Elimina categoria ${cat.name}`
            }
          >
            {confirmDelete ? <AlertTriangle className="w-4 h-4 animate-pulse" /> : <Trash2 className="w-4 h-4" />}
          </button>
        )}
      </div>
    </div>
  );
});
