import { useEffect, useCallback } from 'react';
import { create } from 'zustand';
import { get, set } from 'idb-keyval';
import { toast } from 'sonner';
import { useSettingsStore } from '@/store/settingsStore';
import { requestPersistentStorage, getStorageEstimate } from '@/utils/storageProtection';
import { parseImportedFileContent, sanitizeImportedNote, MAX_IMPORT_FILE_SIZE } from '@/utils/fileImportUtils';
import { calculateNextSrs, type SRSData } from '@/utils/srsUtils';

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags?: string[];
  updatedAt: number;
  isPinned?: boolean;
  studyStats?: {
    knows: number;
    dontKnows: number;
    weakWords?: string[];
  };
  srs?: SRSData;
  deletedAt?: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon: string;
}

const NOTES_KEY = 'memo_male_notes';
const CATEGORIES_KEY = 'memo_male_categories';
const EMERGENCY_BACKUP_KEY = 'memo_male_emergency_backup';

const MIGRATION_COLORS = ['blue', 'rose', 'emerald', 'amber', 'purple', 'neutral'];
const DEBOUNCE_MS = 500;

/** Crea la nota tutorial con timestamp fresco e LaTeX/cloze/evidenziatore/link perfettamente funzionanti */
export function createTutorialNote(): Note {
  return {
    id: 'tutorial-1',
    title: 'Benvenuto in Memo Male! 🚀',
    content: `Benvenuto in **Memo Male**! 🚀
Questo è un appunto interattivo per mostrarti come sfruttare al 100% l'applicazione, sia che tu stia iniziando, sia che tu sia un utente esperto.

### 1. La Magia dello Studio Attivo (Active Recall) 🧠
Il cuore dell'app è costringere la mente a sforzarsi di ricordare.
Per nascondere una parola, ti basta **selezionarla** (con il dito o il mouse) e premere l'icona "Nascondi" che appare, oppure puoi semplicemente scriverla tra parentesi quadre: come questa [parola segreta].

👉 **Prova subito**: in alto a destra, clicca su **Ripasso**. Le parole nascoste come [questa qui] diventeranno dei blocchi misteriosi. Cliccaci sopra per rivelarle!

### 2. Formattazione Visiva 🎨
Scrivere appunti ben formattati aiuta la memoria visiva. Ecco cosa puoi fare:
- Usare il **grassetto** per dare forte enfasi.
- Usare il *corsivo* per parole straniere o definizioni.
- Usare il testo ~~sbarrato~~ per concetti obsoleti.
- Usare l'==evidenziatore== per i concetti assolutamente cruciali (seleziona e clicca l'icona del pennarello).

### 3. Strutturare il Pensiero 🏗️
Usa i titoli per dividere gli argomenti (basta inserire uno o più \`#\` all'inizio della riga):
# Titolo Principale
## Sottotitolo
### Sezione

Puoi creare liste precise per i tuoi riassunti:
1. Primo concetto fondamentale
2. Secondo concetto derivato

Oppure citare passaggi importanti dei libri:
> "La memoria è il diario che ciascuno di noi porta sempre con sé." — Oscar Wilde

### 4. Per Studenti STEM e Programmatori 🔬
Studi informatica? Incolla il tuo codice mantenendo la sintassi perfetta:
\`\`\`javascript
function prendi30() {
  return "Studia con Memo Male!";
}
\`\`\`

Hai esami di matematica o fisica? Le formule sono supportate in modo nativo tramite LaTeX:
Formula in linea per testo normale: $E = mc^2$
Equazione completa separata:
$$ x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a} $$

### 5. Tabelle per Schematizzare 📊
| Materia | Difficoltà | Esito |
|---------|------------|-------|
| Storia  | Bassa      | [30]  |
| Analisi | Estrema    | [28]  |

*(Nota che puoi nascondere anche numeri e date all'interno delle tabelle!)*

### Cosa fare adesso?
Puoi modificare questo appunto, farci pratica, o cancellarlo (premi il cestino in alto).
Ricorda che nelle [Impostazioni](#settings) puoi cambiare l'aspetto dell'app, il foglio digitale e la densità dell'interfaccia.
Buono studio! 🔥`,
    category: 'tutorial',
    updatedAt: Date.now(),
  };
}

