'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { useNotes } from '../hooks/useNotes';
import { usePwaUpdateToast } from '../hooks/usePwaUpdateToast';
import { useDesktopControls } from '../hooks/useDesktopControls';
import { HomeView } from './views/HomeView';
import { EditorView } from './views/EditorView';
import { DesktopTitleBar } from './DesktopTitleBar';
import { WhatsNewModal } from './WhatsNewModal';
import { AnimatePresence } from 'framer-motion';
import { APP_VERSION } from '@/config/appConfig';
import { getPatchPostForVersion } from '@/data/newsData';
import {
  decideWhatsNewDisplay,
  detectExistingUser,
  readLastSeenVersion,
  markVersionAsSeen,
} from '@/utils/whatsNew';

function AppLoadingSkeleton() {
  return (
    <div
      className="flex-1 w-full max-w-3xl mx-auto px-5 pt-8 sm:px-8 flex flex-col items-center animate-pulse"
      role="status"
      aria-label="Caricamento di Memo Male"
    >
      <div className="h-10 w-64 rounded-2xl bg-gray-100 dark:bg-neutral-800/80 mb-10" />
      <div className="h-14 w-56 rounded-2xl bg-gray-100 dark:bg-neutral-800/80 mb-4" />
      <div className="h-5 w-48 rounded-full bg-gray-100 dark:bg-neutral-800/70 mb-10" />
      <div className="h-14 w-full rounded-2xl bg-gray-100 dark:bg-neutral-800/80 mb-8" />
      <div className="w-full space-y-3">
        <div className="h-20 w-full rounded-xl bg-gray-100 dark:bg-neutral-800/70" />
        <div className="h-20 w-full rounded-xl bg-gray-100 dark:bg-neutral-800/60" />
      </div>
    </div>
  );
}

