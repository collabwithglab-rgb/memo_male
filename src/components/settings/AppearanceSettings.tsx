'use client';

import React from 'react';
import { useTheme } from 'next-themes';
import {
  useAppearanceSettings,
  useSettingsActions,
  type AccentColor,
  type PaperTone,
  type PaperContrast,
} from '@/store/settingsStore';
import {
  Sun,
  Type,
  Palette,
  EyeOff,
  LayoutDashboard,
  Grid3X3,
  TextSelect,
  SunMedium,
  Contrast,
} from 'lucide-react';
import { CustomSelect } from './SettingsShared';

const ACCENT_COLORS: { value: AccentColor; bg: string; name: string }[] = [
  { value: 'blue', bg: 'bg-blue-500', name: 'Blu' },
  { value: 'purple', bg: 'bg-purple-500', name: 'Viola' },
  { value: 'emerald', bg: 'bg-emerald-500', name: 'Smeraldo' },
  { value: 'amber', bg: 'bg-amber-500', name: 'Ambra' },
  { value: 'rose', bg: 'bg-rose-500', name: 'Rosa' },
  {
    value: 'monochrome',
    bg: 'bg-[linear-gradient(135deg,white_50%,black_50%)] border border-gray-300 dark:border-neutral-600',
    name: 'Monocromatico',
  },
];

