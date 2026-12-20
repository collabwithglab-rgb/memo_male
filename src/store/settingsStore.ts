import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { useShallow } from 'zustand/react/shallow';
import { idbStorage } from '../utils/idbStorage';
import { toast } from 'sonner';
import { checkLevelUpAndCelebrate, calculateEffectiveStreak, celebrateBibliofiloReward } from '../utils/xpUtils';
import type { PaperType, PaperScale, PaperTone, PaperContrast } from '../types/paper';

export type FontFamily = 'sans' | 'serif' | 'mono' | 'legibility';
export type FontSize = 'small' | 'medium' | 'large';
export type AccentColor = 'blue' | 'purple' | 'emerald' | 'amber' | 'rose' | 'monochrome';
export type ObscureStyle = 'solid' | 'blur' | 'minimal';
export type LayoutDensity = 'relaxed' | 'compact';
export type { PaperType, PaperScale, PaperTone, PaperContrast };
export type AppMode = 'simple' | 'pro';
export type MobileDockPosition = 'top' | 'bottom';
export type DesktopLayout = 'classic' | 'sidebar';
export type NoteLanguage = 'it' | 'en' | 'fr' | 'es' | 'de';

export interface BadgeConfig {
  color: string;
  shape: string;
  icon: string;
  effect: string;
}

export interface StudyLog {
  timestamp: number;
  noteId: string;
  knows: number;
  dontKnows: number;
}