export default function MemoApp() {
  const { isLoaded, notes, addOrUpdateNote, importAnyFile } = useNotes();
  usePwaUpdateToast();
  useDesktopControls();

  const [whatsNewState, setWhatsNewState] = useState<{
    isOpen: boolean;
    previousVersion: string | null;
  }>({ isOpen: false, previousVersion: null });
  const [newsSubTabRequest, setNewsSubTabRequest] = useState<
    { tab: 'articoli' | 'patch'; seq: number } | undefined
  >(undefined);
  const checkedWhatsNewRef = useRef(false);

  const currentPatchPost = useMemo(() => getPatchPostForVersion(APP_VERSION), []);

  useEffect(() => {
    if (!isLoaded || checkedWhatsNewRef.current) return;
    checkedWhatsNewRef.current = true;

    const decision = decideWhatsNewDisplay({
      currentVersion: APP_VERSION,
      lastSeenVersion: readLastSeenVersion(),
      isExistingUser: detectExistingUser(notes),
    });

    if (decision.shouldPersistCurrent) {
      markVersionAsSeen(APP_VERSION);
      return;
    }

    if (decision.shouldShow) {
      queueMicrotask(() => {
        setWhatsNewState({
          isOpen: true,
          previousVersion: decision.previousVersion,
        });
      });
    }
  }, [isLoaded, notes]);

  // Gestione apertura file nativa tramite PWA File Handling API (.md, .txt, .json, .memo)
  useEffect(() => {
    if (!isLoaded || typeof window === 'undefined') return;
    const launchQueue = (
      window as unknown as {
        launchQueue?: {
          setConsumer: (
            consumer: (launchParams: {
              files?: Array<{ getFile: () => Promise<File> }>;
            }) => void | Promise<void>
          ) => void;
        };
      }
    ).launchQueue;

    if (!launchQueue?.setConsumer) return;

    launchQueue.setConsumer(async (launchParams) => {
      if (!launchParams.files || launchParams.files.length === 0) return;
      for (const handle of launchParams.files) {
        try {
          const file = await handle.getFile();
          const result = await importAnyFile(file);
          if (result.success) {
            toast.success(result.message);
          } else {
            toast.error(result.message);
          }
        } catch {
          toast.error('Impossibile aprire il file selezionato.');
        }
      }
    });
  }, [isLoaded, importAnyFile]);

  const [appState, setAppState] = useState<'home' | 'editor'>('home');
  const [homeTab, setHomeTab] = useState<number>(0);
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);
  const [initialStudyMode, setInitialStudyMode] = useState(false);
  const [initialFocusWeakWords, setInitialFocusWeakWords] = useState(false);

  const [studyQueue, setStudyQueue] = useState<string[]>([]);
  const [studyQueueIndex, setStudyQueueIndex] = useState<number>(0);
  const [studyQueueWeakWords, setStudyQueueWeakWords] = useState(false);

  // Flag per evitare conflitti fra popstate e close programmatico
  const isClosingRef = useRef(false);

  // Tasto "Indietro" del browser
  useEffect(() => {
    const handlePopState = () => {
      if (isClosingRef.current) {
        isClosingRef.current = false;
        return;
      }
      setAppState('home');
      setCurrentNoteId(null);
      setInitialStudyMode(false);
      setInitialFocusWeakWords(false);
      setStudyQueue([]);
      setStudyQueueIndex(0);
      setStudyQueueWeakWords(false);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleCloseEditor = useCallback(() => {
    isClosingRef.current = true;
    setAppState('home');
    setCurrentNoteId(null);
    setInitialStudyMode(false);
    setInitialFocusWeakWords(false);
    setStudyQueue([]);
    setStudyQueueIndex(0);
    setStudyQueueWeakWords(false);
    window.history.back();
  }, []);

  const handleNavigateTabFromEditor = useCallback(
    (tabIndex: number) => {
      setHomeTab(tabIndex);
      handleCloseEditor();
    },
    [handleCloseEditor]
  );

  const handleCloseWhatsNew = useCallback(() => {
    markVersionAsSeen(APP_VERSION);
    setWhatsNewState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleOpenWhatsNewManually = useCallback(() => {
    setWhatsNewState((prev) => ({ ...prev, isOpen: true }));
  }, []);

  const handleOpenChangelogHistory = useCallback(() => {
    markVersionAsSeen(APP_VERSION);
    setWhatsNewState((prev) => ({ ...prev, isOpen: false }));
    setNewsSubTabRequest((prev) => ({ tab: 'patch', seq: (prev?.seq ?? 0) + 1 }));
    if (appState === 'editor') {
      handleNavigateTabFromEditor(2);
    } else {
      setHomeTab(2);
    }
  }, [appState, handleNavigateTabFromEditor]);

  if (!isLoaded) {
    return (
      <>
        <DesktopTitleBar />
        <div className="flex-1 min-h-0 w-full flex flex-col relative overflow-hidden">
          <AppLoadingSkeleton />
        </div>
      </>
    );
  }

  const handleOpenNote = (note: { id: string }, startInStudyMode = false, focusWeakWords = false) => {
    setCurrentNoteId(note.id);
    setInitialStudyMode(startInStudyMode);
    setInitialFocusWeakWords(focusWeakWords);
    setAppState('editor');
    window.history.pushState({ page: 'editor' }, '');
  };

  const handleStartStudyQueue = (noteIds: string[], focusWeakWords = false) => {
    if (!noteIds || noteIds.length === 0) return;
    setStudyQueue(noteIds);
    setStudyQueueIndex(0);
    setStudyQueueWeakWords(focusWeakWords);
    setCurrentNoteId(noteIds[0]);
    setInitialStudyMode(true);
    setInitialFocusWeakWords(focusWeakWords);
    setAppState('editor');
    window.history.pushState({ page: 'editor' }, '');
  };

  const handleNextInQueue = () => {
    if (studyQueueIndex + 1 < studyQueue.length) {
      const nextIndex = studyQueueIndex + 1;
      setStudyQueueIndex(nextIndex);
      setCurrentNoteId(studyQueue[nextIndex]);
      setInitialStudyMode(true);
      setInitialFocusWeakWords(studyQueueWeakWords);
    } else {
      setStudyQueue([]);
      setStudyQueueIndex(0);
      setStudyQueueWeakWords(false);
      handleCloseEditor();
    }
  };

  const handleExitQueue = () => {
    setStudyQueue([]);
    setStudyQueueIndex(0);
    setStudyQueueWeakWords(false);
    handleCloseEditor();
  };

  const handleStartNewNote = (title: string, category: string) => {
    const newId = Date.now().toString();
    addOrUpdateNote({
      id: newId,
      title,
      content: '',
      category,
      updatedAt: Date.now(),
    });
    setCurrentNoteId(newId);
    setInitialStudyMode(false);
    setInitialFocusWeakWords(false);
    setAppState('editor');
    window.history.pushState({ page: 'editor' }, '');
  };

  return (
    <>
      <DesktopTitleBar />
      <div className="flex-1 min-h-0 w-full flex flex-col relative overflow-hidden">
        <AnimatePresence mode="wait">
          {appState === 'home' && (
            <HomeView
              key="home"
              activeTab={homeTab}
              onChangeTab={setHomeTab}
              requestedNewsSubTab={newsSubTabRequest}
              onOpenWhatsNew={handleOpenWhatsNewManually}
              onOpenNote={handleOpenNote}
              onStartNewNote={handleStartNewNote}
              onStartStudyQueue={handleStartStudyQueue}
            />
          )}
          {appState === 'editor' && currentNoteId && (
            <EditorView
              key={`editor-${currentNoteId}`}
              noteId={currentNoteId}
              onClose={handleCloseEditor}
              onNavigateTab={handleNavigateTabFromEditor}
              initialStudyMode={initialStudyMode}
              initialFocusWeakWords={initialFocusWeakWords}
              studyQueueInfo={
                studyQueue.length > 0
                  ? { current: studyQueueIndex + 1, total: studyQueue.length }
                  : undefined
              }
              onNextInQueue={studyQueue.length > 0 ? handleNextInQueue : undefined}
              onExitQueue={studyQueue.length > 0 ? handleExitQueue : undefined}
            />
          )}
        </AnimatePresence>
      </div>
      <WhatsNewModal
        isOpen={whatsNewState.isOpen}
        version={APP_VERSION}
        previousVersion={whatsNewState.previousVersion}
        patchPost={currentPatchPost}
        onClose={handleCloseWhatsNew}
        onOpenChangelogHistory={handleOpenChangelogHistory}
      />
    </>
  );
}
