'use client';

import React, { useState, useSyncExternalStore, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Palette,
  GraduationCap,
  FolderTree,
  Database,
  SlidersHorizontal,
  ExternalLink,
  RefreshCw,
  ArrowDownToLine,
  Download,
} from 'lucide-react';
import { AppearanceSettings } from './settings/AppearanceSettings';
import { StudySettings } from './settings/StudySettings';
import { CategorySettings } from './settings/CategorySettings';
import { StorageBackupSettings } from './settings/StorageBackupSettings';
import { PwaTutorialModal } from './home/PwaTutorialModal';
import { APP_NAME, APP_VERSION, AUTHOR, ISSUES_URL, REPO_URL } from '@/config/appConfig';
import { getAppRuntimeKind, getAppRuntimeLabel } from '@/utils/runtimeEnv';
import {
  useAppUpdateState,
  checkForAppUpdates,
  applyAvailableUpdate,
} from '@/hooks/usePwaUpdateToast';
import { usePwaInstallState } from '@/hooks/usePwaInstallState';

type SettingsTab = 'all' | 'appearance' | 'study' | 'categories' | 'backup';

interface TabItem {
  id: SettingsTab;
  label: string;
  icon: React.ElementType;
}

const TABS: TabItem[] = [
  { id: 'all', label: 'Tutte', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Aspetto', icon: Palette },
  { id: 'study', label: 'Studio & Recall', icon: GraduationCap },
  { id: 'categories', label: 'Categorie', icon: FolderTree },
  { id: 'backup', label: 'Dati & Backup', icon: Database },
];

const emptySubscribe = () => () => {};

export const SettingsPanel = React.memo(function SettingsPanel() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('all');
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  const runtimeLabel = useSyncExternalStore(
    emptySubscribe,
    () => getAppRuntimeLabel(getAppRuntimeKind()),
    () => 'Browser Web'
  );

  const updateState = useAppUpdateState();
  const { isInstalled, canPromptInstall, platform, triggerNativeInstall } = usePwaInstallState();

  const handleInstallClick = useCallback(async () => {
    if (canPromptInstall) {
      const accepted = await triggerNativeInstall();
      if (accepted) return;
    }
    setIsInstallModalOpen(true);
  }, [canPromptInstall, triggerNativeInstall]);

  const isChecking = updateState.status === 'checking';
  const isDownloading = updateState.status === 'downloading';
  const hasUpdateReady = updateState.status === 'available';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      className="w-full space-y-8 pb-10"
    >
      {/* Intestazione */}
      <div className="flex flex-col items-center text-center mb-6">
        <motion.div
          animate={{ rotate: [0, 90] }}
          transition={{ duration: 0.8, ease: [0.17, 0.67, 0.83, 0.67], repeat: Infinity, repeatDelay: 5 }}
          className="mb-4 shrink-0"
        >
          <Settings className="w-12 h-12 text-sky-500 dark:text-sky-400" />
        </motion.div>
        <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-neutral-100">Impostazioni</h2>
        <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
          Personalizza la tua esperienza di studio, l&apos;aspetto visivo e la gestione dei dati.
        </p>

        {/* Tab Switcher accessibile */}
        <div
          role="tablist"
          aria-label="Sezioni impostazioni"
          className="inline-flex items-center justify-center gap-1 sm:gap-2 mt-6 p-1.5 bg-gray-100/90 dark:bg-neutral-800/90 backdrop-blur-md rounded-2xl border border-gray-200/70 dark:border-neutral-700/70 shadow-xs flex-nowrap"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`settings-tab-${tab.id}`}
                role="tab"
                aria-selected={isActive}
                aria-controls="settings-tabpanel"
                aria-label={tab.label}
                title={tab.label}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center justify-center w-11 h-11 rounded-xl transition-all cursor-pointer group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  isActive
                    ? 'text-gray-900 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="active-settings-tab"
                    className="absolute inset-0 bg-white dark:bg-neutral-700 rounded-xl shadow-xs"
                    transition={{ type: 'spring', bounce: 0.18, duration: 0.35 }}
                  />
                )}
                <Icon className="relative z-10 w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-110" />

                {/* Micro-tooltip desktop */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-gray-900/95 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-all duration-150 whitespace-nowrap z-30 translate-y-1 group-hover:translate-y-0 hidden sm:block"
                >
                  {tab.label}
                  <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-px border-4 border-transparent border-t-gray-900/95 dark:border-t-neutral-100" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenuto Sezioni */}
      <div
        id="settings-tabpanel"
        role="tabpanel"
        aria-labelledby={`settings-tab-${activeTab}`}
        className="space-y-8"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="space-y-8"
          >
            {(activeTab === 'all' || activeTab === 'appearance') && <AppearanceSettings />}
            {(activeTab === 'all' || activeTab === 'study') && <StudySettings />}
            {(activeTab === 'all' || activeTab === 'categories') && <CategorySettings />}
            {(activeTab === 'all' || activeTab === 'backup') && <StorageBackupSettings />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer App, Aggiornamenti, Open Source & Crediti */}
      <footer className="pt-6 pb-4 border-t border-gray-100 dark:border-neutral-800 text-center space-y-4">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-gray-500 dark:text-neutral-400">
          <span className="px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-neutral-800 text-gray-700 dark:text-neutral-300 font-mono">
            {APP_NAME} v{APP_VERSION}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/50">
            {runtimeLabel}
          </span>
          <span>•</span>
          <span>Open Source (Licenza MIT)</span>
        </div>

        {/* Controllo aggiornamenti + Installazione dispositivo */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {hasUpdateReady ? (
            <button
              type="button"
              onClick={() => void applyAvailableUpdate()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-accent text-white hover:opacity-90 active:scale-[0.98] transition-all shadow-sm cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {updateState.availableVersion
                ? `Installa aggiornamento (v${updateState.availableVersion})`
                : 'Installa nuova versione'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isChecking || isDownloading}
              onClick={() => void checkForAppUpdates({ manual: true })}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-gray-700 dark:text-neutral-200 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking || isDownloading ? 'animate-spin' : ''}`} />
              {isDownloading
                ? `Download aggiornamento${updateState.downloadProgress !== null ? ` (${updateState.downloadProgress}%)` : '...'}`
                : isChecking
                  ? 'Controllo aggiornamenti...'
                  : 'Controlla aggiornamenti'}
            </button>
          )}

          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60 transition-colors cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              Installa su questo dispositivo
            </button>
          )}
        </div>

        <p className="text-sm text-gray-500 dark:text-neutral-400 leading-relaxed">
          Hai trovato un bug o vuoi proporre una funzionalità?{' '}
          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-accent hover:underline font-medium"
          >
            Apri una Issue su GitHub
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-gray-500 dark:text-neutral-400 pt-1">
          <span>
            Creato da <strong className="text-gray-700 dark:text-neutral-200">{AUTHOR.name}</strong>
          </span>
          <a href={AUTHOR.website} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline font-medium">
            Portfolio ({AUTHOR.websiteLabel})
          </a>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
            GitHub
          </a>
          <a href={AUTHOR.x} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
            X ({AUTHOR.xHandle})
          </a>
          <a href={AUTHOR.youtube} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
            YouTube ({AUTHOR.youtubeHandle})
          </a>
          <a href={AUTHOR.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-accent hover:underline">
            Instagram ({AUTHOR.instagramHandle})
          </a>
        </div>
      </footer>

      <PwaTutorialModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        canPromptInstall={canPromptInstall}
        platform={platform}
        onTriggerNativeInstall={triggerNativeInstall}
      />
    </motion.div>
  );
});
