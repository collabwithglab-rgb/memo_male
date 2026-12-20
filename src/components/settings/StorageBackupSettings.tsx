'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSettingsStore, selectLastBackupDate } from '@/store/settingsStore';
import { useNotes, useNotesList } from '@/hooks/useNotes';
import { checkPersistentStorage, requestPersistentStorage, getStorageEstimate } from '@/utils/storageProtection';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert,
  ShieldCheck,
  HardDrive,
  Clock,
  FileDown,
  FileUp,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

export const StorageBackupSettings = React.memo(function StorageBackupSettings() {
  const lastBackupDate = useSettingsStore(selectLastBackupDate);
  const notes = useNotesList();
  const { exportNotes, importAnyFile, deleteAllData } = useNotes();
  const activeNotesCount = notes.filter((n) => !n.deletedAt).length;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [storageInfo, setStorageInfo] = useState<{
    persisted: boolean;
    supported: boolean;
    loading: boolean;
    usageFormatted: string;
    quotaFormatted: string;
  }>({
    persisted: false,
    supported: true,
    loading: true,
    usageFormatted: '...',
    quotaFormatted: '...',
  });

  const loadStorageInfo = useCallback(async () => {
    const pers = await checkPersistentStorage();
    const est = await getStorageEstimate();
    setStorageInfo({
      persisted: pers.persisted,
      supported: pers.supported,
      loading: false,
      usageFormatted: est.usageFormatted,
      quotaFormatted: est.quotaFormatted,
    });
  }, []);

  useEffect(() => {
    loadStorageInfo();
  }, [loadStorageInfo]);

  useEffect(() => {
    return () => {
      if (importStatusTimerRef.current) clearTimeout(importStatusTimerRef.current);
    };
  }, []);

  const handleEnablePersistence = async () => {
    const res = await requestPersistentStorage();
    await loadStorageInfo();
    if (res.persisted) {
      toast.success('Protezione persistente attivata!', {
        description:
          'Il browser ha garantito la conservazione dei tuoi appunti contro la pulizia automatica.',
      });
    } else {
      toast.info('Richiesta registrata', {
        description: 'Lo storage locale IndexedDB è attivo.',
      });
    }
  };

  // Stato per il Modal Elimina Tutto
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  const closeDeleteModal = useCallback(() => {
    setShowDeleteModal(false);
    setDeleteInput('');
  }, []);

  useEffect(() => {
    if (!showDeleteModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDeleteModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDeleteModal, closeDeleteModal]);

  // Stato per feedback Import
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState<string>('');

  const handleConfirmDeleteAll = async () => {
    if (deleteInput !== 'ELIMINA' || isDeletingAll) return;
    setIsDeletingAll(true);
    try {
      await deleteAllData();
      closeDeleteModal();
      await loadStorageInfo();
      toast.success('Tutti i dati sono stati cancellati.');
    } finally {
      setIsDeletingAll(false);
    }
  };

  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-2">
        Sicurezza &amp; Gestione Dati
      </h3>

      {/* Card Stato Protezione Storage */}
      <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl p-4 sm:p-5 border border-gray-100 dark:border-neutral-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                storageInfo.persisted
                  ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                  : 'bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
              }`}
            >
              {storageInfo.persisted ? (
                <ShieldCheck className="w-5 h-5" />
              ) : (
                <ShieldAlert className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-semibold text-sm text-gray-900 dark:text-neutral-100">
                  Archiviazione Dati Locale
                </h4>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    storageInfo.persisted
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {storageInfo.persisted ? 'Persistente & Protetta' : 'Standard'}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-neutral-400 mt-1 leading-relaxed">
                {storageInfo.persisted
                  ? 'I tuoi appunti sono protetti contro la cancellazione automatica della cache da parte di iOS/Safari e Chrome.'
                  : 'I dati risiedono in IndexedDB. Richiedi la persistenza per evitare cancellazioni involontarie del browser.'}
              </p>
            </div>
          </div>
          {!storageInfo.persisted && storageInfo.supported && (
            <button
              type="button"
              onClick={handleEnablePersistence}
              className="self-start sm:self-auto shrink-0 px-3.5 py-2 sm:py-1.5 bg-accent hover:opacity-90 text-white text-xs font-semibold rounded-lg shadow-sm transition-opacity cursor-pointer"
            >
              Attiva Protezione
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-neutral-800 text-xs">
          <div className="flex items-center gap-2 text-gray-600 dark:text-neutral-400">
            <HardDrive className="w-4 h-4 text-gray-400 shrink-0" />
            <span>
              Memoria usata:{' '}
              <strong className="text-gray-900 dark:text-neutral-200">
                {storageInfo.usageFormatted}
              </strong>
              {storageInfo.quotaFormatted && storageInfo.quotaFormatted !== 'N/D' && storageInfo.quotaFormatted !== '...' && (
                <span> / {storageInfo.quotaFormatted}</span>
              )}{' '}
              ({activeNotesCount} {activeNotesCount === 1 ? 'appunto' : 'appunti'})
            </span>
          </div>
          <div className="flex items-center gap-2 text-gray-600 dark:text-neutral-400">
            <Clock className="w-4 h-4 text-gray-400 shrink-0" />
            <span>
              Ultimo backup:{' '}
              <strong className="text-gray-900 dark:text-neutral-200">
                {lastBackupDate
                  ? new Date(lastBackupDate).toLocaleDateString('it-IT', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Mai effettuato'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Pulsanti Export / Import / Delete */}
      <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-800 divide-y divide-gray-100 dark:divide-neutral-800 overflow-hidden">
        <button
          type="button"
          onClick={() => {
            exportNotes();
            toast.success('Backup scaricato con successo!', {
              description:
                'Conserva il file scaricato per ripristinare i tuoi appunti in qualunque momento.',
            });
          }}
          className="w-full p-4 flex items-center space-x-3 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors text-left cursor-pointer"
        >
          <FileDown className="w-5 h-5 text-blue-500 shrink-0" />
          <div>
            <p className="font-medium text-gray-900 dark:text-neutral-100">Esporta Backup Completo</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Scarica tutti gli appunti, categorie e impostazioni in un file JSON.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full p-4 flex items-center space-x-3 hover:bg-gray-100 dark:hover:bg-neutral-800 transition-colors text-left cursor-pointer"
        >
          <FileUp className="w-5 h-5 text-green-500 shrink-0" />
          <div>
            <p className="font-medium text-gray-900 dark:text-neutral-100">Importa Appunti o Backup</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Supporta backup JSON (.json, .memo) o documenti Markdown/TXT (.md, .txt).
            </p>
          </div>
        </button>

        <input
          type="file"
          accept=".json,.memo,.md,.markdown,.txt"
          className="hidden"
          ref={fileInputRef}
          aria-label="Importa file di backup o appunti"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const res = await importAnyFile(file);
            setImportStatus(res.success ? 'success' : 'error');
            setImportMessage(res.message);
            if (res.success) {
              toast.success(res.message);
              loadStorageInfo();
            } else {
              toast.error(res.message);
            }
            if (importStatusTimerRef.current) clearTimeout(importStatusTimerRef.current);
            importStatusTimerRef.current = setTimeout(() => {
              setImportStatus('idle');
              setImportMessage('');
            }, 3500);
            e.target.value = '';
          }}
        />

        <AnimatePresence>
          {importStatus !== 'idle' && (
            <motion.div
              role="status"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className={`text-center text-sm font-medium p-3 border-t border-gray-100 dark:border-neutral-800 ${
                importStatus === 'success'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400'
                  : 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-400'
              }`}
            >
              {importMessage ||
                (importStatus === 'success'
                  ? 'File importato con successo!'
                  : 'Formato non valido o errore di lettura.')}
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => setShowDeleteModal(true)}
          className="w-full p-4 flex items-center space-x-3 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left group cursor-pointer"
        >
          <Trash2 className="w-5 h-5 text-red-500 group-hover:scale-110 transition-transform shrink-0" />
          <div>
            <p className="font-medium text-red-600 dark:text-red-500">Elimina Tutti i Dati</p>
            <p className="text-sm text-red-500/80 dark:text-red-400/80">
              Ripristina l&apos;applicazione alle condizioni di fabbrica. Azione irreversibile.
            </p>
          </div>
        </button>
      </div>

      {/* Modal di Eliminazione Dati con Digitazione Obbligatoria */}
      <AnimatePresence>
        {showDeleteModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-all-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm"
              onClick={closeDeleteModal}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scrollbar bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-red-100 dark:border-red-900/30 z-10"
            >
              <div className="p-6">
                <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
                  <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-500" />
                </div>
                <h3 id="delete-all-modal-title" className="text-xl font-bold mb-2">
                  Elimina tutti i dati?
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6 text-sm">
                  Questa azione è <strong>irreversibile</strong>. Tutti i tuoi appunti, categorie e
                  impostazioni verranno cancellati in modo definitivo.
                </p>

                <div className="bg-red-50 dark:bg-red-950/20 p-4 rounded-xl border border-red-100 dark:border-red-900/30 mb-6">
                  <label
                    htmlFor="delete-confirm-input"
                    className="block text-sm font-medium text-red-800 dark:text-red-400 mb-2"
                  >
                    Digita <span className="font-bold select-none">ELIMINA</span> per confermare:
                  </label>
                  <input
                    id="delete-confirm-input"
                    type="text"
                    value={deleteInput}
                    onChange={(e) => setDeleteInput(e.target.value)}
                    placeholder="ELIMINA"
                    className="w-full bg-white dark:bg-black border border-red-200 dark:border-red-800 rounded-lg px-4 py-2 text-base font-semibold focus:ring-2 focus:ring-red-500 outline-none text-center"
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={closeDeleteModal}
                    className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-800 bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:text-neutral-100 dark:hover:bg-neutral-700 rounded-xl transition-colors cursor-pointer"
                  >
                    Annulla
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteAll}
                    disabled={deleteInput !== 'ELIMINA' || isDeletingAll}
                    className="flex-1 px-4 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl disabled:opacity-50 transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isDeletingAll ? 'Eliminazione...' : 'Elimina'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
});
