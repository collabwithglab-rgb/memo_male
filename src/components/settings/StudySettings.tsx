'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  useAutoMagicSettings,
  useSettingsActions,
  type NoteLanguage,
} from '@/store/settingsStore';
import {
  Globe,
  LayoutDashboard,
  GraduationCap,
  HelpCircle,
  CaseUpper,
  Hash,
  TextSelect,
  ShieldAlert,
  Vibrate,
  Focus,
  Ghost,
} from 'lucide-react';
import { Switch, CustomSelect } from './SettingsShared';

const NOTE_LANGUAGES: { id: NoteLanguage; label: string; icon: string }[] = [
  { id: 'it', label: 'Italiano', icon: '🇮🇹' },
  { id: 'en', label: 'English', icon: '🇬🇧' },
  { id: 'es', label: 'Español', icon: '🇪🇸' },
  { id: 'fr', label: 'Français', icon: '🇫🇷' },
  { id: 'de', label: 'Deutsch', icon: '🇩🇪' },
];

export const StudySettings = React.memo(function StudySettings() {
  const settings = useAutoMagicSettings();
  const actions = useSettingsActions();

  const [localBlacklist, setLocalBlacklist] = useState(settings.blacklist.join(', '));
  const localBlacklistRef = useRef(localBlacklist);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    const joined = settings.blacklist.join(', ');
    if (!dirtyRef.current) {
      setLocalBlacklist(joined);
      localBlacklistRef.current = joined;
    }
  }, [settings.blacklist]);

  const flushBlacklist = useCallback(
    (rawValue: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      dirtyRef.current = false;
      const list = rawValue
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      actions.setBlacklist(list);
    },
    [actions]
  );

  // Salva su unmount se ci sono modifiche non ancora salvate (critico su iOS dove onBlur può non scattare al cambio tab)
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (dirtyRef.current) {
        const list = localBlacklistRef.current
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        actions.setBlacklist(list);
      }
    };
  }, [actions]);

  const handleBlacklistChange = (val: string) => {
    setLocalBlacklist(val);
    localBlacklistRef.current = val;
    dirtyRef.current = true;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      flushBlacklist(val);
    }, 500);
  };

  return (
    <div className="space-y-8">
      {/* Profilo di Studio */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-2">
          Profilo di Studio
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card Essenziale */}
          <button
            type="button"
            aria-pressed={settings.appMode === 'simple'}
            onClick={() => actions.setAppMode('simple')}
            className={`relative p-5 rounded-2xl border-2 text-left transition-all duration-200 group cursor-pointer ${
              settings.appMode === 'simple'
                ? 'border-accent bg-accent/5 dark:bg-accent/10 shadow-sm'
                : 'border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800/50 hover:border-gray-300 dark:hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div
                className={`p-2.5 rounded-xl transition-colors ${
                  settings.appMode === 'simple'
                    ? 'bg-accent text-white'
                    : 'bg-gray-200 dark:bg-neutral-700 text-gray-500 dark:text-gray-400'
                }`}
              >
                <LayoutDashboard className="w-5 h-5" />
              </div>
              <div>
                <h4
                  className={`font-bold text-lg leading-tight ${
                    settings.appMode === 'simple' ? 'text-accent' : ''
                  }`}
                >
                  Essenziale
                </h4>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-0.5">
                  Studio rapido e senza distrazioni
                </p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-gray-600 dark:text-gray-300">
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Interfaccia ridotta all&apos;osso</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Meno impostazioni e opzioni</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Ideale per iniziare subito a studiare</span>
              </li>
            </ul>
          </button>

          {/* Card Avanzata */}
          <button
            type="button"
            aria-pressed={settings.appMode === 'pro'}
            onClick={() => actions.setAppMode('pro')}
            className={`relative p-5 rounded-2xl border-2 text-left transition-all duration-200 group cursor-pointer ${
              settings.appMode === 'pro'
                ? 'border-accent bg-accent/5 dark:bg-accent/10 shadow-sm'
                : 'border-gray-200 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-800/50 hover:border-gray-300 dark:hover:border-neutral-700'
            }`}
          >
            <div className="flex items-center space-x-3 mb-4">
              <div
                className={`p-2.5 rounded-xl transition-colors ${
                  settings.appMode === 'pro'
                    ? 'bg-accent text-white'
                    : 'bg-gray-200 dark:bg-neutral-700 text-gray-500 dark:text-gray-400'
                }`}
              >
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <h4
                  className={`font-bold text-lg leading-tight ${
                    settings.appMode === 'pro' ? 'text-accent' : ''
                  }`}
                >
                  Avanzata
                </h4>
                <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-0.5">
                  Massimo controllo sul tool
                </p>
              </div>
            </div>
            <ul className="space-y-2.5 text-sm text-gray-600 dark:text-gray-300">
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Tutto sbloccato (100% delle funzioni)</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Markdown, LaTeX e Ripasso Spaziato</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <span className="text-emerald-500 shrink-0 font-bold mt-0.5">✓</span>
                <span className="leading-snug">Regole personalizzate e Hardcore mode</span>
              </li>
            </ul>
          </button>
        </div>
      </section>

      {/* Lingua degli Appunti */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-2">
          Lingua degli Appunti
        </h3>
        <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start space-x-3 pr-2 sm:pr-4 flex-1">
            <Globe className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Lingua Principale</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Adatta l&apos;algoritmo Auto-Magic alla lingua che stai studiando.
              </p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Lingua principale degli appunti"
            value={settings.noteLanguage}
            onChange={(val) => actions.setNoteLanguage(val as NoteLanguage)}
            options={NOTE_LANGUAGES.map((l) => ({ value: l.id, label: l.label, icon: l.icon }))}
            className="w-full sm:w-auto min-w-[140px] shrink-0"
          />
        </div>
      </section>

      {/* Regole Auto-Magic (Pro Mode) */}
      {settings.appMode === 'pro' && (
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-2">
            Regole &amp; Algoritmi &quot;Auto-Magic&quot;
          </h3>
          <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-800 divide-y divide-gray-100 dark:divide-neutral-800">
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <HelpCircle className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Modalità Indizio (Hint Mode)</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Mostra prima e ultima lettera delle parole nei blocchi coperti.
                  </p>
                </div>
              </div>
              <Switch
                label="Modalità Indizio"
                checked={settings.hintMode}
                onChange={actions.setHintMode}
              />
            </div>

            <div className="p-4 flex items-center justify-between">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <CaseUpper className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Priorità Maiuscole (Nomi Propri)</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Dai priorità alle parole con iniziale maiuscola nell&apos;estrazione.
                  </p>
                </div>
              </div>
              <Switch
                label="Priorità Maiuscole"
                checked={settings.autoObscureCapitals}
                onChange={actions.setAutoObscureCapitals}
              />
            </div>

            <div className="p-4 flex items-center justify-between">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <Hash className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Numeri e Date</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Oscura in automatico date storiche, anni o cifre numeriche.
                  </p>
                </div>
              </div>
              <Switch
                label="Oscura numeri e date"
                checked={settings.autoObscureNumbers}
                onChange={actions.setAutoObscureNumbers}
              />
            </div>

            <div className="p-4 flex items-center justify-between">
              <div className="flex items-start space-x-3 pr-2 w-full">
                <TextSelect className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div className="flex-1 w-full">
                  <div className="flex justify-between items-center gap-2 mb-2">
                    <div>
                      <p className="font-medium">Lunghezza Minima Parola Chiave</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Ignora i concetti più corti della soglia impostata.
                      </p>
                    </div>
                    <div className="bg-accent/10 text-accent font-bold px-3 py-1 rounded-lg shrink-0 text-sm">
                      {settings.autoObscureMinLength} lettere
                    </div>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="10"
                    aria-label="Lunghezza minima parola chiave"
                    value={settings.autoObscureMinLength}
                    onChange={(e) => actions.setAutoObscureMinLength(parseInt(e.target.value, 10))}
                    className="w-full accent-accent cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="p-4">
              <div className="flex items-start space-x-3 mb-2">
                <ShieldAlert className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <label htmlFor="settings-blacklist-textarea" className="font-medium block">
                    Blacklist (Parole da ignorare)
                  </label>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Separale con una virgola. Non verranno mai oscurate.
                  </p>
                </div>
              </div>
              <textarea
                id="settings-blacklist-textarea"
                value={localBlacklist}
                onChange={(e) => handleBlacklistChange(e.target.value)}
                onBlur={() => flushBlacklist(localBlacklist)}
                className="w-full mt-2 p-3 bg-white dark:bg-neutral-950 border border-gray-200 dark:border-neutral-800 rounded-xl text-base sm:text-sm focus:ring-2 focus:ring-accent outline-none resize-y"
                rows={3}
                placeholder="es. Tuttavia, Inoltre, Quindi, Esempio"
              />
            </div>

            <div className="p-4 flex items-center justify-between border-t border-gray-100 dark:border-neutral-800">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <Vibrate className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Feedback Tattile (Vibrazione)</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Micro-vibrazione aptica quando riveli una parola su smartphone.
                  </p>
                </div>
              </div>
              <Switch
                label="Feedback tattile"
                checked={settings.hapticFeedback}
                onChange={actions.setHapticFeedback}
              />
            </div>

            <div className="p-4 flex items-center justify-between border-t border-gray-100 dark:border-neutral-800">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <Focus className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Modalità Zen</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Nasconde intestazioni e toolbar per la massima concentrazione.
                  </p>
                </div>
              </div>
              <Switch
                label="Modalità Zen"
                checked={settings.zenMode}
                onChange={actions.setZenMode}
              />
            </div>

            <div className="p-4 flex items-center justify-between border-t border-gray-100 dark:border-neutral-800">
              <div className="flex items-start space-x-3 pr-2 sm:pr-4">
                <Ghost className="w-5 h-5 text-purple-500 mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium">Difficoltà Hardcore</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Mantiene attiva e visibile una sola parola alla volta.
                  </p>
                </div>
              </div>
              <Switch
                label="Difficoltà Hardcore"
                checked={settings.hardcoreMode}
                onChange={actions.setHardcoreMode}
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
});