const VALID_FONT_FAMILIES = new Set<string>(['sans', 'serif', 'mono', 'legibility']);
const VALID_FONT_SIZES = new Set<string>(['small', 'medium', 'large']);
const VALID_ACCENT_COLORS = new Set<string>(['blue', 'purple', 'emerald', 'amber', 'rose', 'monochrome']);
const VALID_OBSCURE_STYLES = new Set<string>(['solid', 'blur', 'minimal']);
const VALID_LAYOUT_DENSITIES = new Set<string>(['relaxed', 'compact']);
const VALID_PAPER_TYPES = new Set<string>(['grid', 'lines', 'blank']);
const VALID_PAPER_SCALES = new Set<string>(['small', 'medium', 'large']);
const VALID_PAPER_TONES = new Set<string>(['natural', 'sepia']);
const VALID_PAPER_CONTRASTS = new Set<string>(['subtle', 'standard', 'bold']);
const VALID_APP_MODES = new Set<string>(['simple', 'pro']);
const VALID_MOBILE_DOCK_POSITIONS = new Set<string>(['top', 'bottom']);
const VALID_DESKTOP_LAYOUTS = new Set<string>(['classic', 'sidebar']);
const VALID_NOTE_LANGUAGES = new Set<string>(['it', 'en', 'fr', 'es', 'de']);
const DATE_STRING_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Formatta una data in YYYY-MM-DD nel fuso orario locale senza dipendere da locale esotiche */
export function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidLocalDateString(val: unknown): val is string {
  if (typeof val !== 'string' || !DATE_STRING_REGEX.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function parseLocalMidnight(dateStr: string): number | null {
  if (!isValidLocalDateString(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

export interface SettingsState {
  // 1. Aspetto
  fontFamily: FontFamily;
  fontSize: FontSize;
  accentColor: AccentColor;
  obscureStyle: ObscureStyle;
  layoutDensity: LayoutDensity;
  paperType: PaperType;
  paperScale: PaperScale;
  paperTone: PaperTone;
  paperContrast: PaperContrast;
  appMode: AppMode;
  mobileDockPosition: MobileDockPosition;
  desktopLayout: DesktopLayout;

  // 2. Auto-Magic Rules
  noteLanguage: NoteLanguage;
  autoObscureCapitals: boolean;
  autoObscureNumbers: boolean;
  autoObscureMinLength: number;
  blacklist: string[];
  hintMode: boolean;
  hapticFeedback: boolean;
  zenMode: boolean;
  hardcoreMode: boolean;

  // 3. Gamification
  globalXp: number;
  dailyXp: number;
  dailyXpDate: string | null;
  currentStreak: number;
  bestStreak: number;
  lastStudyDate: string | null;
  badgeConfig: BadgeConfig;
  studyLogs: StudyLog[];

  // 4. Backup & Storage Safety
  lastBackupDate: number | null;
  dismissedBackupReminderUntil: number | null;

  // 5. Bacheca Novità & Articoli
  readArticleIds: number[];
  bookmarkedArticleIds: number[];

  // Actions
  setFontFamily: (font: FontFamily) => void;
  setFontSize: (size: FontSize) => void;
  setAccentColor: (color: AccentColor) => void;
  setObscureStyle: (style: ObscureStyle) => void;
  setLayoutDensity: (density: LayoutDensity) => void;
  setPaperType: (type: PaperType) => void;
  setPaperScale: (scale: PaperScale) => void;
  setPaperTone: (tone: PaperTone) => void;
  setPaperContrast: (contrast: PaperContrast) => void;
  setAppMode: (mode: AppMode) => void;
  setMobileDockPosition: (pos: MobileDockPosition) => void;
  setDesktopLayout: (layout: DesktopLayout) => void;

  setNoteLanguage: (lang: NoteLanguage) => void;
  setAutoObscureCapitals: (val: boolean) => void;
  setAutoObscureNumbers: (val: boolean) => void;
  setAutoObscureMinLength: (val: number) => void;
  setBlacklist: (list: string[]) => void;
  setHintMode: (val: boolean) => void;
  setHapticFeedback: (val: boolean) => void;
  setZenMode: (val: boolean) => void;
  setHardcoreMode: (val: boolean) => void;
  addXp: (amount: number) => void;
  setBadgeConfig: (config: Partial<BadgeConfig>) => void;
  importSettings: (importedState: Partial<SettingsState>) => void;
  addStudyLog: (log: Omit<StudyLog, 'timestamp'>) => void;
  recordBackup: () => void;
  snoozeBackupReminder: (days: number) => void;

  markArticleAsRead: (articleId: number, articleTitle?: string) => boolean;
  toggleBookmarkArticle: (articleId: number) => boolean;

  resetSettings: () => void;
}

const defaultSettings = {
  fontFamily: 'sans' as FontFamily,
  fontSize: 'medium' as FontSize,
  accentColor: 'blue' as AccentColor,
  obscureStyle: 'solid' as ObscureStyle,
  layoutDensity: 'relaxed' as LayoutDensity,
  paperType: 'grid' as PaperType,
  paperScale: 'medium' as PaperScale,
  paperTone: 'natural' as PaperTone,
  paperContrast: 'standard' as PaperContrast,
  appMode: 'pro' as AppMode,
  mobileDockPosition: 'top' as MobileDockPosition,
  desktopLayout: 'classic' as DesktopLayout,

  noteLanguage: 'it' as NoteLanguage,
  autoObscureCapitals: true,
  autoObscureNumbers: true,
  autoObscureMinLength: 8,
  blacklist: [] as string[],
  hintMode: false,
  hapticFeedback: true,
  zenMode: false,
  hardcoreMode: false,
  globalXp: 0,
  dailyXp: 0,
  dailyXpDate: null as string | null,
  currentStreak: 0,
  bestStreak: 0,
  lastStudyDate: null as string | null,
  badgeConfig: {
    color: 'col_amber',
    shape: 'shp_pill',
    icon: 'ico_gamepad',
    effect: 'eff_none',
  },
  studyLogs: [] as StudyLog[],
  lastBackupDate: null as number | null,
  dismissedBackupReminderUntil: null as number | null,
  readArticleIds: [] as number[],
  bookmarkedArticleIds: [] as number[],
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...defaultSettings,

      setFontFamily: (fontFamily) => {
        try { localStorage.setItem('memo_male_font_family', fontFamily); } catch {}
        set({ fontFamily });
      },
      setFontSize: (fontSize) => {
        try { localStorage.setItem('memo_male_font_size', fontSize); } catch {}
        set({ fontSize });
      },
      setAccentColor: (accentColor) => {
        try { localStorage.setItem('memo_male_accent', accentColor); } catch {}
        set({ accentColor });
      },
      setObscureStyle: (obscureStyle) => set({ obscureStyle }),
      setLayoutDensity: (layoutDensity) => set({ layoutDensity }),
      setPaperType: (paperType) => set({ paperType }),
      setPaperScale: (paperScale) => set({ paperScale }),
      setPaperTone: (paperTone) => {
        try { localStorage.setItem('memo_male_paper_tone', paperTone); } catch {}
        set({ paperTone });
      },
      setPaperContrast: (paperContrast) => {
        try { localStorage.setItem('memo_male_paper_contrast', paperContrast); } catch {}
        set({ paperContrast });
      },
      setAppMode: (appMode) => set({ appMode }),
      setMobileDockPosition: (mobileDockPosition) => set({ mobileDockPosition }),
      setDesktopLayout: (desktopLayout) => set({ desktopLayout }),

      setNoteLanguage: (noteLanguage) => set({ noteLanguage }),

      setAutoObscureCapitals: (autoObscureCapitals) => set({ autoObscureCapitals }),
      setAutoObscureNumbers: (autoObscureNumbers) => set({ autoObscureNumbers }),
      setAutoObscureMinLength: (autoObscureMinLength) => set({ autoObscureMinLength }),
      setBlacklist: (blacklist) => set({ blacklist }),
      setHintMode: (hintMode) => set({ hintMode }),
      setHapticFeedback: (hapticFeedback) => set({ hapticFeedback }),
      setZenMode: (zenMode) => set({ zenMode }),
      setHardcoreMode: (hardcoreMode) => set({ hardcoreMode }),
      addXp: (amount) => set((state) => {
        const safeAmount = Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : 0;
        if (safeAmount <= 0) return state;

        const todayStr = formatLocalDate(new Date());
        let newDailyXp = state.dailyXpDate === todayStr ? state.dailyXp : 0;

        const MAX_DAILY_XP = 500;
        if (newDailyXp >= MAX_DAILY_XP) {
          return state;
        }

        const actualAmount = Math.min(safeAmount, MAX_DAILY_XP - newDailyXp);

        if (actualAmount > 0) {
          checkLevelUpAndCelebrate(state.globalXp, actualAmount);
        }

        newDailyXp += actualAmount;
        const newGlobalXp = Math.max(0, state.globalXp + actualAmount);

        if (newDailyXp === MAX_DAILY_XP && (state.dailyXpDate !== todayStr || state.dailyXp < MAX_DAILY_XP)) {
          toast.warning('🛑 Limite XP Raggiunto', { description: 'Hai raggiunto il limite di 500 XP giornalieri. Riposati!' });
        }

        let newState: Partial<SettingsState> = {
          globalXp: newGlobalXp,
          dailyXp: newDailyXp,
          dailyXpDate: todayStr,
        };

        if (newDailyXp >= 50 && state.lastStudyDate !== todayStr) {
          toast.success('🔥 Obiettivo Giornaliero Raggiunto!', { description: 'Hai allungato il tuo Streak!' });
          let newStreak = 1;
          if (state.lastStudyDate) {
            const lastMs = parseLocalMidnight(state.lastStudyDate);
            const todayMs = parseLocalMidnight(todayStr);
            if (lastMs !== null && todayMs !== null) {
              const diffDays = Math.round((todayMs - lastMs) / (1000 * 60 * 60 * 24));
              if (diffDays === 1) {
                newStreak = (state.currentStreak || 0) + 1;
              } else if (diffDays > 1 || diffDays < 0) {
                newStreak = 1;
                if ((state.currentStreak || 0) > 1 && diffDays > 1) {
                  toast.error('💔 Streak perso!', { description: `Hai perso il tuo streak di ${state.currentStreak} giorni. Ricomincia oggi!` });
                }
              }
            }
          }

          newState = {
            ...newState,
            lastStudyDate: todayStr,
            currentStreak: newStreak,
            bestStreak: Math.max(newStreak, state.bestStreak || 0),
          };
        }

        return newState;
      }),
      setBadgeConfig: (config) => set((state) => ({
        badgeConfig: { ...state.badgeConfig, ...config },
      })),
      importSettings: (importedState) => set((state) => {
        if (!importedState || typeof importedState !== 'object' || Array.isArray(importedState)) {
          return state;
        }
        const raw = importedState as Record<string, unknown>;
        const filtered: Partial<SettingsState> = {};

        // 1. Validazione enum esplicita
        if (typeof raw.fontFamily === 'string' && VALID_FONT_FAMILIES.has(raw.fontFamily)) {
          filtered.fontFamily = raw.fontFamily as FontFamily;
        }
        if (typeof raw.fontSize === 'string' && VALID_FONT_SIZES.has(raw.fontSize)) {
          filtered.fontSize = raw.fontSize as FontSize;
        }
        if (typeof raw.accentColor === 'string' && VALID_ACCENT_COLORS.has(raw.accentColor)) {
          filtered.accentColor = raw.accentColor as AccentColor;
        }
        if (typeof raw.obscureStyle === 'string' && VALID_OBSCURE_STYLES.has(raw.obscureStyle)) {
          filtered.obscureStyle = raw.obscureStyle as ObscureStyle;
        }
        if (typeof raw.layoutDensity === 'string' && VALID_LAYOUT_DENSITIES.has(raw.layoutDensity)) {
          filtered.layoutDensity = raw.layoutDensity as LayoutDensity;
        }
        if (typeof raw.paperType === 'string' && VALID_PAPER_TYPES.has(raw.paperType)) {
          filtered.paperType = raw.paperType as PaperType;
        }
        if (typeof raw.paperScale === 'string' && VALID_PAPER_SCALES.has(raw.paperScale)) {
          filtered.paperScale = raw.paperScale as PaperScale;
        }
        if (typeof raw.paperTone === 'string' && VALID_PAPER_TONES.has(raw.paperTone)) {
          filtered.paperTone = raw.paperTone as PaperTone;
        }
        if (typeof raw.paperContrast === 'string' && VALID_PAPER_CONTRASTS.has(raw.paperContrast)) {
          filtered.paperContrast = raw.paperContrast as PaperContrast;
        }
        if (typeof raw.appMode === 'string' && VALID_APP_MODES.has(raw.appMode)) {
          filtered.appMode = raw.appMode as AppMode;
        }
        if (typeof raw.mobileDockPosition === 'string' && VALID_MOBILE_DOCK_POSITIONS.has(raw.mobileDockPosition)) {
          filtered.mobileDockPosition = raw.mobileDockPosition as MobileDockPosition;
        }
        if (typeof raw.desktopLayout === 'string' && VALID_DESKTOP_LAYOUTS.has(raw.desktopLayout)) {
          filtered.desktopLayout = raw.desktopLayout as DesktopLayout;
        }
        if (typeof raw.noteLanguage === 'string' && VALID_NOTE_LANGUAGES.has(raw.noteLanguage)) {
          filtered.noteLanguage = raw.noteLanguage as NoteLanguage;
        }

        // 2. Booleani
        if (typeof raw.autoObscureCapitals === 'boolean') filtered.autoObscureCapitals = raw.autoObscureCapitals;
        if (typeof raw.autoObscureNumbers === 'boolean') filtered.autoObscureNumbers = raw.autoObscureNumbers;
        if (typeof raw.hintMode === 'boolean') filtered.hintMode = raw.hintMode;
        if (typeof raw.hapticFeedback === 'boolean') filtered.hapticFeedback = raw.hapticFeedback;
        if (typeof raw.zenMode === 'boolean') filtered.zenMode = raw.zenMode;
        if (typeof raw.hardcoreMode === 'boolean') filtered.hardcoreMode = raw.hardcoreMode;

        // 3. Numeri finiti con bounds sicuri
        if (typeof raw.autoObscureMinLength === 'number' && Number.isFinite(raw.autoObscureMinLength)) {
          filtered.autoObscureMinLength = Math.max(4, Math.min(10, Math.floor(raw.autoObscureMinLength)));
        }
        if (typeof raw.globalXp === 'number' && Number.isFinite(raw.globalXp) && raw.globalXp >= 0) {
          filtered.globalXp = Math.floor(raw.globalXp);
        }
        if (typeof raw.dailyXp === 'number' && Number.isFinite(raw.dailyXp) && raw.dailyXp >= 0) {
          filtered.dailyXp = Math.min(500, Math.floor(raw.dailyXp));
        }
        if (typeof raw.currentStreak === 'number' && Number.isFinite(raw.currentStreak) && raw.currentStreak >= 0) {
          filtered.currentStreak = Math.floor(raw.currentStreak);
        }
        if (typeof raw.bestStreak === 'number' && Number.isFinite(raw.bestStreak) && raw.bestStreak >= 0) {
          filtered.bestStreak = Math.floor(raw.bestStreak);
        }

        // 4. Campi nullable espliciti (conserva Streak, XP giornalieri e data backup!)
        if ('dailyXpDate' in raw) {
          if (raw.dailyXpDate === null) {
            filtered.dailyXpDate = null;
          } else if (isValidLocalDateString(raw.dailyXpDate)) {
            filtered.dailyXpDate = raw.dailyXpDate;
          }
        }
        if ('lastStudyDate' in raw) {
          if (raw.lastStudyDate === null) {
            filtered.lastStudyDate = null;
          } else if (isValidLocalDateString(raw.lastStudyDate)) {
            filtered.lastStudyDate = raw.lastStudyDate;
          }
        }
        if ('lastBackupDate' in raw) {
          if (raw.lastBackupDate === null) {
            filtered.lastBackupDate = null;
          } else if (typeof raw.lastBackupDate === 'number' && Number.isFinite(raw.lastBackupDate) && raw.lastBackupDate >= 0) {
            filtered.lastBackupDate = raw.lastBackupDate;
          }
        }
        if ('dismissedBackupReminderUntil' in raw) {
          if (raw.dismissedBackupReminderUntil === null) {
            filtered.dismissedBackupReminderUntil = null;
          } else if (typeof raw.dismissedBackupReminderUntil === 'number' && Number.isFinite(raw.dismissedBackupReminderUntil) && raw.dismissedBackupReminderUntil >= 0) {
            filtered.dismissedBackupReminderUntil = raw.dismissedBackupReminderUntil;
          }
        }

        // 5. badgeConfig: rifiuta null e array; valida i 4 campi stringa
        if (raw.badgeConfig && typeof raw.badgeConfig === 'object' && !Array.isArray(raw.badgeConfig)) {
          const bc = raw.badgeConfig as Record<string, unknown>;
          const mergedBadge: BadgeConfig = {
            color: typeof bc.color === 'string' && bc.color.trim() ? bc.color : state.badgeConfig.color,
            shape: typeof bc.shape === 'string' && bc.shape.trim() ? bc.shape : state.badgeConfig.shape,
            icon: typeof bc.icon === 'string' && bc.icon.trim() ? bc.icon : state.badgeConfig.icon,
            effect: typeof bc.effect === 'string' && bc.effect.trim() ? bc.effect : state.badgeConfig.effect,
          };
          filtered.badgeConfig = mergedBadge;
        }

        // 6. blacklist: deve essere string[] puro
        if (Array.isArray(raw.blacklist) && raw.blacklist.every((item) => typeof item === 'string')) {
          filtered.blacklist = raw.blacklist.map((s) => s.trim()).filter(Boolean);
        }

        // 7. Array di ID articoli letti / salvati
        if (Array.isArray(raw.readArticleIds)) {
          filtered.readArticleIds = Array.from(
            new Set(raw.readArticleIds.filter((id): id is number => typeof id === 'number' && Number.isFinite(id)))
          );
        }
        if (Array.isArray(raw.bookmarkedArticleIds)) {
          filtered.bookmarkedArticleIds = Array.from(
            new Set(raw.bookmarkedArticleIds.filter((id): id is number => typeof id === 'number' && Number.isFinite(id)))
          );
        }

        // 8. studyLogs sanitizzati
        if (Array.isArray(raw.studyLogs)) {
          const safeLogs: StudyLog[] = [];
          for (const entry of raw.studyLogs) {
            if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
              const e = entry as Record<string, unknown>;
              if (
                typeof e.timestamp === 'number' && Number.isFinite(e.timestamp) &&
                typeof e.noteId === 'string' &&
                typeof e.knows === 'number' && Number.isFinite(e.knows) && e.knows >= 0 &&
                typeof e.dontKnows === 'number' && Number.isFinite(e.dontKnows) && e.dontKnows >= 0
              ) {
                safeLogs.push({
                  timestamp: e.timestamp,
                  noteId: e.noteId,
                  knows: Math.floor(e.knows),
                  dontKnows: Math.floor(e.dontKnows),
                });
              }
            }
          }
          filtered.studyLogs = safeLogs.slice(-500);
        }

        // Sincronizzazione fast-path localStorage per prevenire FOUC
        if (filtered.accentColor) {
          try { localStorage.setItem('memo_male_accent', filtered.accentColor); } catch {}
        }
        if (filtered.fontFamily) {
          try { localStorage.setItem('memo_male_font_family', filtered.fontFamily); } catch {}
        }
        if (filtered.fontSize) {
          try { localStorage.setItem('memo_male_font_size', filtered.fontSize); } catch {}
        }
        if (filtered.paperTone) {
          try { localStorage.setItem('memo_male_paper_tone', filtered.paperTone); } catch {}
        }
        if (filtered.paperContrast) {
          try { localStorage.setItem('memo_male_paper_contrast', filtered.paperContrast); } catch {}
        }

        return { ...state, ...filtered };
      }),
      addStudyLog: (log) => set((state) => {
        const newLogs = [...(state.studyLogs || []), { ...log, timestamp: Date.now() }];
        const MAX_STUDY_LOGS = 500;
        return {
          studyLogs: newLogs.length > MAX_STUDY_LOGS ? newLogs.slice(-MAX_STUDY_LOGS) : newLogs,
        };
      }),
      recordBackup: () => set({ lastBackupDate: Date.now() }),
      snoozeBackupReminder: (days) => set({ dismissedBackupReminderUntil: Date.now() + days * 24 * 60 * 60 * 1000 }),

      markArticleAsRead: (articleId, articleTitle) => {
        let awarded = false;
        set((state) => {
          const readIds = Array.isArray(state.readArticleIds) ? state.readArticleIds : [];
          if (readIds.includes(articleId)) {
            return state;
          }
          awarded = true;
          return {
            ...state,
            readArticleIds: [...readIds, articleId],
          };
        });

        if (awarded) {
          get().addXp(10);
          celebrateBibliofiloReward(articleTitle);
        }
        return awarded;
      },

      toggleBookmarkArticle: (articleId) => {
        let isBookmarked = false;
        set((state) => {
          const bookmarks = Array.isArray(state.bookmarkedArticleIds) ? state.bookmarkedArticleIds : [];
          if (bookmarks.includes(articleId)) {
            isBookmarked = false;
            return {
              ...state,
              bookmarkedArticleIds: bookmarks.filter((id) => id !== articleId),
            };
          } else {
            isBookmarked = true;
            return {
              ...state,
              bookmarkedArticleIds: [...bookmarks, articleId],
            };
          }
        });

        if (isBookmarked) {
          toast.success('Articolo salvato nei preferiti 🔖', {
            description: 'Lo trovi filtrando per "Salvati" nella Bacheca Novità.',
          });
        } else {
          toast.info('Rimosso dai salvati');
        }
        return isBookmarked;
      },

      resetSettings: () => {
        try {
          localStorage.removeItem('memo_male_accent');
          localStorage.removeItem('memo_male_font_family');
          localStorage.removeItem('memo_male_font_size');
          localStorage.removeItem('memo_male_paper_tone');
          localStorage.removeItem('memo_male_paper_contrast');
        } catch {}
        set(defaultSettings);
      },
    }),
    {
      name: 'memo-male-settings',
      storage: createJSONStorage(() => idbStorage),
      version: 2,
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return defaultSettings as unknown as SettingsState;
        }
        const cleaned = { ...(persistedState as Record<string, unknown>) };
        delete cleaned.articleReactions;
        delete cleaned.userArticleReactions;
        return {
          ...defaultSettings,
          ...cleaned,
        } as unknown as SettingsState;
      },
      merge: (persistedState, currentState) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return currentState;
        }
        const p = persistedState as Partial<SettingsState>;
        return {
          ...currentState,
          ...p,
          badgeConfig: {
            ...currentState.badgeConfig,
            ...(p.badgeConfig && typeof p.badgeConfig === 'object' ? p.badgeConfig : {}),
          },
          blacklist: Array.isArray(p.blacklist) ? p.blacklist.filter((x): x is string => typeof x === 'string') : currentState.blacklist,
          studyLogs: Array.isArray(p.studyLogs) ? p.studyLogs : currentState.studyLogs,
          readArticleIds: Array.isArray(p.readArticleIds) ? p.readArticleIds : currentState.readArticleIds,
          bookmarkedArticleIds: Array.isArray(p.bookmarkedArticleIds) ? p.bookmarkedArticleIds : currentState.bookmarkedArticleIds,
        };
      },
    }
  )
);

