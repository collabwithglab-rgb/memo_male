'use client';

import { useSettingsStore, type AccentColor, type FontFamily, type FontSize } from '@/store/settingsStore';
import { useEffect, useState, useLayoutEffect } from 'react';
import { useTheme } from 'next-themes';
import { useShallow } from 'zustand/react/shallow';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ACCENT_HEX_MAP: Record<string, string> = {
  blue: '#3b82f6',
  purple: '#a855f7',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
};

function getInitialSyncVisuals(): { accent: AccentColor; font: FontFamily; size: FontSize } {
  if (typeof window === 'undefined') {
    return { accent: 'blue', font: 'sans', size: 'medium' };
  }
  try {
    const accent = (localStorage.getItem('memo_male_accent') as AccentColor) || 'blue';
    const font = (localStorage.getItem('memo_male_font_family') as FontFamily) || 'sans';
    const size = (localStorage.getItem('memo_male_font_size') as FontSize) || 'medium';
    return { accent, font, size };
  } catch {
    return { accent: 'blue', font: 'sans', size: 'medium' };
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  // Selettore atomico: re-renderizza SOLO quando questi campi visivi cambiano
  const storeVisuals = useSettingsStore(
    useShallow((s) => ({
      accentColor: s.accentColor,
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      mobileDockPosition: s.mobileDockPosition,
    }))
  );

  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [enableTransitions, setEnableTransitions] = useState(false);

  // Fast-path: legge le preferenze sincronizzate in localStorage per eliminare il FOUC
  const [syncVisuals] = useState(getInitialSyncVisuals);

  const effectiveAccent = mounted ? storeVisuals.accentColor : syncVisuals.accent;
  const effectiveFont = mounted ? storeVisuals.fontFamily : syncVisuals.font;
  const effectiveSize = mounted ? storeVisuals.fontSize : syncVisuals.size;

  const accentHex =
    effectiveAccent === 'monochrome'
      ? resolvedTheme === 'dark'
        ? '#ffffff'
        : '#000000'
      : ACCENT_HEX_MAP[effectiveAccent] || ACCENT_HEX_MAP.blue;

  // Applica la variabile CSS prima del paint per prevenire sfarfallii
  useIsomorphicLayoutEffect(() => {
    document.documentElement.style.setProperty('--accent', accentHex);
    if (accentHex === '#ffffff') {
      document.documentElement.classList.add('accent-white');
    } else {
      document.documentElement.classList.remove('accent-white');
    }
  }, [accentHex]);

  useEffect(() => {
    setMounted(true);
    // Abilita le transizioni animate solo dopo che l'idratazione iniziale è completata,
    // prevenendo layout shift animati e cambi improvvisi di font all'avvio
    const timer = setTimeout(() => {
      setEnableTransitions(true);
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  const fontClass =
    effectiveFont === 'serif'
      ? 'font-serif'
      : effectiveFont === 'mono'
      ? 'font-mono'
      : effectiveFont === 'legibility'
      ? 'font-legibility'
      : 'font-sans';

  const sizeClass =
    effectiveSize === 'small' ? 'text-sm' : effectiveSize === 'large' ? 'text-lg' : 'text-base';

  const transitionClass = enableTransitions ? 'transition-all duration-300' : 'transition-none';

  return (
    <MotionConfig reducedMotion="user">
      <div
        suppressHydrationWarning
        className={`${fontClass} ${sizeClass} ${transitionClass} flex-1 flex flex-col min-h-0`}
      >
        {children}
        <Toaster
          position="bottom-center"
          theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
          mobileOffset={
            storeVisuals.mobileDockPosition === 'bottom'
              ? { bottom: '92px' }
              : undefined
          }
          toastOptions={{
            className: 'dark:bg-neutral-900 dark:text-neutral-100 dark:border-neutral-800',
          }}
        />
      </div>
    </MotionConfig>
  );
}
