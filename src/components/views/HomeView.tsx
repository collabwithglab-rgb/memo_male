'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Bell, HelpCircle, Home, Settings, Shield, Trophy } from 'lucide-react';
import { ExpandableTabs } from '../ui/expandable-tabs';
import { toast } from 'sonner';
import { useNotes, type Note, type Category } from '../../hooks/useNotes';
import { useSettingsStore } from '../../store/settingsStore';
import { useShallow } from 'zustand/react/shallow';
import { CreateCategoryModal } from '../CreateCategoryModal';
import { getDueNotes, getWeakNotes, getNewNotesToLearn, getNoteWeakCount } from '@/utils/srsUtils';

// Sotto-componenti della Dashboard caricati subito
import { HomeHeader } from '../home/HomeHeader';
import { NoteGrid } from '../home/NoteGrid';
import { HomeSupportTab } from '../home/HomeSupportTab';
import { HomePrivacyTab } from '../home/HomePrivacyTab';
import { HomeConfirmDialog, type ConfirmDialogState } from '../home/HomeConfirmDialog';

// Tab pesanti caricati in lazy loading solo quando selezionati
function TabPanelSkeleton() {
  return (
    <div className="flex-1 flex flex-col gap-4 py-8 px-2 animate-pulse" aria-busy="true">
      <div className="h-8 w-48 rounded-xl bg-gray-100 dark:bg-neutral-800" />
      <div className="h-32 w-full rounded-2xl bg-gray-100 dark:bg-neutral-800/80" />
      <div className="h-44 w-full rounded-2xl bg-gray-100 dark:bg-neutral-800/60" />
    </div>
  );
}

const SettingsPanel = dynamic(
  () => import('../SettingsPanel').then((mod) => mod.SettingsPanel),
  { ssr: false, loading: () => <TabPanelSkeleton /> }
);

const StatsSection = dynamic(
  () => import('../StatsSection').then((mod) => mod.StatsSection),
  { ssr: false, loading: () => <TabPanelSkeleton /> }
);

const HomeNewsTab = dynamic(
  () => import('../home/HomeNewsTab').then((mod) => mod.HomeNewsTab),
  { ssr: false, loading: () => <TabPanelSkeleton /> }
);