// ──── SELETTORI ATOMICI E HOOK SPECIALIZZATI ────

export function useAppearanceSettings() {
  return useSettingsStore(
    useShallow((s) => ({
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      accentColor: s.accentColor,
      obscureStyle: s.obscureStyle,
      layoutDensity: s.layoutDensity,
      paperType: s.paperType,
      paperScale: s.paperScale,
      paperTone: s.paperTone,
      paperContrast: s.paperContrast,
      appMode: s.appMode,
      mobileDockPosition: s.mobileDockPosition,
      desktopLayout: s.desktopLayout,
    }))
  );
}

export function useAutoMagicSettings() {
  return useSettingsStore(
    useShallow((s) => ({
      noteLanguage: s.noteLanguage,
      autoObscureCapitals: s.autoObscureCapitals,
      autoObscureNumbers: s.autoObscureNumbers,
      autoObscureMinLength: s.autoObscureMinLength,
      blacklist: s.blacklist,
      hintMode: s.hintMode,
      hapticFeedback: s.hapticFeedback,
      zenMode: s.zenMode,
      hardcoreMode: s.hardcoreMode,
      appMode: s.appMode,
      layoutDensity: s.layoutDensity,
      paperType: s.paperType,
      paperScale: s.paperScale,
      paperTone: s.paperTone,
      paperContrast: s.paperContrast,
    }))
  );
}

