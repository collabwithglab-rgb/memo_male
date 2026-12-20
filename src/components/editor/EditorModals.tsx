'use client';

import React, { memo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { CreateCategoryModal } from '../CreateCategoryModal';
import type { useEditorLogic } from './useEditorLogic';

export interface EditorModalsProps {
  editor: ReturnType<typeof useEditorLogic>;
}

export const EditorModals = memo(function EditorModals({ editor }: EditorModalsProps) {
  const {
    saveStatus,
    showRevealAllConfirm,
    setShowRevealAllConfirm,
    showDeleteConfirm,
    setShowDeleteConfirm,
    handleRevealAll,
    isCategoryModalOpen,
    setIsCategoryModalOpen,
    addCategory,
    setSelectedCategory,
    addOrUpdateNote,
    buildCurrentNote,
    deleteNote,
    noteId,
    onClose,
  } = editor;

  // Gestione tasto Escape per chiudere i modali di conferma
  useEffect(() => {
    if (!showRevealAllConfirm && !showDeleteConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowRevealAllConfirm(false);
        setShowDeleteConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showRevealAllConfirm, showDeleteConfirm, setShowRevealAllConfirm, setShowDeleteConfirm]);

  return (
    <>
      {/* Banner Critico Errore Salvataggio / Spazio Esaurito */}
      <AnimatePresence>
        {saveStatus === 'error' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-red-500 text-white px-5 py-3 text-sm sm:text-base font-medium flex items-start gap-2 shadow-inner print:hidden"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong>🚨 Memoria Piena!</strong> I tuoi ultimi cambiamenti non sono stati salvati.
              <br />
              Torna alla Home, clicca su &quot;Esporta Backup&quot; per salvare i tuoi dati, e cancella alcuni vecchi appunti per liberare spazio.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal di creazione categoria con selezione automatica nella nota corrente */}
      <CreateCategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        onSave={(name, color, icon) => {
          const newId = addCategory(name, color, icon);
          if (newId) {
            setSelectedCategory(newId);
            addOrUpdateNote(buildCurrentNote({ category: newId }));
            return newId;
          }
          return null;
        }}
      />

      {/* Modal di conferma "Rivela tutto" */}
      <AnimatePresence>
        {showRevealAllConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm print:hidden"
            onClick={() => setShowRevealAllConfirm(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="reveal-all-title"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-neutral-800 max-w-sm w-full p-6"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 id="reveal-all-title" className="font-bold text-gray-900 dark:text-white text-lg">
                    Rivelare tutte le parole?
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
                    Rivelando tutto, la sessione verrà compromessa e <strong>non guadagnerai XP</strong> per questa sessione di studio.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowRevealAllConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-300 font-medium text-sm hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={handleRevealAll}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Rivela tutto
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal custom di conferma "Elimina appunto" (sostituisce window.confirm) */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm print:hidden"
            onClick={() => setShowDeleteConfirm(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-note-title"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-neutral-800 max-w-sm w-full p-6"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <h3 id="delete-note-title" className="font-bold text-gray-900 dark:text-white text-lg">
                    Spostare nel cestino?
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
                    L&apos;appunto verrà spostato nel Cestino e potrai ripristinarlo entro 30 giorni.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-300 font-medium text-sm hover:bg-gray-200 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    deleteNote(noteId);
                    toast.success('Appunto spostato nel cestino');
                    onClose();
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Sposta nel cestino
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
});
