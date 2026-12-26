export const LAST_SEEN_VERSION_STORAGE_KEY = 'memo-male-last-seen-version';

const PRE_EXISTING_USER_KEYS = [
  'memo_male_notes',
  'memo_male_emergency_backup',
  'memo_desktop_zoom',
] as const;

export interface WhatsNewDecision {
  shouldShow: boolean;
  previousVersion: string | null;
  shouldPersistCurrent: boolean;
}

/**
 * Normalizza una stringa di versione rimuovendo spazi e prefisso "v"/"V".
 */
export function normalizeSemver(version: string): string {
  return version.trim().replace(/^v/i, '');
}

function parseSemverParts(version: string): [number, number, number] | null {
  const clean = normalizeSemver(version).split(/[-+]/)[0];
  if (!clean) return null;
  const segments = clean.split('.');
  if (segments.length === 0 || segments.length > 3) return null;

  const nums = [0, 0, 0];
  for (let i = 0; i < segments.length; i++) {
    if (!/^\d+$/.test(segments[i])) return null;
    nums[i] = Number.parseInt(segments[i], 10);
  }
  return [nums[0], nums[1], nums[2]];
}

/**
 * Confronta due versioni semver (major.minor.patch).
 * Ritorna -1 se a < b, 0 se uguali (o non parsabili allo stesso modo), 1 se a > b.
 */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);
  if (!pa || !pb) {
    const na = normalizeSemver(a);
    const nb = normalizeSemver(b);
    if (na === nb) return 0;
    return 0;
  }

  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

/**
 * Decide se mostrare il pop-up "Novità in vX.Y.Z" all'avvio dell'app:
 * - Se l'utente aveva già salvato una versione precedente più vecchia → mostra il pop-up.
 * - Se la versione salvata è uguale o successiva → non mostrare.
 * - Se non c'è ancora alcuna versione salvata:
 *   - Utente esistente (aggiornamento da una build precedente a questo tracker) → mostra il pop-up.
 *   - Nuova installazione pulita → salva la versione in silenzio e non mostrare nulla.
 */
export function decideWhatsNewDisplay(params: {
  currentVersion: string;
  lastSeenVersion: string | null;
  isExistingUser: boolean;
}): WhatsNewDecision {
  const current = normalizeSemver(params.currentVersion);
  const saved = params.lastSeenVersion ? normalizeSemver(params.lastSeenVersion) : '';

  if (saved) {
    if (compareSemver(current, saved) > 0) {
      return {
        shouldShow: true,
        previousVersion: saved,
        shouldPersistCurrent: false,
      };
    }
    return {
      shouldShow: false,
      previousVersion: saved,
      shouldPersistCurrent: false,
    };
  }

  if (params.isExistingUser) {
    return {
      shouldShow: true,
      previousVersion: null,
      shouldPersistCurrent: false,
    };
  }

  return {
    shouldShow: false,
    previousVersion: null,
    shouldPersistCurrent: true,
  };
}

/**
 * Verifica se l'utente aveva già usato l'app prima di questo avvio.
 * Ignora la sola nota tutorial creata automaticamente al primo avvio pulito.
 */
export function detectExistingUser(
  notes: ReadonlyArray<{ id: string; studyStats?: { knows?: number; dontKnows?: number } }>
): boolean {
  const hasUserNote = notes.some((note) => {
    if (note.id !== 'tutorial-1') return true;
    const knows = note.studyStats?.knows ?? 0;
    const dontKnows = note.studyStats?.dontKnows ?? 0;
    return knows > 0 || dontKnows > 0;
  });
  if (hasUserNote) return true;

  if (typeof window === 'undefined') return false;
  try {
    return PRE_EXISTING_USER_KEYS.some((key) => window.localStorage.getItem(key) !== null);
  } catch {
    return false;
  }
}

export function readLastSeenVersion(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_SEEN_VERSION_STORAGE_KEY);
    return raw && raw.trim() ? normalizeSemver(raw) : null;
  } catch {
    return null;
  }
}

export function markVersionAsSeen(version: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_SEEN_VERSION_STORAGE_KEY, normalizeSemver(version));
  } catch {
    // Ignora errori storage in modalità ristretta
  }
}