const TUTORIAL_CATEGORY: Category = {
  id: 'tutorial',
  name: 'Tutorial',
  color: 'purple',
  icon: 'Lightbulb',
};

const DEFAULT_CATEGORIES: Category[] = [
  TUTORIAL_CATEGORY,
  { id: 'studio', name: 'Diritto', color: 'purple', icon: 'BookOpen' },
  { id: 'lingue', name: 'Lingue', color: 'blue', icon: 'Globe' },
  { id: 'scienza', name: 'Scienze', color: 'amber', icon: 'GraduationCap' },
  { id: 'storia', name: 'Storia', color: 'emerald', icon: 'PenTool' },
];

// ──── ZUSTAND STORE (condiviso tra tutti i componenti) ────

interface NotesState {
  notes: Note[];
  categories: Category[];
  isLoaded: boolean;
  loadError: boolean;
  storageWarning: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';

  _setNotes: (notes: Note[]) => void;
  _setCategories: (categories: Category[]) => void;
  _setIsLoaded: (loaded: boolean) => void;
  _setLoadError: (error: boolean) => void;
  _setStorageWarning: (warning: boolean) => void;
  _setSaveStatus: (status: 'idle' | 'saving' | 'saved' | 'error') => void;
}

export const useNotesStore = create<NotesState>((set) => ({
  notes: [],
  categories: [],
  isLoaded: false,
  loadError: false,
  storageWarning: false,
  saveStatus: 'idle',

  _setNotes: (notes) => set({ notes }),
  _setCategories: (categories) => set({ categories }),
  _setIsLoaded: (isLoaded) => set({ isLoaded }),
  _setLoadError: (loadError) => set({ loadError }),
  _setStorageWarning: (storageWarning) => set({ storageWarning }),
  _setSaveStatus: (saveStatus) => set({ saveStatus }),
}));

// Selettori atomici per evitare re-render su transizioni di saveStatus
export const useNotesList = () => useNotesStore((s) => s.notes);
export const useNotesCategories = () => useNotesStore((s) => s.categories);
export const useSaveStatus = () => useNotesStore((s) => s.saveStatus);
export const useNotesLoaded = () => useNotesStore((s) => s.isLoaded);
export const useStorageWarning = () => useNotesStore((s) => s.storageWarning);

// ──── REFS CONDIVISI A LIVELLO DI MODULO ────
let _debounceTimer: ReturnType<typeof setTimeout> | null = null;
let _savedTimer: ReturnType<typeof setTimeout> | null = null;
let _isInitializing = false;
let _listenersAttached = false;

/**
 * Forza il salvataggio immediato su IndexedDB di eventuali modifiche pendenti.
 */
export function flushPendingNotesSave() {
  if (_debounceTimer) {
    clearTimeout(_debounceTimer);
    _debounceTimer = null;
  }
  const state = useNotesStore.getState();
  if (!state.isLoaded || state.loadError) return;
  const freshNotes = state.notes;
  set(NOTES_KEY, JSON.stringify(freshNotes))
    .then(() => {
      try {
        localStorage.removeItem(EMERGENCY_BACKUP_KEY);
      } catch {}
    })
    .catch((err) => {
      console.error('Errore durante flush salvataggio note:', err);
      try {
        localStorage.setItem(EMERGENCY_BACKUP_KEY, JSON.stringify(freshNotes));
      } catch {}
    });
}

function getDefaultUserCategoryId(categories: Category[]): { categoryId: string; createdCategory?: Category } {
  const firstUserCat = categories.find((c) => c.id !== 'tutorial');
  if (firstUserCat) {
    return { categoryId: firstUserCat.id };
  }
  const generale: Category = { id: 'cat_generale', name: 'Generale', color: 'neutral', icon: 'Folder' };
  return { categoryId: generale.id, createdCategory: generale };
}

// ──── HOOK PUBBLICO ────

