import confetti from 'canvas-confetti';
import { toast } from 'sonner';

/**
 * Restituisce il titolo associato a un dato livello.
 */
export function getLevelTitle(level: number): string {
  const safeLevel = Number.isFinite(level) && level > 0 ? Math.floor(level) : 1;

  if (safeLevel < 5) return 'Neofita del Sapere';
  if (safeLevel < 10) return 'Discepolo della Memoria';
  if (safeLevel < 15) return 'Cercatore di Verità';
  if (safeLevel < 20) return 'Custode degli Antichi Tomi';
  if (safeLevel < 25) return "Cavaliere dell'Intelletto";
  if (safeLevel < 30) return "Monaco dell'Apprendimento";
  if (safeLevel < 35) return 'Maestro della Sintesi';
  if (safeLevel < 40) return 'Architetto della Mente';
  if (safeLevel < 45) return 'Alchimista del Pensiero';
  if (safeLevel < 50) return 'Oracolo Infallibile';

  if (safeLevel < 60) return 'Signore della Saggezza';
  if (safeLevel < 70) return 'Imperatore dei Saggi';
  if (safeLevel < 80) return 'Erede di Alessandria';
  if (safeLevel < 90) return 'Titano della Conoscenza';
  if (safeLevel < 100) return 'Entità Cosmica';

  return 'Divinità Astrale del Sapere';
}

/**
 * Calcola il livello in base agli XP totali usando una curva progressiva.
 * Livello 1: 0 XP | Livello 2: 100 XP | Livello 3: 300 XP | Livello 4: 600 XP
 */
export function getLevelFromXp(xp: number): number {
  const safeXp = Number.isFinite(xp) && xp > 0 ? xp : 0;
  return Math.floor((1 + Math.sqrt(1 + (8 * safeXp) / 100)) / 2);
}

/**
 * Ritorna quanti XP totali servono per raggiungere un determinato livello.
 */
export function getXpForLevel(level: number): number {
  const safeLevel = Number.isFinite(level) && level > 1 ? Math.floor(level) : 1;
  return 50 * (safeLevel - 1) * safeLevel;
}

/**
 * Calcola i progressi dell'utente all'interno del livello corrente.
 */
export function getLevelProgress(xp: number): { currentXpInLevel: number; xpNeededForNextLevel: number; progressPercent: number } {
  const safeXp = Number.isFinite(xp) && xp > 0 ? xp : 0;
  const currentLevel = getLevelFromXp(safeXp);
  const xpBaseThisLevel = getXpForLevel(currentLevel);
  const xpBaseNextLevel = getXpForLevel(currentLevel + 1);

  const currentXpInLevel = Math.max(0, safeXp - xpBaseThisLevel);
  const xpNeededForNextLevel = Math.max(1, xpBaseNextLevel - xpBaseThisLevel);
  const progressPercent = Math.min(100, Math.max(0, (currentXpInLevel / xpNeededForNextLevel) * 100));

  return { currentXpInLevel, xpNeededForNextLevel, progressPercent };
}

function parseDateToMidnight(d: string | Date): number | null {
  if (typeof d === 'string') {
    const trimmed = d.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, day] = trimmed.split('-').map(Number);
      const parsed = new Date(y, m - 1, day);
      // Verifica data calendario reale (es. rifiuta 2026-02-31)
      if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== day) {
        return null;
      }
      return parsed.getTime();
    }
    const dateObj = new Date(trimmed);
    if (Number.isNaN(dateObj.getTime())) return null;
    return new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime();
  }

  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/**
 * Calcola lo streak effettivo verificando se lastStudyDate è ancora valido (oggi o ieri).
 * Se l'utente non ha studiato né oggi né ieri, lo streak è interrotto e ritorna 0.
 */
export function calculateEffectiveStreak(
  currentStreak: number,
  lastStudyDate: string | null | undefined,
  referenceDateStr?: string
): number {
  if (typeof currentStreak !== 'number' || !Number.isFinite(currentStreak) || currentStreak <= 0 || !lastStudyDate) {
    return 0;
  }

  const todayMidnight = referenceDateStr
    ? parseDateToMidnight(referenceDateStr)
    : parseDateToMidnight(new Date());
  const lastMidnight = parseDateToMidnight(lastStudyDate);

  if (todayMidnight === null || lastMidnight === null) return 0;

  const diffDays = Math.round((todayMidnight - lastMidnight) / (1000 * 60 * 60 * 24));

  if (diffDays === 0 || diffDays === 1) {
    return Math.floor(currentStreak);
  }

  return 0;
}

/**
 * Controlla se l'aggiunta di XP provoca un aumento di livello.
 * In caso affermativo, lancia coriandoli (rispettando reduced motion) e mostra una notifica.
 */
export function checkLevelUpAndCelebrate(oldXp: number, addedXp: number) {
  if (typeof window === 'undefined') return;

  const safeOldXp = Number.isFinite(oldXp) && oldXp > 0 ? oldXp : 0;
  const safeAddedXp = Number.isFinite(addedXp) && addedXp > 0 ? addedXp : 0;
  if (safeAddedXp <= 0) return;

  const oldLevel = getLevelFromXp(safeOldXp);
  const newXp = safeOldXp + safeAddedXp;
  const newLevel = getLevelFromXp(newXp);

  if (newLevel > oldLevel) {
    const title = getLevelTitle(newLevel);

    try {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
        zIndex: 9999,
        disableForReducedMotion: true,
      });
    } catch {}

    try {
      toast.success(`Livello ${newLevel} raggiunto! 🎉`, {
        description: `Hai sbloccato il titolo: ${title}`,
        duration: 5000,
      });
    } catch {}
  }
}

/**
 * Celebrazione per il completamento della lettura di un articolo (Bonus Bibliofilo +10 XP).
 */
export function celebrateBibliofiloReward(articleTitle?: string) {
  if (typeof window === 'undefined') return;

  try {
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'],
      zIndex: 9999,
      disableForReducedMotion: true,
    });
  } catch {}

  try {
    toast.success('🎉 +10 XP Bonus Bibliofilo sbloccato!', {
      description: articleTitle
        ? `Hai completato la lettura di: "${articleTitle}"`
        : 'Continua così! Leggere le guide metodologiche moltiplica la tua resa di studio.',
      duration: 4500,
    });
  } catch {}
}
