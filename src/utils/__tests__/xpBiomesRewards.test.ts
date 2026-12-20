import { describe, it, expect } from 'vitest';
import { getLevelFromXp, getLevelProgress, getXpForLevel, calculateEffectiveStreak } from '../xpUtils';
import { getBiome } from '../biomesUtils';
import { REWARDS } from '../rewardsUtils';
import { getCategoryTheme } from '../categories';
import { formatBytes } from '../storageProtection';

describe('xpUtils, biomesUtils, rewardsUtils, categories & storageProtection', () => {
  it('mantiene curva XP e livelli coerenti da 1 a 100 senza NaN', () => {
    expect(getLevelFromXp(0)).toBe(1);
    expect(getLevelFromXp(-50)).toBe(1);
    expect(getLevelFromXp(Number.NaN)).toBe(1);

    for (let lvl = 1; lvl <= 100; lvl++) {
      const xp = getXpForLevel(lvl);
      expect(Number.isFinite(xp)).toBe(true);
      expect(getLevelFromXp(xp)).toBe(lvl);
      const prog = getLevelProgress(xp);
      expect(prog.progressPercent).toBeGreaterThanOrEqual(0);
      expect(prog.progressPercent).toBeLessThanOrEqual(100);
    }
  });

  it('valida date calendario reali e sanitizza NaN/Infinity in calculateEffectiveStreak', () => {
    expect(calculateEffectiveStreak(Number.NaN, '2026-05-15')).toBe(0);
    expect(calculateEffectiveStreak(Number.POSITIVE_INFINITY, '2026-05-15')).toBe(0);
    // 31 febbraio non esiste nel calendario!
    expect(calculateEffectiveStreak(5, '2026-02-31')).toBe(0);
    expect(calculateEffectiveStreak(5, 'invalid')).toBe(0);
    expect(calculateEffectiveStreak(5, null)).toBe(0);
  });

  it('restituisce tutti gli 11 biomi con classi statiche Tailwind v4 complete', () => {
    const sampleLevels = [1, 6, 11, 16, 21, 26, 36, 46, 56, 66, 85];
    const names = sampleLevels.map((l) => getBiome(l).name);
    expect(new Set(names).size).toBe(11);

    for (const lvl of sampleLevels) {
      const b = getBiome(lvl);
      expect(b.dropShadow).toMatch(/^drop-shadow-/);
      expect(b.hoverBgSoft).toMatch(/^hover:bg-/);
      expect(b.hoverBorder).toMatch(/^hover:border-/);
      expect(b.groupHoverGradient).toMatch(/^group-hover:from-/);
      expect(b.accentRgb).toMatch(/^rgb\(/);
    }
  });

  it('ha ID univoci in REWARDS e getCategoryTheme gestisce input non-stringa e uppercase', () => {
    const ids = REWARDS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);

    expect(getCategoryTheme(123 as unknown as string).id).toBe('neutral');
    expect(getCategoryTheme('ZINC').id).toBe('neutral');
    expect(getCategoryTheme('emerald').id).toBe('emerald');
  });

  it('formatBytes gestisce NaN, Infinity e valori negativi in modo sicuro', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-10)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
  });
});
