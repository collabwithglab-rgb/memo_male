import { describe, it, expect } from 'vitest';
import {
  calculateNextSrs,
  previewSrsInterval,
  getSrsStatusInfo,
  isNoteDue,
  getDueNotes,
  getNewNotesToLearn,
  getWeakNotes,
  getNoteWeakCount,
  sanitizeSrsData,
  formatSrsInterval,
  MIN_EASE_FACTOR,
  MAX_EASE_FACTOR,
  type NoteSRSItem,
} from '../srsUtils';

const BASE_DATE = new Date(2026, 4, 15, 14, 30, 0); // 15 maggio 2026, 14:30 locale
const BASE_NOW = BASE_DATE.getTime();

describe('srsUtils — SM-2 Engine', () => {
  it('differenzia realmente i 4 pulsanti (q=1,3,4,5) su rep=0, rep=1 e rep>=2', () => {
    // rep=0 (nuova nota)
    const r0Repeat = calculateNextSrs(undefined, 1, BASE_NOW);
    const r0Hard = calculateNextSrs(undefined, 3, BASE_NOW);
    const r0Good = calculateNextSrs(undefined, 4, BASE_NOW);
    const r0Easy = calculateNextSrs(undefined, 5, BASE_NOW);

    expect(r0Repeat.interval).toBe(1);
    expect(r0Repeat.repetition).toBe(0);
    expect(r0Hard.interval).toBe(1);
    expect(r0Hard.repetition).toBe(1);
    expect(r0Good.interval).toBe(3);
    expect(r0Easy.interval).toBe(6);

    expect(previewSrsInterval(undefined, 1)).toBe(1);
    expect(previewSrsInterval(undefined, 3)).toBe(1);
    expect(previewSrsInterval(undefined, 4)).toBe(3);
    expect(previewSrsInterval(undefined, 5)).toBe(6);

    // rep=1
    const r1Repeat = calculateNextSrs(r0Good, 1, BASE_NOW);
    const r1Hard = calculateNextSrs(r0Good, 3, BASE_NOW);
    const r1Good = calculateNextSrs(r0Good, 4, BASE_NOW);
    const r1Easy = calculateNextSrs(r0Good, 5, BASE_NOW);

    expect(r1Repeat.interval).toBe(1);
    expect(r1Hard.interval).toBe(4);
    expect(r1Good.interval).toBe(6);
    expect(r1Easy.interval).toBe(9);

    // rep>=2: Hard < Good < Easy strettamente crescenti
    const r2Hard = calculateNextSrs(r1Good, 3, BASE_NOW);
    const r2Good = calculateNextSrs(r1Good, 4, BASE_NOW);
    const r2Easy = calculateNextSrs(r1Good, 5, BASE_NOW);

    expect(r2Hard.interval).toBeLessThan(r2Good.interval);
    expect(r2Good.interval).toBeLessThan(r2Easy.interval);
    expect(r2Hard.easeFactor).toBeGreaterThanOrEqual(MIN_EASE_FACTOR);
    expect(r2Easy.easeFactor).toBeLessThanOrEqual(MAX_EASE_FACTOR);
  });

  it('risolve la regressione off-by-one +1g: interval=1 -> "tra 1g" e interval=6 -> "tra 6g"', () => {
    const after1d = calculateNextSrs(undefined, 3, BASE_NOW); // interval=1
    const info1 = getSrsStatusInfo({ id: 'n1', srs: after1d }, BASE_DATE);
    expect(info1.status).toBe('learning');
    expect(info1.label).toBe('tra 1g');
    expect(info1.daysRemaining).toBe(1);

    const after6d = calculateNextSrs(undefined, 5, BASE_NOW); // interval=6
    const info6 = getSrsStatusInfo({ id: 'n2', srs: after6d }, BASE_DATE);
    expect(info6.status).toBe('learning');
    expect(info6.label).toBe('tra 6g');
    expect(info6.daysRemaining).toBe(6);
  });

  it('gestisce correttamente il cambio ora legale (DST primaverile da 23 ore)', () => {
    // 29 marzo 2026 in Europa ha 23 ore (cambio ora legale): 23 ore di differenza devono comunque contare 1 giorno!
    const todayNoon = new Date(2026, 2, 30, 12, 0, 0);
    const yesterdayEnd = new Date(2026, 2, 29, 23, 59, 59, 999).getTime();
    const note: NoteSRSItem = {
      id: 'dst',
      srs: {
        nextReviewDate: yesterdayEnd,
        interval: 6,
        repetition: 2,
        easeFactor: 2.5,
        lastReviewDate: yesterdayEnd - 6 * 86400000,
      },
    };
    const info = getSrsStatusInfo(note, todayNoon);
    expect(info.status).toBe('due');
    expect(info.isDue).toBe(true);
    expect(info.label).toBe('Scaduto da 1g');
  });

  it('distingue note mai studiate ("new") da note fallite con Ripeti (rep=0, lastReviewDate>0)', () => {
    const untouched: NoteSRSItem = { id: 'untouched' };
    expect(isNoteDue(untouched, BASE_DATE)).toBe(false);
    expect(getSrsStatusInfo(untouched, BASE_DATE).status).toBe('new');
    expect(getNewNotesToLearn([untouched])).toHaveLength(1);

    // Nota fallita ieri con "Ripeti": repetition=0 ma lastReviewDate > 0
    const yesterday = BASE_NOW - 24 * 60 * 60 * 1000;
    const lapsedSrs = calculateNextSrs(undefined, 1, yesterday);
    expect(lapsedSrs.repetition).toBe(0);
    expect(lapsedSrs.lastReviewDate).toBe(yesterday);

    const lapsedNote: NoteSRSItem = { id: 'lapsed', srs: lapsedSrs };
    expect(isNoteDue(lapsedNote, BASE_DATE)).toBe(true);
    expect(getDueNotes([untouched, lapsedNote], BASE_DATE).map((n) => n.id)).toEqual(['lapsed']);
    expect(getNewNotesToLearn([untouched, lapsedNote]).map((n) => n.id)).toEqual(['untouched']);
    expect(getSrsStatusInfo(lapsedNote, BASE_DATE).status).toBe('due');
  });

  it('sanitizza NaN e Infinity in sanitizeSrsData, calculateNextSrs e formatSrsInterval', () => {
    const sanitized = sanitizeSrsData(
      {
        easeFactor: Number.POSITIVE_INFINITY,
        interval: Number.NaN,
        repetition: Number.NEGATIVE_INFINITY,
        nextReviewDate: Number.NaN,
        lastReviewDate: Number.POSITIVE_INFINITY,
      },
      BASE_NOW
    );
    expect(Number.isFinite(sanitized.easeFactor)).toBe(true);
    expect(sanitized.interval).toBe(0);
    expect(sanitized.repetition).toBe(0);
    expect(sanitized.lastReviewDate).toBe(0);
    expect(sanitized.nextReviewDate).toBe(BASE_NOW);

    const nextFromInfQ = calculateNextSrs(undefined, Number.POSITIVE_INFINITY, BASE_NOW);
    expect(Number.isFinite(nextFromInfQ.interval)).toBe(true);
    expect(nextFromInfQ.interval).toBeGreaterThan(0);

    expect(formatSrsInterval(Number.NaN)).toBe('oggi');
    expect(formatSrsInterval(Number.POSITIVE_INFINITY)).toBe('oggi');
    expect(formatSrsInterval(1)).toBe('tra 1g');
    expect(formatSrsInterval(30)).toBe('tra 1 mese');
    expect(formatSrsInterval(60)).toBe('tra 2 mesi');
  });

  it('gestisce coerentemente getWeakNotes e getNoteWeakCount quando weakWords è vuoto ma dontKnows > 0', () => {
    const n1: NoteSRSItem = { id: 'a', studyStats: { knows: 3, dontKnows: 2, weakWords: [] } };
    const n2: NoteSRSItem = { id: 'b', studyStats: { knows: 5, dontKnows: 0, weakWords: [] } };
    const n3: NoteSRSItem = { id: 'c', studyStats: { knows: 1, dontKnows: 4, weakWords: ['entropia', 'mitosi'] } };

    expect(getNoteWeakCount(n1)).toBe(2);
    expect(getNoteWeakCount(n2)).toBe(0);
    expect(getNoteWeakCount(n3)).toBe(2);
    expect(getWeakNotes([n1, n2, n3]).map((n) => n.id)).toEqual(['a', 'c']);
  });
});
