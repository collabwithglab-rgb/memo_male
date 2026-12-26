import { describe, it, expect } from 'vitest';
import {
  normalizeSemver,
  compareSemver,
  decideWhatsNewDisplay,
  detectExistingUser,
} from '@/utils/whatsNew';
import { getPatchPostForVersion } from '@/data/newsData';

describe('whatsNew semver utilities', () => {
  it('normalizes leading v prefix and whitespace', () => {
    expect(normalizeSemver(' v1.0.1 ')).toBe('1.0.1');
    expect(normalizeSemver('V2.3.4')).toBe('2.3.4');
    expect(normalizeSemver('1.0.0')).toBe('1.0.0');
  });

  it('compares semver versions accurately', () => {
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('v1.0.0', '1.0.0')).toBe(0);
    expect(compareSemver('1.0.1', '1.0.0')).toBe(1);
    expect(compareSemver('1.2.0', '1.1.9')).toBe(1);
    expect(compareSemver('2.0.0', '1.99.99')).toBe(1);
    expect(compareSemver('1.0.0', '1.0.1')).toBe(-1);
    expect(compareSemver('0.9.9', '1.0.0')).toBe(-1);
  });

  it('handles malformed semver strings gracefully', () => {
    expect(compareSemver('invalid', '1.0.0')).toBe(0);
    expect(compareSemver('1.0', '1.0.0')).toBe(0);
  });
});

describe('decideWhatsNewDisplay', () => {
  it('stays silent and persists version for a brand-new user', () => {
    expect(
      decideWhatsNewDisplay({
        currentVersion: '1.0.1',
        lastSeenVersion: null,
        isExistingUser: false,
      })
    ).toEqual({
      shouldShow: false,
      previousVersion: null,
      shouldPersistCurrent: true,
    });
  });

  it('shows popup for existing user upgrading from pre-tracker build', () => {
    expect(
      decideWhatsNewDisplay({
        currentVersion: '1.0.1',
        lastSeenVersion: null,
        isExistingUser: true,
      })
    ).toEqual({
      shouldShow: true,
      previousVersion: null,
      shouldPersistCurrent: false,
    });
  });

  it('shows popup when current version is newer than last seen version', () => {
    expect(
      decideWhatsNewDisplay({
        currentVersion: '1.0.1',
        lastSeenVersion: 'v1.0.0',
        isExistingUser: true,
      })
    ).toEqual({
      shouldShow: true,
      previousVersion: '1.0.0',
      shouldPersistCurrent: false,
    });
  });

  it('does not show popup on same version', () => {
    expect(
      decideWhatsNewDisplay({
        currentVersion: '1.0.0',
        lastSeenVersion: '1.0.0',
        isExistingUser: true,
      })
    ).toEqual({
      shouldShow: false,
      previousVersion: '1.0.0',
      shouldPersistCurrent: false,
    });
  });

  it('does not show popup on downgrade', () => {
    expect(
      decideWhatsNewDisplay({
        currentVersion: '1.0.0',
        lastSeenVersion: '1.2.0',
        isExistingUser: true,
      })
    ).toEqual({
      shouldShow: false,
      previousVersion: '1.2.0',
      shouldPersistCurrent: false,
    });
  });
});

describe('detectExistingUser', () => {
  it('returns false when only the untouched tutorial note exists', () => {
    expect(
      detectExistingUser([
        { id: 'tutorial-1', studyStats: { knows: 0, dontKnows: 0 } },
      ])
    ).toBe(false);
  });

  it('returns true when user has created a note or studied the tutorial', () => {
    expect(detectExistingUser([{ id: 'note-123' }])).toBe(true);
    expect(
      detectExistingUser([
        { id: 'tutorial-1', studyStats: { knows: 2, dontKnows: 0 } },
      ])
    ).toBe(true);
  });
});

describe('getPatchPostForVersion', () => {
  it('resolves existing patch posts with or without v prefix', () => {
    const v101 = getPatchPostForVersion('1.0.1');
    expect(v101).toBeDefined();
    expect(v101?.id).toBe(9);
    expect(v101?.highlights?.length).toBeGreaterThan(0);

    const v1 = getPatchPostForVersion('1.0.0');
    expect(v1).toBeDefined();
    expect(v1?.id).toBe(8);
    expect(v1?.highlights?.length).toBeGreaterThan(0);
    for (const item of v1?.highlights ?? []) {
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.description.trim().length).toBeGreaterThan(0);
    }

    const v099 = getPatchPostForVersion('v0.9.9');
    expect(v099).toBeDefined();
    expect(v099?.id).toBe(1);

    expect(getPatchPostForVersion('9.9.9')).toBeUndefined();
  });
});
