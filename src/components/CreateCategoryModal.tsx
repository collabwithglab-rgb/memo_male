'use client';

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { ICON_MAP, CATEGORY_COLORS, getCategoryTheme } from '@/utils/categories';

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

interface CreateCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Se ritorna null o false (es. nome duplicato), il modale resta aperto */
  onSave: (name: string, color: string, icon: string) => string | boolean | null | void;
}

export function CreateCategoryModal({ isOpen, onClose, onSave }: CreateCategoryModalProps) {
  const isClient = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  const [name, setName] = useState('');
  const [color, setColor] = useState('blue');
  const [icon, setIcon] = useState('Folder');
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const resetForm = useCallback(() => {
    setName('');
    setColor('blue');
    setIcon('Folder');
  }, []);

  const handleClose = useCallback(() => {
    resetForm();
    onClose();
  }, [resetForm, onClose]);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const result = onSave(trimmed, color, icon);
    if (result === null || result === false) {
      return; // Mantieni aperto su duplicato o errore
    }
    resetForm();
    onClose();
  };

  // Focus management: salva il focus prima dell'apertura e ripristinalo alla chiusura
  useEffect(() => {
    if (isOpen) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
    } else if (prevFocusRef.current && prevFocusRef.current.isConnected) {
      prevFocusRef.current.focus();
      prevFocusRef.current = null;
    }
  }, [isOpen]);

  // Chiudi premendo Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  const IconComp = ICON_MAP[icon] || ICON_MAP.Folder;
  const colTheme = getCategoryTheme(color);

  if (!isClient) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 sm:px-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-category-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-md bg-white dark:bg-neutral-900 rounded-2xl shadow-xl overflow-hidden border border-gray-100 dark:border-neutral-800"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-neutral-800">
              <h3 id="create-category-modal-title" className="text-lg font-bold">Nuova Categoria</h3>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 sm:p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-neutral-800 text-gray-400 cursor-pointer"
                aria-label="Chiudi finestra"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-6 overflow-y-auto max-h-[80dvh]">
              {/* Anteprima in tempo reale */}
              <div className="flex justify-center">
                <div className={`px-4 py-2 rounded-full flex items-center gap-2 border max-w-full ${colTheme.bg_soft} ${colTheme.text} border-transparent`}>
                  <IconComp className="w-5 h-5 shrink-0" />
                  <span className="font-semibold text-lg truncate">{name.trim() || 'Nome categoria'}</span>
                </div>
              </div>

              {/* Input Nome */}
              <div>
                <label htmlFor="category-name-input" className="block text-sm font-medium text-gray-500 mb-2">Nome</label>
                <input
                  id="category-name-input"
                  type="text"
                  autoFocus
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  placeholder="es. Matematica, Appunti vari..."
                  className="w-full bg-gray-50 dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800 rounded-xl px-4 py-3 text-base focus:ring-2 focus:ring-accent outline-none"
                />
              </div>

              {/* Selezione Colore */}
              <div>
                <span className="block text-sm font-medium text-gray-500 mb-2">Colore</span>
                <div className="flex flex-wrap gap-3">
                  {CATEGORY_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={color === c.id}
                      onClick={() => setColor(c.id)}
                      className={`w-9 h-9 rounded-full ${c.bg} transition-transform cursor-pointer ${
                        color === c.id ? `ring-2 ring-offset-2 dark:ring-offset-neutral-900 ${c.ring} scale-110` : ''
                      }`}
                      aria-label={`Colore ${c.id}`}
                    />
                  ))}
                </div>
              </div>

              {/* Selezione Icona */}
              <div>
                <span className="block text-sm font-medium text-gray-500 mb-2">Icona</span>
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                  {Object.keys(ICON_MAP).map((iconName) => {
                    const I = ICON_MAP[iconName];
                    return (
                      <button
                        key={iconName}
                        type="button"
                        aria-pressed={icon === iconName}
                        onClick={() => setIcon(iconName)}
                        className={`p-3 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                          icon === iconName
                            ? 'bg-gray-900 text-white dark:bg-white dark:text-black'
                            : 'bg-gray-50 text-gray-400 hover:bg-gray-100 dark:bg-neutral-800/50 dark:text-neutral-500 dark:hover:bg-neutral-800'
                        }`}
                        aria-label={`Icona ${iconName}`}
                      >
                        <I className="w-5 h-5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-4 bg-gray-50 dark:bg-neutral-950 border-t border-gray-100 dark:border-neutral-800 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-700 dark:text-neutral-400 dark:hover:text-neutral-200 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim()}
                className="px-6 py-2 text-sm font-semibold bg-accent text-white rounded-xl disabled:opacity-50 transition-opacity shadow-sm shadow-accent/20 cursor-pointer"
              >
                Crea Categoria
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