export function useGamificationSettings() {
  return useSettingsStore(
    useShallow((s) => ({
      globalXp: s.globalXp,
      dailyXp: s.dailyXp,
      dailyXpDate: s.dailyXpDate,
      currentStreak: s.currentStreak,
      bestStreak: s.bestStreak,
      lastStudyDate: s.lastStudyDate,
      badgeConfig: s.badgeConfig,
      effectiveStreak: calculateEffectiveStreak(s.currentStreak, s.lastStudyDate),
    }))
  );
}

export function useArticleInteractions() {
  return useSettingsStore(
    useShallow((s) => ({
      readArticleIds: s.readArticleIds || [],
      bookmarkedArticleIds: s.bookmarkedArticleIds || [],
      markArticleAsRead: s.markArticleAsRead,
      toggleBookmarkArticle: s.toggleBookmarkArticle,
    }))
  );
}

export function useEffectiveStreak(): number {
  return useSettingsStore((s) => calculateEffectiveStreak(s.currentStreak, s.lastStudyDate));
}

export function useSettingsActions() {
  return useSettingsStore(
    useShallow((s) => ({
      setFontFamily: s.setFontFamily,
      setFontSize: s.setFontSize,
      setAccentColor: s.setAccentColor,
      setObscureStyle: s.setObscureStyle,
      setLayoutDensity: s.setLayoutDensity,
      setPaperType: s.setPaperType,
      setPaperScale: s.setPaperScale,
      setPaperTone: s.setPaperTone,
      setPaperContrast: s.setPaperContrast,
      setAppMode: s.setAppMode,
      setMobileDockPosition: s.setMobileDockPosition,
      setDesktopLayout: s.setDesktopLayout,
      setNoteLanguage: s.setNoteLanguage,
      setAutoObscureCapitals: s.setAutoObscureCapitals,
      setAutoObscureNumbers: s.setAutoObscureNumbers,
      setAutoObscureMinLength: s.setAutoObscureMinLength,
      setBlacklist: s.setBlacklist,
      setHintMode: s.setHintMode,
      setHapticFeedback: s.setHapticFeedback,
      setZenMode: s.setZenMode,
      setHardcoreMode: s.setHardcoreMode,
      addXp: s.addXp,
      setBadgeConfig: s.setBadgeConfig,
      importSettings: s.importSettings,
      addStudyLog: s.addStudyLog,
      recordBackup: s.recordBackup,
      snoozeBackupReminder: s.snoozeBackupReminder,
      markArticleAsRead: s.markArticleAsRead,
      toggleBookmarkArticle: s.toggleBookmarkArticle,
      resetSettings: s.resetSettings,
    }))
  );
}

// Selettori atomici individuali per massima granularità
export const selectGlobalXp = (s: SettingsState) => s.globalXp;
export const selectBadgeConfig = (s: SettingsState) => s.badgeConfig;
export const selectStudyLogs = (s: SettingsState) => s.studyLogs;
export const selectLastBackupDate = (s: SettingsState) => s.lastBackupDate;
