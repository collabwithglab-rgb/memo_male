/**
 * Utilità e formule per la Ripetizione Spaziata (Spaced Repetition System - SRS)
 * basate sull'algoritmo SuperMemo SM-2 con protezioni per fusi orari, DST e scadenze giornaliere.
 */

export interface SRSData {
  nextReviewDate: number;
  interval: number;
  repetition: number;
  easeFactor: number;
  lastReviewDate: number;
}

export interface NoteSRSItem {
  id: string;
  title?: string;
  content?: string;
  updatedAt?: number;
  deletedAt?: number;
  srs?: SRSData;
  studyStats?: {
    knows: number;
    dontKnows: number;
    weakWords?: string[];
  };
}

/** Limiti e costanti SM-2 */
export const MIN_EASE_FACTOR = 1.3;
export const MAX_EASE_FACTOR = 3.0;
export const DEFAULT_EASE_FACTOR = 2.5;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INTERVAL_DAYS = 3650; // 10 anni max per prevenire overflow di Date

/**
 * Restituisce true se l'appunto non è mai stato ripassato nel ciclo SRS.
 * Distingue le note mai studiate dalle note fallite con "Ripeti" (lastReviewDate > 0, repetition === 0).
 */
export function isNoteUntouched(srs?: Partial<SRSData>): boolean {
  if (!srs || !Number.isFinite(srs.nextReviewDate)) {
    return true;
  }
  const hasReviewed = typeof srs.lastReviewDate === 'number' && Number.isFinite(srs.lastReviewDate) && srs.lastReviewDate > 0;
  const hasReps = typeof srs.repetition === 'number' && Number.isFinite(srs.repetition) && srs.repetition > 0;
  return !hasReviewed && !hasReps;
}

/**
 * Restituisce in modo coerente il numero di errori/parole deboli di una nota.
 */
export function getNoteWeakCount(note: NoteSRSItem): number {
  if (!note.studyStats) return 0;
  const weakLen = Array.isArray(note.studyStats.weakWords) ? note.studyStats.weakWords.length : 0;
  if (weakLen > 0) return weakLen;
  const dontKnows = typeof note.studyStats.dontKnows === 'number' && Number.isFinite(note.studyStats.dontKnows)
    ? Math.max(0, Math.floor(note.studyStats.dontKnows))
    : 0;
  return dontKnows;
}

/**
 * Normalizza e sanitizza un oggetto SRSData esistente, proteggendo contro NaN, Infinity o dati corrotti.
 */
export function sanitizeSrsData(srs?: Partial<SRSData>, now = Date.now()): SRSData {
  const safeNow = Number.isFinite(now) ? now : Date.now();

  const safeEase = typeof srs?.easeFactor === 'number' && Number.isFinite(srs.easeFactor)
    ? Math.max(MIN_EASE_FACTOR, Math.min(MAX_EASE_FACTOR, srs.easeFactor))
    : DEFAULT_EASE_FACTOR;

  const safeRepetition = typeof srs?.repetition === 'number' && Number.isFinite(srs.repetition) && srs.repetition >= 0
    ? Math.floor(srs.repetition)
    : 0;

  const safeInterval = typeof srs?.interval === 'number' && Number.isFinite(srs.interval) && srs.interval >= 0
    ? Math.min(MAX_INTERVAL_DAYS, Math.floor(srs.interval))
    : 0;

  const safeLastReview = typeof srs?.lastReviewDate === 'number' && Number.isFinite(srs.lastReviewDate) && srs.lastReviewDate >= 0
    ? srs.lastReviewDate
    : 0;

  const safeNextReview = typeof srs?.nextReviewDate === 'number' && Number.isFinite(srs.nextReviewDate)
    ? srs.nextReviewDate
    : safeNow;

  return {
    nextReviewDate: safeNextReview,
    interval: safeInterval,
    repetition: safeRepetition,
    easeFactor: safeEase,
    lastReviewDate: safeLastReview,
  };
}

function normalizeQuality(quality: number): number {
  if (typeof quality !== 'number' || !Number.isFinite(quality)) return 4;
  return Math.max(0, Math.min(5, Math.floor(quality)));
}

/**
 * Calcola il prossimo intervallo (in giorni) differenziando realmente tutti i 4 pulsanti:
 * - Ripeti (q < 3): 1g
 * - Difficile (q = 3): rep=0 -> 1g, rep=1 -> 4g, rep>=2 -> max(interval + 1, round(interval * 1.2))
 * - Buono (q = 4): rep=0 -> 3g, rep=1 -> 6g, rep>=2 -> max(hard + 1, round(interval * ef))
 * - Facile (q = 5): rep=0 -> 6g, rep=1 -> 9g, rep>=2 -> max(good + 1, round(interval * ef * 1.3))
 */