function NavHealthDot({
  status,
}: {
  status: { color: 'rose' | 'amber' | 'emerald' | 'sky'; pulse: boolean; tooltip: string };
}) {
  const colorMap = {
    rose: 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.6)]',
    amber: 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.6)]',
    emerald: 'bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,0.4)]',
    sky: 'bg-sky-500 shadow-[0_0_4px_rgba(14,165,233,0.4)]',
  };

  return (
    <span
      className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-neutral-900 pointer-events-none z-20 ${colorMap[status.color]} ${
        status.pulse ? 'animate-pulse' : ''
      }`}
      title={status.tooltip}
      aria-label={status.tooltip}
    />
  );
}

interface HomeViewProps {
  activeTab?: number;
  onChangeTab?: (tabIndex: number) => void;
  requestedNewsSubTab?: { tab: 'articoli' | 'patch'; seq: number };
  onOpenWhatsNew?: () => void;
  onOpenNote: (note: Note, startInStudyMode?: boolean, focusWeakWords?: boolean) => void;
  onStartNewNote: (title: string, category: string) => void;
  onStartStudyQueue?: (noteIds: string[], focusWeakWords?: boolean) => void;
}

export function HomeView({
  activeTab: controlledTab,
  onChangeTab,
  requestedNewsSubTab,
  onOpenWhatsNew,
  onOpenNote,
  onStartNewNote,
  onStartStudyQueue,
}: HomeViewProps) {
  const settings = useSettingsStore(
    useShallow((s) => ({
      globalXp: s.globalXp,
      desktopLayout: s.desktopLayout,
      layoutDensity: s.layoutDensity,
      mobileDockPosition: s.mobileDockPosition,
    }))
  );

  const {
    notes,
    categories,
    deleteNote,
    restoreNote,
    emptyTrash,
    addCategory,
    deleteCategory,
    exportNotes,
    importAnyFile,
    addOrUpdateNote,
  } = useNotes();

  const [internalTab, setInternalTab] = useState<number>(0);
  const activeTab = controlledTab ?? internalTab;

  const setActiveTab = useCallback(
    (nextTab: number | null) => {
      if (nextTab === null) return;
      if (onChangeTab) {
        onChangeTab(nextTab);
      } else {
        setInternalTab(nextTab);
      }
    },
    [onChangeTab]
  );

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState<string>('');
  const importStatusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextTopScrollRef = useRef(false);
  const anchorRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Riposiziona la vista in cima quando cambia tab (senza confliggere con lo scroll verso un'ancora)
  useEffect(() => {
    if (skipNextTopScrollRef.current) {
      skipNextTopScrollRef.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    const scrollContainers = document.querySelectorAll('.overflow-y-auto');
    scrollContainers.forEach((container) => {
      container.scrollTo({ top: 0, behavior: 'instant' });
    });
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (importStatusTimerRef.current) clearTimeout(importStatusTimerRef.current);
      if (anchorRetryTimerRef.current) clearTimeout(anchorRetryTimerRef.current);
    };
  }, []);

  // Stato di salute dello studio (coerente ovunque: Weak=Rose, Due=Amber, New=Sky, Mastered=Emerald)
  const healthStatus = useMemo(() => {
    const activeNotes = notes.filter((n) => !n.deletedAt);
    if (activeNotes.length === 0) return null;

    const weakList = getWeakNotes(activeNotes);
    const dueList = getDueNotes(activeNotes);
    const newList = getNewNotesToLearn(activeNotes);

    if (weakList.length > 0) {
      const totalWords = weakList.reduce((acc, n) => acc + getNoteWeakCount(n), 0);
      return {
        color: 'rose' as const,
        pulse: true,
        tooltip: `${weakList.length} ${weakList.length === 1 ? 'appunto con errori' : 'appunti con errori'} (${totalWords} ${
          totalWords === 1 ? 'parola debole' : 'parole deboli'
        })`,
      };
    }

    if (dueList.length > 0) {
      return {
        color: 'amber' as const,
        pulse: true,
        tooltip: `${dueList.length} ${dueList.length === 1 ? 'appunto in scadenza oggi' : 'appunti in scadenza oggi'}`,
      };
    }

    if (newList.length > 0) {
      return {
        color: 'sky' as const,
        pulse: false,
        tooltip: `${newList.length} ${newList.length === 1 ? 'appunto nuovo mai studiato' : 'appunti nuovi mai studiati'}`,
      };
    }

    return {
      color: 'emerald' as const,
      pulse: false,
      tooltip: 'Tutti gli appunti sono consolidati o in pari!',
    };
  }, [notes]);

  const expandableTabs = useMemo(
    () => [
      { title: 'Dashboard', icon: Home },
      {
        title: 'Profilo',
        icon: Trophy,
        badge: healthStatus ? <NavHealthDot status={healthStatus} /> : undefined,
      },
      { title: 'Novità', icon: Bell },
      { title: 'Impostazioni', icon: Settings },
      { title: 'Supporto', icon: HelpCircle },
      { title: 'Privacy', icon: Shield },
    ],
    [healthStatus]
  );

  const sidebarTabs = useMemo(
    () => [
      { title: 'Dashboard', icon: Home, index: 0 },
      {
        title: 'Profilo',
        icon: Trophy,
        index: 1,
        badge: healthStatus ? <NavHealthDot status={healthStatus} /> : undefined,
      },
      { title: 'Novità', icon: Bell, index: 2 },
      { title: 'Impostazioni', icon: Settings, index: 3 },
      { title: 'Supporto', icon: HelpCircle, index: 4 },
      { title: 'Privacy', icon: Shield, index: 5 },
    ],
    [healthStatus]
  );

  const scrollToElementWithRetry = useCallback(
    (elementId: string, block: ScrollLogicalPosition, focusElement = false, attempts = 15) => {
      if (anchorRetryTimerRef.current) clearTimeout(anchorRetryTimerRef.current);

      const tryFind = (remaining: number) => {
        const el = document.getElementById(elementId);
        if (el instanceof HTMLElement) {
          if (focusElement) el.focus();
          el.scrollIntoView({ behavior: 'smooth', block });
          return;
        }
        if (remaining > 0) {
          anchorRetryTimerRef.current = setTimeout(() => tryFind(remaining - 1), 100);
        }
      };

      anchorRetryTimerRef.current = setTimeout(() => tryFind(attempts), 80);
    },
    []
  );

  const handleCrossLink = useCallback(
    (tabIndex: number) => {
      setActiveTab(tabIndex);
    },
    [setActiveTab]
  );

  // Navigazione diretta da CTA degli articoli interattivi
  useEffect(() => {
    const handleNavEvent = (e: Event) => {
      const custom = e as CustomEvent<{ tabIndex?: number; action?: string }>;
      if (!custom.detail || typeof custom.detail.tabIndex !== 'number') return;

      const { tabIndex, action } = custom.detail;
      if (action === 'scroll-biomes') {
        skipNextTopScrollRef.current = true;
        setActiveTab(1);
        scrollToElementWithRetry('biomes-timeline-section', 'start');
        return;
      }

      if (action === 'scroll-review' || action === 'scroll-study-hub') {
        skipNextTopScrollRef.current = true;
        setActiveTab(1);
        scrollToElementWithRetry('study-hub-section', 'start');
        return;
      }

      if (action === 'focus-editor') {
        skipNextTopScrollRef.current = true;
        setActiveTab(0);
        scrollToElementWithRetry('note-title-input', 'center', true);
        return;
      }

      handleCrossLink(tabIndex);
    };

    window.addEventListener('memo:navigate-tab', handleNavEvent);
    return () => window.removeEventListener('memo:navigate-tab', handleNavEvent);
  }, [handleCrossLink, setActiveTab, scrollToElementWithRetry]);

  const handleImportFile = useCallback(
    async (file: File) => {
      const res = await importAnyFile(file);
      setImportStatus(res.success ? 'success' : 'error');
      setImportMessage(res.message);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
      if (importStatusTimerRef.current) clearTimeout(importStatusTimerRef.current);
      importStatusTimerRef.current = setTimeout(() => {
        setImportStatus('idle');
        setImportMessage('');
      }, 3500);
    },
    [importAnyFile]
  );

  const handleImportFromInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      handleImportFile(file);
      e.target.value = '';
    },
    [handleImportFile]
  );

  const handleEmptyTrashRequest = useCallback(() => {
    setConfirmDialog({
      title: 'Svuotare il cestino?',
      message:
        'Tutti gli appunti nel cestino verranno eliminati definitivamente. Questa azione è irreversibile.',
      confirmLabel: 'Svuota',
      onConfirm: () => {
        emptyTrash();
        setConfirmDialog(null);
      },
    });
  }, [emptyTrash]);

  const handleDeleteCategoryRequest = useCallback(
    (cat: Category) => {
      setConfirmDialog({
        title: `Eliminare "${cat.name}"?`,
        message: 'Gli appunti al suo interno verranno spostati nella prima categoria disponibile.',
        confirmLabel: 'Elimina',
        onConfirm: () => {
          deleteCategory(cat.id);
          setConfirmDialog(null);
        },
      });
    },
    [deleteCategory]
  );

  return (
    <motion.div
      key="home"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex-1 w-full flex flex-col md:flex-row max-w-7xl mx-auto h-full min-h-0 relative"
    >
      {/* Sidebar Desktop */}
      {settings.desktopLayout === 'sidebar' && (
        <aside className="hidden md:flex flex-col w-[240px] lg:w-[280px] p-6 border-r border-gray-100 dark:border-neutral-800 sticky top-0 h-full overflow-y-auto shrink-0">
          <div className="mb-10 mt-4 flex items-baseline gap-2 px-2">
            <span className="text-gray-900 dark:text-white text-3xl font-bold">Memo</span>
            <span className="text-accent font-cursive text-3xl font-normal">Male</span>
          </div>

          <nav aria-label="Navigazione laterale" className="flex flex-col gap-2">
            {sidebarTabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.index;
              return (
                <button
                  key={tab.index}
                  type="button"
                  aria-current={isSelected ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.index)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-gray-100 dark:bg-neutral-800 text-gray-900 dark:text-white font-medium'
                      : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                    {tab.badge}
                  </div>
                  <span>{tab.title}</span>
                </button>
              );
            })}
          </nav>
        </aside>
      )}

      {/* Main Content Viewport */}
      <main
        className={`home-main-viewport flex-1 w-full max-w-3xl mx-auto flex flex-col min-h-0 ${
          settings.layoutDensity === 'compact' ? 'px-3 pt-3 sm:px-5 sm:pt-5' : 'px-5 pt-5 sm:px-8 sm:pt-8'
        }`}
      >
        {/* Navigazione Superiore (Desktop Classic o Mobile Top) */}
        {(!settings.mobileDockPosition ||
          settings.mobileDockPosition === 'top' ||
          !settings.desktopLayout ||
          settings.desktopLayout === 'classic') && (
          <div
            className={`home-top-tabs flex justify-center shrink-0 mb-4 sm:mb-8 ${
              settings.desktopLayout === 'sidebar' ? 'md:hidden' : ''
            } ${settings.mobileDockPosition === 'bottom' ? 'hidden md:flex' : ''}`}
          >
            <ExpandableTabs selected={activeTab} onChange={setActiveTab} tabs={expandableTabs} />
          </div>
        )}

        {/* Tab 0: Dashboard Appunti */}
        {activeTab === 0 && (
          <div
            className={`flex-1 flex flex-col w-full min-h-0 ${
              notes.length === 0 ? 'overflow-y-auto no-scrollbar' : ''
            }`}
          >
            <HomeHeader
              globalXp={settings.globalXp}
              desktopLayout={settings.desktopLayout}
              layoutDensity={settings.layoutDensity}
              notesCount={notes.length}
              categories={categories}
              onStartNewNote={onStartNewNote}
              onOpenCreateCategoryModal={() => setIsCategoryModalOpen(true)}
              onImportFile={handleImportFile}
            />

            <input
              id="home-import-input-main"
              type="file"
              accept=".json,.memo,.md,.markdown,.txt"
              className="hidden"
              onChange={handleImportFromInput}
            />

            {notes.length > 0 && (
              <NoteGrid
                notes={notes}
                categories={categories}
                isMobile={isMobile}
                layoutDensity={settings.layoutDensity}
                onOpenNote={onOpenNote}
                onAddOrUpdateNote={addOrUpdateNote}
                onDeleteNote={deleteNote}
                onRestoreNote={restoreNote}
                onEmptyTrashRequest={handleEmptyTrashRequest}
                onDeleteCategoryRequest={handleDeleteCategoryRequest}
                onExportBackup={exportNotes}
                onImportBackup={handleImportFromInput}
                importStatus={importStatus}
                importMessage={importMessage}
              />
            )}
          </div>
        )}

        {/* Tab 1: Profilo, Study Hub e Gamification */}
        {activeTab === 1 && (
          <div className="flex-1 flex flex-col pt-6 px-5 pb-24 sm:pt-10 sm:px-10 md:pb-6 bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border-t border-l border-r sm:border-b border-gray-200 dark:border-neutral-800 shadow-sm w-full overflow-y-auto no-scrollbar">
            <StatsSection onOpenNote={onOpenNote} onStartStudyQueue={onStartStudyQueue} />
          </div>
        )}

        {/* Tab 2: Bacheca Novità */}
        {activeTab === 2 && <HomeNewsTab requestedSubTab={requestedNewsSubTab} />}

        {/* Tab 3: Impostazioni */}
        {activeTab === 3 && (
          <div className="flex-1 flex flex-col p-6 pb-24 sm:p-10 md:pb-10 bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border-t border-l border-r sm:border-b border-gray-200 dark:border-neutral-800 shadow-sm overflow-y-auto no-scrollbar">
            <SettingsPanel onOpenWhatsNew={onOpenWhatsNew} />
          </div>
        )}

        {/* Tab 4: Supporto e FAQ */}
        {activeTab === 4 && <HomeSupportTab onCrossLink={handleCrossLink} />}

        {/* Tab 5: Privacy e Termini */}
        {activeTab === 5 && <HomePrivacyTab onCrossLink={handleCrossLink} />}

        {/* Modale Creazione Categoria */}
        <CreateCategoryModal
          isOpen={isCategoryModalOpen}
          onClose={() => setIsCategoryModalOpen(false)}
          onSave={(name, color, icon) => {
            const newId = addCategory(name, color, icon);
            if (!newId) {
              toast.error('Esiste già una categoria con questo nome.');
              return null;
            }
            return newId;
          }}
        />
      </main>

      {/* Bottom Navigation Dock per Smartphone */}
      {settings.mobileDockPosition === 'bottom' && (
        <div
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none px-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          <div className="pointer-events-auto shadow-2xl rounded-2xl mb-1.5">
            <ExpandableTabs selected={activeTab} onChange={setActiveTab} tabs={expandableTabs} />
          </div>
        </div>
      )}

      {/* Modale di conferma generico con accessibilità ARIA */}
      <HomeConfirmDialog dialog={confirmDialog} onClose={() => setConfirmDialog(null)} />
    </motion.div>
  );
}