export const AppearanceSettings = React.memo(function AppearanceSettings() {
  const { theme, setTheme } = useTheme();
  const settings = useAppearanceSettings();
  const actions = useSettingsActions();

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pl-2">
        Aspetto &amp; Stile Visivo
      </h3>
      <div className="bg-gray-50 dark:bg-neutral-800/50 rounded-2xl shadow-sm border border-gray-100 dark:border-neutral-800 divide-y divide-gray-100 dark:divide-neutral-800">
        {/* Tema */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <Sun className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Tema</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Scegli la modalità visiva</p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Selezione tema"
            className="grid grid-cols-3 sm:flex bg-gray-100 dark:bg-neutral-800 p-1 rounded-lg gap-1 w-full sm:w-auto"
          >
            {(['light', 'dark', 'system'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={theme === t}
                onClick={() => setTheme(t)}
                className={`px-3 py-2 sm:py-1.5 rounded-md text-sm font-medium transition-all flex justify-center items-center cursor-pointer ${
                  theme === t
                    ? 'bg-white dark:bg-neutral-600 shadow-sm text-black dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                }`}
              >
                {t === 'light' ? 'Chiaro' : t === 'dark' ? 'Scuro' : 'Sistema'}
              </button>
            ))}
          </div>
        </div>

        {/* Font */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <Type className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Stile Testo</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Tipografia per gli appunti</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Stile testo"
            value={settings.fontFamily}
            onChange={(val) => actions.setFontFamily(val as 'sans' | 'serif' | 'mono' | 'legibility')}
            options={[
              { value: 'sans', label: 'Moderno (Sans)' },
              { value: 'serif', label: 'Classico (Serif)' },
              { value: 'mono', label: 'Codice (Mono)' },
              { value: 'legibility', label: 'Massima Leggibilità' },
            ]}
            className="w-full sm:w-48"
          />
        </div>

        {/* Dimensione Testo */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <TextSelect className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Dimensione</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Grandezza del font editor</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Dimensione testo"
            value={settings.fontSize}
            onChange={(val) => actions.setFontSize(val as 'small' | 'medium' | 'large')}
            options={[
              { value: 'small', label: 'Piccolo' },
              { value: 'medium', label: 'Medio' },
              { value: 'large', label: 'Grande' },
            ]}
            className="w-full sm:w-40"
          />
        </div>

        {/* Colore Principale */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <Palette className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Colore Principale</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Personalizza l&apos;accento visivo</p>
            </div>
          </div>
          <div
            role="group"
            aria-label="Colore principale"
            className="flex flex-wrap gap-3 sm:gap-2 bg-gray-100 dark:bg-neutral-800 p-2 sm:p-1.5 rounded-lg w-full sm:w-auto justify-center"
          >
            {ACCENT_COLORS.map((color) => (
              <button
                key={color.value}
                type="button"
                aria-pressed={settings.accentColor === color.value}
                onClick={() => actions.setAccentColor(color.value)}
                title={color.name}
                aria-label={`Accento ${color.name}`}
                className={`w-8 h-8 sm:w-7 sm:h-7 rounded-full ${color.bg} transition-transform cursor-pointer ${
                  settings.accentColor === color.value
                    ? 'ring-2 ring-offset-2 dark:ring-offset-neutral-800 ring-black dark:ring-white scale-110'
                    : 'hover:scale-110'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Stile Oscuramento */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <EyeOff className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Stile Oscuramento</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Effetto sui blocchi Active Recall</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Stile oscuramento"
            value={settings.obscureStyle}
            onChange={(val) => actions.setObscureStyle(val as 'solid' | 'blur' | 'minimal')}
            options={[
              { value: 'solid', label: 'Solido (Classico)' },
              { value: 'blur', label: 'Sfocato (Spoiler)' },
              { value: 'minimal', label: 'Minimal (Tratteggiato)' },
            ]}
            className="w-full sm:w-48"
          />
        </div>

        {/* Densità Layout */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <LayoutDashboard className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Layout Densità</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Spaziatura card e interfaccia</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Densità layout"
            value={settings.layoutDensity}
            onChange={(val) => actions.setLayoutDensity(val as 'relaxed' | 'compact')}
            options={[
              { value: 'relaxed', label: 'Rilassato' },
              { value: 'compact', label: 'Compatto' },
            ]}
            className="w-full sm:w-40"
          />
        </div>

        {/* Stile Layout Desktop */}
        <div className="p-4 hidden md:flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <LayoutDashboard className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Layout Desktop</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Posizionamento toolbar principale</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Layout desktop"
            value={settings.desktopLayout || 'classic'}
            onChange={(val) => actions.setDesktopLayout(val as 'classic' | 'sidebar')}
            options={[
              { value: 'classic', label: 'Classico (Alto)' },
              { value: 'sidebar', label: 'Barra Laterale' },
            ]}
            className="w-full sm:w-48"
          />
        </div>

        {/* Posizione Navigazione Mobile */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 md:hidden">
          <div className="flex items-center space-x-3">
            <LayoutDashboard className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Navigazione Mobile</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Posizione della barra comandi</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Posizione navigazione mobile"
            value={settings.mobileDockPosition || 'top'}
            onChange={(val) => actions.setMobileDockPosition(val as 'top' | 'bottom')}
            options={[
              { value: 'top', label: 'In Alto' },
              { value: 'bottom', label: 'In Basso' },
            ]}
            className="w-full sm:w-40"
          />
        </div>

        {/* Tipo di Foglio */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <Grid3X3 className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Sfondo Foglio</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Texture per la visualizzazione lettura</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Sfondo foglio"
            value={settings.paperType}
            onChange={(val) => actions.setPaperType(val as 'grid' | 'lines' | 'blank')}
            options={[
              { value: 'grid', label: 'Quadretti' },
              { value: 'lines', label: 'Righe' },
              { value: 'blank', label: 'Vuoto' },
            ]}
            className="w-full sm:w-40"
          />
        </div>

        {/* Dimensione Rigatura / Quadretti */}
        {settings.paperType !== 'blank' && (
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center space-x-3">
              <Grid3X3 className="w-5 h-5 text-gray-400 shrink-0" />
              <div>
                <p className="font-medium">
                  Scala {settings.paperType === 'grid' ? 'Quadretti' : 'Righe'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Altezza e proporzione del foglio</p>
              </div>
            </div>
            <CustomSelect
              ariaLabel="Scala rigatura foglio"
              value={settings.paperScale || 'medium'}
              onChange={(val) => actions.setPaperScale(val as 'small' | 'medium' | 'large')}
              options={[
                { value: 'small', label: 'Piccoli (4mm)' },
                { value: 'medium', label: 'Intermedi (5mm)' },
                { value: 'large', label: 'Grandi (10mm)' },
              ]}
              className="w-full sm:w-44"
            />
          </div>
        )}

        {/* Contrasto Rigatura */}
        {settings.paperType !== 'blank' && (
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center space-x-3">
              <Contrast className="w-5 h-5 text-gray-400 shrink-0" />
              <div>
                <p className="font-medium">Contrasto Rigatura</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Intensità visiva di righe e quadretti</p>
              </div>
            </div>
            <CustomSelect
              ariaLabel="Contrasto rigatura"
              value={settings.paperContrast || 'standard'}
              onChange={(val) => actions.setPaperContrast(val as PaperContrast)}
              options={[
                { value: 'subtle', label: 'Sottile (Tenue)' },
                { value: 'standard', label: 'Standard (Equilibrato)' },
                { value: 'bold', label: 'Marcata (Definita)' },
              ]}
              className="w-full sm:w-52"
            />
          </div>
        )}

        {/* Tonalità Foglio / Eye Care */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center space-x-3">
            <SunMedium className="w-5 h-5 text-gray-400 shrink-0" />
            <div>
              <p className="font-medium">Tonalità Foglio / Eye Care</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Luce neutra o carta calda rilassante</p>
            </div>
          </div>
          <CustomSelect
            ariaLabel="Tonalità foglio"
            value={settings.paperTone || 'natural'}
            onChange={(val) => actions.setPaperTone(val as PaperTone)}
            options={[
              { value: 'natural', label: 'Bianco Naturale' },
              { value: 'sepia', label: 'Carta Calda (Avorio / Eye Care)' },
            ]}
            className="w-full sm:w-64"
          />
        </div>
      </div>
    </section>
  );
});