function computeNextIntervalDays(sanitized: SRSData, q: number): number {
  if (q < 3) {
    return 1;
  }

  if (sanitized.repetition === 0) {
    if (q === 3) return 1;
    if (q === 4) return 3;
    return 6;
  }

  if (sanitized.repetition === 1) {
    if (q === 3) return 4;
    if (q === 4) return 6;
    return 9;
  }

  const baseInterval = Math.max(1, sanitized.interval);
  const hardInterval = Math.max(baseInterval + 1, Math.round(baseInterval * 1.2));
  if (q === 3) {
    return Math.min(MAX_INTERVAL_DAYS, hardInterval);
  }

  const goodInterval = Math.max(hardInterval + 1, Math.round(baseInterval * sanitized.easeFactor));
  if (q === 4) {
    return Math.min(MAX_INTERVAL_DAYS, goodInterval);
  }

  const easyInterval = Math.max(goodInterval + 1, Math.round(baseInterval * sanitized.easeFactor * 1.3));
  return Math.min(MAX_INTERVAL_DAYS, easyInterval);
}

/**
 * Calcola il prossimo intervallo (in giorni) dato il punteggio di qualità SM-2 (0-5).
 * Funzione pura per simulazione/anteprima, condivisa con calculateNextSrs.
 */
export function previewSrsInterval(srs?: Partial<SRSData>, quality = 4): number {
  const q = normalizeQuality(quality);
  const sanitized = sanitizeSrsData(srs);
  return computeNextIntervalDays(sanitized, q);
}

/**
 * Calcola il nuovo stato SRS completo secondo l'algoritmo SM-2 adattato.
 * Usa aritmetica di calendario nativa per resistere a DST e fusi orari.
 */
export function calculateNextSrs(currentSrs?: Partial<SRSData>, quality = 4, now = Date.now()): SRSData {
  const q = normalizeQuality(quality);
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const srs = sanitizeSrsData(currentSrs, safeNow);

  const nextInterval = computeNextIntervalDays(srs, q);

  if (q < 3) {
    // Risposta insufficiente (Ripeti): reset ripetizioni, penalità moderata sull'EF
    srs.repetition = 0;
    srs.interval = nextInterval;
    srs.easeFactor = Math.max(MIN_EASE_FACTOR, Math.min(MAX_EASE_FACTOR, srs.easeFactor - 0.2));
  } else {
    srs.interval = nextInterval;
    srs.repetition += 1;
    // Formula SM-2 per q >= 3: Hard (-0.14), Good (0), Easy (+0.10)
    const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
    srs.easeFactor = Math.max(MIN_EASE_FACTOR, Math.min(MAX_EASE_FACTOR, srs.easeFactor + delta));
  }

  // Arrotonda EF a 4 decimali per evitare deriva floating point
  srs.easeFactor = Math.round(srs.easeFactor * 10000) / 10000;
  srs.lastReviewDate = safeNow;

  // Calcolo data di scadenza basato sul giorno di calendario (anti-DST)
  const nextDate = new Date(safeNow);
  nextDate.setDate(nextDate.getDate() + srs.interval);
  nextDate.setHours(23, 59, 59, 999);
  srs.nextReviewDate = nextDate.getTime();

  return srs;
}

/**
 * Formatta un intervallo in giorni in una stringa breve leggibile dall'utente.
 */
export function formatSrsInterval(days: number): string {
  if (typeof days !== 'number' || !Number.isFinite(days) || days < 1) return 'oggi';
  const roundedDays = Math.round(days);
  if (roundedDays <= 1) return 'tra 1g';
  if (roundedDays < 30) return `tra ${roundedDays}g`;
  const months = Math.round(roundedDays / 30);
  return months === 1 ? 'tra 1 mese' : `tra ${months} mesi`;
}

/**
 * Restituisce il timestamp di fine giornata (23:59:59.999) per una data di riferimento.
 */