export function useNotes() {
  const notes = useNotesStore((s) => s.notes);
  const categories = useNotesStore((s) => s.categories);
  const isLoaded = useNotesStore((s) => s.isLoaded);
  const loadError = useNotesStore((s) => s.loadError);
  const storageWarning = useNotesStore((s) => s.storageWarning);
  const saveStatus = useNotesStore((s) => s.saveStatus);
  const _setNotes = useNotesStore((s) => s._setNotes);
  const _setCategories = useNotesStore((s) => s._setCategories);
  const _setIsLoaded = useNotesStore((s) => s._setIsLoaded);
  const _setLoadError = useNotesStore((s) => s._setLoadError);
  const _setStorageWarning = useNotesStore((s) => s._setStorageWarning);
  const _setSaveStatus = useNotesStore((s) => s._setSaveStatus);

  // ──── CARICAMENTO INIZIALE (IndexedDB + Recovery Emergency Backup + Migration) ────
  useEffect(() => {
    if (useNotesStore.getState().isLoaded || _isInitializing) return;
    _isInitializing = true;

    const loadData = async () => {
      try {
        // 1. Carica categorie
        let storedCats = await get(CATEGORIES_KEY);
        if (!storedCats && typeof window !== 'undefined') {
          try {
            storedCats = localStorage.getItem(CATEGORIES_KEY);
            if (storedCats) {
              await set(CATEGORIES_KEY, storedCats);
              localStorage.removeItem(CATEGORIES_KEY);
            }
          } catch {}
        }

        let parsedCats: unknown = null;
        if (typeof storedCats === 'string') {
          try {
            parsedCats = JSON.parse(storedCats);
          } catch (parseErr) {
            console.error('JSON parse error on storedCats:', parseErr);
          }
        } else if (Array.isArray(storedCats)) {
          parsedCats = storedCats;
        }

        let resolvedCategories: Category[] = DEFAULT_CATEGORIES;
        if (Array.isArray(parsedCats) && parsedCats.length > 0) {
          const currentCats = (parsedCats as Category[]).filter(
            (c) => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string'
          );
          const catIds = new Set(currentCats.map((c) => c.id));
          const catsToAdd = DEFAULT_CATEGORIES.filter((c) => !catIds.has(c.id));
          resolvedCategories = catsToAdd.length > 0 ? [...currentCats, ...catsToAdd] : currentCats;
          if (catsToAdd.length > 0) {
            await set(CATEGORIES_KEY, JSON.stringify(resolvedCategories));
          }
        } else if (!storedCats) {
          resolvedCategories = DEFAULT_CATEGORIES;
          await set(CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
        }
        _setCategories(resolvedCategories);

        // 2. Carica note da IndexedDB (con eventuale migrazione da localStorage)
        let storedNotes = await get(NOTES_KEY);
        if (!storedNotes && typeof window !== 'undefined') {
          try {
            storedNotes = localStorage.getItem(NOTES_KEY);
            if (storedNotes) {
              await set(NOTES_KEY, storedNotes);
              localStorage.removeItem(NOTES_KEY);
            }
          } catch {}
        }

        // 3. Controlla e recupera eventuale emergency backup da localStorage
        let emergencyNotes: Note[] | null = null;
        if (typeof window !== 'undefined') {
          try {
            const rawEmergency = localStorage.getItem(EMERGENCY_BACKUP_KEY);
            if (rawEmergency) {
              const parsedEmergency = JSON.parse(rawEmergency);
              if (Array.isArray(parsedEmergency)) {
                const { categoryId: fallbackCatId } = getDefaultUserCategoryId(resolvedCategories);
                emergencyNotes = parsedEmergency
                  .map((n) => sanitizeImportedNote(n, fallbackCatId))
                  .filter((n): n is Note => n !== null);
              }
            }
          } catch (emErr) {
            console.error('Errore lettura emergency backup:', emErr);
          }
        }

        let parsedNotes: unknown = null;
        if (typeof storedNotes === 'string') {
          try {
            parsedNotes = JSON.parse(storedNotes);
          } catch (parseErr) {
            console.error('JSON parse error on storedNotes:', parseErr);
          }
        } else if (Array.isArray(storedNotes)) {
          parsedNotes = storedNotes;
        }

        if (Array.isArray(parsedNotes) || emergencyNotes) {
          const { categoryId: fallbackCatId } = getDefaultUserCategoryId(resolvedCategories);
          const idbNotes = Array.isArray(parsedNotes)
            ? parsedNotes
                .map((n) => sanitizeImportedNote(n, fallbackCatId))
                .filter((n): n is Note => n !== null)
            : [];

          // Unisce eventuali note recuperate dall'emergency backup tenendo la versione più recente per ID
          let combinedNotes = idbNotes;
          let recoveredFromEmergency = false;
          if (emergencyNotes && emergencyNotes.length > 0) {
            const mergedMap = new Map(idbNotes.map((n) => [n.id, n]));
            for (const emNote of emergencyNotes) {
              const existing = mergedMap.get(emNote.id);
              if (!existing || emNote.updatedAt >= existing.updatedAt) {
                mergedMap.set(emNote.id, emNote);
                recoveredFromEmergency = true;
              }
            }
            combinedNotes = Array.from(mergedMap.values());
          }

          const now = Date.now();
          const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
          const activeNotes = combinedNotes.filter((n) => !n.deletedAt || (now - n.deletedAt) < THIRTY_DAYS);

          _setNotes(activeNotes);
          if (recoveredFromEmergency || activeNotes.length !== idbNotes.length) {
            await set(NOTES_KEY, JSON.stringify(activeNotes));
          }
          if (emergencyNotes && typeof window !== 'undefined') {
            try {
              localStorage.removeItem(EMERGENCY_BACKUP_KEY);
            } catch {}
          }
        } else if (!storedNotes) {
          // Onboarding primo avvio pulito: SOLO nota Tutorial + DEFAULT_CATEGORIES
          const tutorialNote = createTutorialNote();
          const initialNotes = [tutorialNote];
          _setNotes(initialNotes);
          await set(NOTES_KEY, JSON.stringify(initialNotes));
        }

        _setLoadError(false);
      } catch (error) {
        console.error('Errore critico nel caricamento dei dati da IndexedDB:', error);
        _isInitializing = false;
        _setLoadError(true);
      } finally {
        _setIsLoaded(true);
        requestPersistentStorage().catch(() => {});
        getStorageEstimate()
          .then((est) => {
            if (est.supported && est.percentUsed >= 85) {
              _setStorageWarning(true);
            }
          })
          .catch(() => {});
      }
    };

    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ──── FLUSH PRIMA DI CHIUDERE IL BROWSER O CAMBIARE APP (Page Lifecycle) ────
  useEffect(() => {
    if (_listenersAttached || typeof window === 'undefined') return;
    _listenersAttached = true;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingNotesSave();
      }
    };

    window.addEventListener('beforeunload', flushPendingNotesSave);
    window.addEventListener('pagehide', flushPendingNotesSave);
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // ──── SALVATAGGIO NOTE (CON DEBOUNCE - IndexedDB) ────
  const saveNotes = useCallback(() => {
    if (_debounceTimer) clearTimeout(_debounceTimer);
    _debounceTimer = setTimeout(async () => {
      try {
        const freshNotes = useNotesStore.getState().notes;
        await set(NOTES_KEY, JSON.stringify(freshNotes));
        try {
          localStorage.removeItem(EMERGENCY_BACKUP_KEY);
        } catch {}
        _setSaveStatus('saved');
        if (_savedTimer) clearTimeout(_savedTimer);
        _savedTimer = setTimeout(() => _setSaveStatus('idle'), 2000);
      } catch (e) {
        console.error('Errore nel salvataggio delle note in IDB:', e);
        _setSaveStatus('error');
        _setStorageWarning(true);
        try {
          const freshNotes = useNotesStore.getState().notes;
          localStorage.setItem(EMERGENCY_BACKUP_KEY, JSON.stringify(freshNotes));
        } catch (localErr) {
          console.error('Impossibile salvare il backup di emergenza in localStorage:', localErr);
        }
      }
      _debounceTimer = null;
    }, DEBOUNCE_MS);
  }, [_setStorageWarning, _setSaveStatus]);

  // ──── SALVATAGGIO CATEGORIE (IMMEDIATO - IndexedDB) ────
  const saveCategories = useCallback(async (catsToSave: Category[]) => {
    try {
      await set(CATEGORIES_KEY, JSON.stringify(catsToSave));
    } catch (e) {
      console.error('Errore nel salvataggio delle categorie in IDB:', e);
    }
  }, []);

  // ──── OPERAZIONI CRUD ────

  const addOrUpdateNote = useCallback((note: Note) => {
    if (useNotesStore.getState().loadError) {
      console.error('Salvataggio bloccato: errore di caricamento IndexedDB per prevenire sovrascrittura.');
      return;
    }
    _setSaveStatus('saving');
    const currentNotes = useNotesStore.getState().notes;
    const idx = currentNotes.findIndex((n) => n.id === note.id);
    let newNotes: Note[];
    if (idx >= 0) {
      newNotes = [...currentNotes];
      newNotes[idx] = {
        ...currentNotes[idx],
        ...note,
      };
    } else {
      newNotes = [...currentNotes, note];
    }
    _setNotes(newNotes);
    saveNotes();

    const currentCats = useNotesStore.getState().categories;
    if (note.category && !currentCats.some((c) => c.id === note.category)) {
      const newCat: Category = {
        id: note.category,
        name: note.category.charAt(0).toUpperCase() + note.category.slice(1),
        color: MIGRATION_COLORS[currentCats.length % MIGRATION_COLORS.length],
        icon: 'Folder',
      };
      const updatedCats = [...currentCats, newCat];
      _setCategories(updatedCats);
      saveCategories(updatedCats);
    }
  }, [saveNotes, saveCategories, _setNotes, _setCategories, _setSaveStatus]);

  const deleteNote = useCallback((id: string) => {
    if (useNotesStore.getState().loadError) return;
    _setSaveStatus('saving');
    const currentNotes = useNotesStore.getState().notes;
    const note = currentNotes.find((n) => n.id === id);
    if (!note) return;

    let newNotes: Note[];
    if (note.deletedAt) {
      newNotes = currentNotes.filter((n) => n.id !== id);
    } else {
      newNotes = currentNotes.map((n) => (n.id === id ? { ...n, deletedAt: Date.now() } : n));
    }
    _setNotes(newNotes);
    saveNotes();
  }, [saveNotes, _setNotes, _setSaveStatus]);

  const restoreNote = useCallback((id: string) => {
    if (useNotesStore.getState().loadError) return;
    _setSaveStatus('saving');
    const currentNotes = useNotesStore.getState().notes;
    const newNotes = currentNotes.map((n) => {
      if (n.id === id) {
        const rest = { ...n };
        delete rest.deletedAt;
        return rest;
      }
      return n;
    });
    _setNotes(newNotes);
    saveNotes();
  }, [saveNotes, _setNotes, _setSaveStatus]);

  const emptyTrash = useCallback(() => {
    if (useNotesStore.getState().loadError) return;
    _setSaveStatus('saving');
    const currentNotes = useNotesStore.getState().notes;
    const newNotes = currentNotes.filter((n) => !n.deletedAt);
    _setNotes(newNotes);
    saveNotes();
  }, [saveNotes, _setNotes, _setSaveStatus]);

  const addCategory = useCallback((name: string, color?: string, icon?: string): string | null => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const currentCats = useNotesStore.getState().categories;
    if (currentCats.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning('Una categoria con questo nome esiste già');
      return null;
    }
    const newCat: Category = {
      id: 'cat_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7),
      name: trimmed.slice(0, 50),
      color: color || MIGRATION_COLORS[currentCats.length % MIGRATION_COLORS.length],
      icon: icon || 'Folder',
    };
    const updated = [...currentCats, newCat];
    _setCategories(updated);
    saveCategories(updated);
    return newCat.id;
  }, [saveCategories, _setCategories]);

  const renameCategory = useCallback((id: string, newName: string, newColor?: string, newIcon?: string): boolean => {
    const trimmed = newName.trim();
    if (!trimmed) return false;

    const currentCats = useNotesStore.getState().categories;
    if (currentCats.some((c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning('Esiste già una categoria con questo nome');
      return false;
    }
    const updated = currentCats.map((c) =>
      c.id === id
        ? { ...c, name: trimmed.slice(0, 50), color: newColor || c.color, icon: newIcon || c.icon }
        : c
    );
    _setCategories(updated);
    saveCategories(updated);
    return true;
  }, [saveCategories, _setCategories]);

  const deleteCategory = useCallback((id: string) => {
    if (id === 'tutorial') return;

    const currentCats = useNotesStore.getState().categories;
    let updated = currentCats.filter((c) => c.id !== id);

    const nonTutorialCats = updated.filter((c) => c.id !== 'tutorial');
    if (nonTutorialCats.length === 0) {
      updated = [...updated, { id: 'cat_generale', name: 'Generale', color: 'neutral', icon: 'Folder' }];
    }
    _setCategories(updated);
    saveCategories(updated);

    const fallbackCat = updated.find((c) => c.id !== 'tutorial') || updated[0];
    const validCatIds = new Set(updated.map((c) => c.id));
    const currentNotes = useNotesStore.getState().notes;
    const updatedNotes = currentNotes.map((n) =>
      n.category && !validCatIds.has(n.category) ? { ...n, category: fallbackCat.id } : n
    );
    _setNotes(updatedNotes);
    saveNotes();
  }, [saveCategories, saveNotes, _setCategories, _setNotes]);

  // ──── EXPORT / IMPORT ────

  const exportNotes = useCallback(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const freshState = useNotesStore.getState();
    const settingsState = useSettingsStore.getState();
    const settingsData: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(settingsState)) {
      if (typeof val !== 'function') {
        settingsData[key] = val;
      }
    }
    const data = {
      app: 'memo_male',
      version: 1,
      exportedAt: Date.now(),
      notes: freshState.notes,
      categories: freshState.categories,
      settings: settingsData,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `memo_male_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    useSettingsStore.getState().recordBackup();
  }, []);

  const importNotes = useCallback((jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      const isStandardBackup = Boolean(
        data && typeof data === 'object' && !Array.isArray(data) &&
        ((data as Record<string, unknown>).app === 'memo_male' || Array.isArray((data as Record<string, unknown>).notes))
      );

      const rawNotes = Array.isArray(data)
        ? data
        : isStandardBackup && Array.isArray((data as Record<string, unknown>).notes)
        ? (data as { notes: unknown[] }).notes
        : null;

      if (!rawNotes) return false;

      // 1. Prima importa eventuali categorie così le note importate trovano la loro categoria
      let workingCats = useNotesStore.getState().categories;
      if (isStandardBackup && Array.isArray((data as Record<string, unknown>).categories)) {
        const rawCats = (data as { categories: unknown[] }).categories;
        const newCats: Category[] = [];
        for (const c of rawCats) {
          if (typeof c === 'string' && c.trim()) {
            const safeId = c.trim();
            if (!workingCats.some((p) => p.id === safeId) && !newCats.some((p) => p.id === safeId)) {
              newCats.push({ id: safeId, name: safeId, color: 'neutral', icon: 'Folder' });
            }
          } else if (c && typeof c === 'object' && 'id' in c && 'name' in c) {
            const catObj = c as Partial<Category>;
            const safeId = String(catObj.id || '').trim();
            const safeName = String(catObj.name || '').trim();
            if (!safeId || !safeName) continue;
            const rawColor = typeof catObj.color === 'string' ? catObj.color.toLowerCase() : 'neutral';
            const safeColor = rawColor === 'zinc' ? 'neutral' : rawColor;
            const safeIcon = typeof catObj.icon === 'string' && catObj.icon ? catObj.icon : 'Folder';
            if (!workingCats.some((p) => p.id === safeId) && !newCats.some((p) => p.id === safeId)) {
              newCats.push({ id: safeId, name: safeName.slice(0, 50), color: safeColor, icon: safeIcon });
            }
          }
        }
        if (newCats.length > 0) {
          workingCats = [...workingCats, ...newCats];
          _setCategories(workingCats);
          saveCategories(workingCats);
        }
      }

      // 2. Determina categoria di fallback utente (evita orfane 'generale')
      const { categoryId: fallbackCatId, createdCategory } = getDefaultUserCategoryId(workingCats);
      if (createdCategory) {
        workingCats = [...workingCats, createdCategory];
        _setCategories(workingCats);
        saveCategories(workingCats);
      }
      const validCatIds = new Set(workingCats.map((c) => c.id));

      // 3. Sanitizza le note (consente backup Memo Male valido con notes: [])
      const validNotes = rawNotes
        .map((n) => sanitizeImportedNote(n, fallbackCatId))
        .filter((n): n is Note => n !== null)
        .map((n) => ({
          ...n,
          category: n.category && validCatIds.has(n.category) ? n.category : fallbackCatId,
        }));

      if (rawNotes.length > 0 && validNotes.length === 0) {
        return false;
      }

      if (!isStandardBackup && validNotes.length === 0) {
        return false;
      }

      if (validNotes.length > 0) {
        const currentNotes = useNotesStore.getState().notes;
        const noteMap = new Map(currentNotes.map((n) => [n.id, n]));
        for (const note of validNotes) {
          const existing = noteMap.get(note.id);
          if (!existing || note.updatedAt > existing.updatedAt) {
            noteMap.set(note.id, note);
          }
        }
        const merged = Array.from(noteMap.values());
        _setNotes(merged);
        saveNotes();
      }

      // 4. Importa impostazioni se presenti
      if (isStandardBackup && data.settings && typeof data.settings === 'object' && !Array.isArray(data.settings)) {
        useSettingsStore.getState().importSettings(data.settings);
      }

      return true;
    } catch {
      return false;
    }
  }, [saveNotes, saveCategories, _setNotes, _setCategories]);

  const importAnyFile = useCallback(async (file: File): Promise<{ success: boolean; message: string; type?: 'json' | 'note' }> => {
    try {
      if (file.size > MAX_IMPORT_FILE_SIZE) {
        return { success: false, message: 'Il file supera la dimensione massima consentita di 25MB.' };
      }

      const text = await file.text();
      const parsed = parseImportedFileContent(text, file.name);

      if (parsed.type === 'backup_json' && parsed.jsonData) {
        const success = importNotes(parsed.jsonData);
        if (success) {
          return { success: true, message: 'Backup JSON importato con successo!', type: 'json' };
        }
        return { success: false, message: 'File backup JSON non valido o corrotto.', type: 'json' };
      }

      if (parsed.type === 'text_note' && parsed.noteData) {
        const currentCats = useNotesStore.getState().categories;
        const { categoryId: targetCatId, createdCategory } = getDefaultUserCategoryId(currentCats);
        if (createdCategory) {
          const updatedCats = [...currentCats, createdCategory];
          _setCategories(updatedCats);
          saveCategories(updatedCats);
        }
        const newNote: Note = {
          id: 'note_' + Date.now().toString() + '_' + Math.random().toString(36).substring(2, 6),
          title: parsed.noteData.title,
          content: parsed.noteData.content,
          category: targetCatId,
          tags: ['importato'],
          updatedAt: Date.now(),
        };
        addOrUpdateNote(newNote);
        return { success: true, message: `Appunto "${newNote.title}" importato con successo!`, type: 'note' };
      }

      return { success: false, message: parsed.errorMessage || 'Formato file non supportato o vuoto.' };
    } catch (err) {
      console.error('Errore durante importazione file:', err);
      return { success: false, message: 'Errore durante la lettura del file.' };
    }
  }, [importNotes, addOrUpdateNote, _setCategories, saveCategories]);

  const getNote = useCallback((id: string) => notes.find((n) => n.id === id), [notes]);

  const deleteAllData = useCallback(async () => {
    if (_debounceTimer) {
      clearTimeout(_debounceTimer);
      _debounceTimer = null;
    }
    if (_savedTimer) {
      clearTimeout(_savedTimer);
      _savedTimer = null;
    }
    try {
      // 1. Reset completo impostazioni Zustand (XP, streak, preferenze, log)
      useSettingsStore.getState().resetSettings();

      // 2. Pulisci tutte le chiavi memo_* in localStorage
      if (typeof window !== 'undefined') {
        try {
          const keysToRemove: string[] = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && (k.startsWith('memo_') || k.startsWith('memo-'))) {
              keysToRemove.push(k);
            }
          }
          keysToRemove.forEach((k) => localStorage.removeItem(k));
        } catch {}
      }

      // 3. Ripristina solo nota Tutorial + DEFAULT_CATEGORIES in IndexedDB
      const tutorialNote = createTutorialNote();
      const freshNotes = [tutorialNote];
      const freshCats = [...DEFAULT_CATEGORIES];

      await set(NOTES_KEY, JSON.stringify(freshNotes));
      await set(CATEGORIES_KEY, JSON.stringify(freshCats));

      _setNotes(freshNotes);
      _setCategories(freshCats);
      _setStorageWarning(false);
      _setSaveStatus('idle');
    } catch (e) {
      console.error('Errore durante la cancellazione dei dati:', e);
    }
  }, [_setNotes, _setCategories, _setStorageWarning, _setSaveStatus]);

  return {
    notes,
    categories,
    addOrUpdateNote,
    deleteNote,
    restoreNote,
    emptyTrash,
    addCategory,
    renameCategory,
    deleteCategory,
    exportNotes,
    importNotes,
    importAnyFile,
    getNote,
    updateNoteStats: useCallback((id: string, type: 'know' | 'dontKnow', wordText?: string) => {
      const currentNotes = useNotesStore.getState().notes;
      const idx = currentNotes.findIndex((n) => n.id === id);
      if (idx >= 0) {
        const note = currentNotes[idx];
        const newStats = note.studyStats
          ? {
              knows: Number.isFinite(note.studyStats.knows) ? note.studyStats.knows : 0,
              dontKnows: Number.isFinite(note.studyStats.dontKnows) ? note.studyStats.dontKnows : 0,
              weakWords: Array.isArray(note.studyStats.weakWords) ? [...note.studyStats.weakWords] : [],
            }
          : { knows: 0, dontKnows: 0, weakWords: [] };

        if (type === 'know') {
          newStats.knows++;
          if (wordText) {
            const clean = wordText.trim().toLowerCase();
            const hadWord = newStats.weakWords.some((w) => w.toLowerCase() === clean);
            if (hadWord) {
              newStats.weakWords = newStats.weakWords.filter((w) => w.toLowerCase() !== clean);
              newStats.dontKnows = Math.max(0, newStats.dontKnows - 1);
            }
          }
        } else {
          newStats.dontKnows++;
          if (wordText) {
            const clean = wordText.trim().toLowerCase();
            if (clean && !newStats.weakWords.some((w) => w.toLowerCase() === clean)) {
              newStats.weakWords.push(clean);
            }
          }
        }

        const newNotes = [...currentNotes];
        newNotes[idx] = { ...note, studyStats: newStats };
        useNotesStore.getState()._setNotes(newNotes);

        saveNotes();
      }
    }, [saveNotes]),
    rateNoteSRS: useCallback((id: string, quality: number) => {
      const currentNotes = useNotesStore.getState().notes;
      const idx = currentNotes.findIndex((n) => n.id === id);
      if (idx >= 0) {
        const note = currentNotes[idx];
        const updatedSrs = calculateNextSrs(note.srs, quality, Date.now());

        const newNotes = [...currentNotes];
        newNotes[idx] = { ...note, srs: updatedSrs };
        useNotesStore.getState()._setNotes(newNotes);

        saveNotes();
      }
    }, [saveNotes]),
    isLoaded,
    loadError,
    storageWarning,
    saveStatus,
    deleteAllData,
  };
}