export function getEndOfDayTimestamp(date = new Date()): number {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

/**
 * Verifica se un appunto è attualmente in scadenza di ripasso.
 * Le note mai ripassate ('new') non risultano in scadenza; le note fallite con "Ripeti" sì.
 */
export function isNoteDue(note: NoteSRSItem, targetDate = new Date()): boolean {
  if (note.deletedAt || isNoteUntouched(note.srs)) {
    return false;
  }
  const endOfDay = getEndOfDayTimestamp(targetDate);
  return note.srs!.nextReviewDate <= endOfDay;
}

/**
 * Filtra e ordina gli appunti in scadenza entro la fine del giorno specificato.
 * Ordina dal più urgente (scaduto da più tempo) al più recente.
 */
export function getDueNotes<T extends NoteSRSItem>(notes: T[], targetDate = new Date()): T[] {
  const endOfDay = getEndOfDayTimestamp(targetDate);
  return notes
    .filter(n => !n.deletedAt && !isNoteUntouched(n.srs) && n.srs!.nextReviewDate <= endOfDay)
    .sort((a, b) => (a.srs?.nextReviewDate || 0) - (b.srs?.nextReviewDate || 0));
}

/**
 * Classifica lo stadio di memorizzazione di un appunto per la Gamification.
 */
export function getSrsStage(srs?: Partial<SRSData>): 'new' | 'learning' | 'master' {
  if (isNoteUntouched(srs)) {
    return 'new';
  }
  const interval = typeof srs?.interval === 'number' && Number.isFinite(srs.interval) ? srs.interval : 0;
  const rep = typeof srs?.repetition === 'number' && Number.isFinite(srs.repetition) ? srs.repetition : 0;
  if (rep >= 1 && interval >= 21) {
    return 'master';
  }
  return 'learning';
}

export interface SrsStatusInfo {
  state: 'due' | 'future' | 'learning' | 'new' | 'mastered' | 'none';
  status: 'due' | 'future' | 'learning' | 'new' | 'mastered' | 'none';
  label: string;
  badgeClass: string;
  daysRemaining?: number;
  isDue: boolean;
}

/**
 * Restituisce le informazioni visive e temporali per badge e card degli appunti.
 */
export function getSrsStatusInfo(note: NoteSRSItem, targetDate = new Date()): SrsStatusInfo {
  if (note.deletedAt) {
    return { state: 'none', status: 'none', label: '', badgeClass: '', isDue: false };
  }

  // Nota mai avviata nel ciclo SRS
  if (isNoteUntouched(note.srs)) {
    return {
      state: 'new',
      status: 'new',
      label: 'Nuovo',
      badgeClass: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200/50 dark:border-blue-800/40',
      isDue: false,
    };
  }

  const srs = note.srs!;
  const endOfDay = getEndOfDayTimestamp(targetDate);
  const isDue = srs.nextReviewDate <= endOfDay;

  if (isDue) {
    const diffMs = endOfDay - srs.nextReviewDate;
    // Math.round gestisce correttamente i giorni da 23h nel cambio ora legale (DST)
    const daysOverdue = Math.max(0, Math.round(diffMs / ONE_DAY_MS));
    const label = daysOverdue > 0 ? `Scaduto da ${daysOverdue}g` : 'Scade oggi';
    return {
      state: 'due',
      status: 'due',
      label,
      badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 font-semibold',
      daysRemaining: 0,
      isDue: true,
    };
  }

  // Appunto futuro (in apprendimento o master): confronto rispetto a endOfDay per evitare off-by-one +1g
  const diffFutureMs = srs.nextReviewDate - endOfDay;
  const daysUntil = Math.max(1, Math.round(diffFutureMs / ONE_DAY_MS));
  const stage = getSrsStage(srs);

  if (stage === 'master') {
    return {
      state: 'mastered',
      status: 'mastered',
      label: `Padroneggiato (${formatSrsInterval(daysUntil)})`,
      badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/40',
      daysRemaining: daysUntil,
      isDue: false,
    };
  }

  return {
    state: 'learning',
    status: 'learning',
    label: formatSrsInterval(daysUntil),
    badgeClass: 'bg-gray-100 text-gray-600 dark:bg-neutral-800 dark:text-neutral-300 border border-gray-200/50 dark:border-neutral-700/50',
    daysRemaining: daysUntil,
    isDue: false,
  };
}

/**
 * Restituisce gli appunti nuovi che non sono ancora mai stati avviati nel ciclo SRS.
 */
export function getNewNotesToLearn<T extends NoteSRSItem>(notes: T[]): T[] {
  return notes
    .filter(n => !n.deletedAt && isNoteUntouched(n.srs))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

/**
 * Restituisce gli appunti con errori registrati ("Non sapevo"), ordinati dal più problematico.
 */
export function getWeakNotes<T extends NoteSRSItem>(notes: T[], minFails = 1): T[] {
  const safeMin = Number.isFinite(minFails) && minFails > 0 ? minFails : 1;
  return notes
    .filter(n => !n.deletedAt && getNoteWeakCount(n) >= safeMin)
    .sort((a, b) => getNoteWeakCount(b) - getNoteWeakCount(a));
}
