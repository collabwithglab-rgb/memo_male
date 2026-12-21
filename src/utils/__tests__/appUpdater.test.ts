import { describe, it, expect, beforeEach } from 'vitest';
import {
  shouldRunAutomaticUpdateCheck,
  VISIBLE_CHECK_COOLDOWN_MS,
  getAppUpdateSnapshot,
  __resetAppUpdaterForTests,
} from '@/utils/appUpdater';
import { getAppRuntimeLabel, isTauriRuntime } from '@/utils/runtimeEnv';

describe('runtimeEnv', () => {
  it('returns readable Italian labels for each runtime kind', () => {
    expect(getAppRuntimeLabel('desktop-tauri')).toBe('App Desktop');
    expect(getAppRuntimeLabel('pwa-standalone')).toBe('App installata (PWA)');
    expect(getAppRuntimeLabel('web')).toBe('Browser Web');
  });

  it('returns false for isTauriRuntime in Node test environment', () => {
    expect(isTauriRuntime()).toBe(false);
  });
});

describe('appUpdater cooldown logic', () => {
  beforeEach(() => {
    __resetAppUpdaterForTests();
  });

  it('starts in idle state with empty metadata', () => {
    const snap = getAppUpdateSnapshot();
    expect(snap.status).toBe('idle');
    expect(snap.availableVersion).toBeNull();
    expect(snap.lastCheckedAt).toBeNull();
  });

  it('allows automatic check when never checked before', () => {
    expect(shouldRunAutomaticUpdateCheck(null, Date.now(), VISIBLE_CHECK_COOLDOWN_MS)).toBe(true);
  });

  it('blocks automatic check inside the cooldown window', () => {
    const now = 1_700_000_000_000;
    const twoMinutesAgo = now - 2 * 60 * 1000;
    expect(shouldRunAutomaticUpdateCheck(twoMinutesAgo, now, VISIBLE_CHECK_COOLDOWN_MS)).toBe(false);
  });

  it('allows automatic check once cooldown has elapsed', () => {
    const now = 1_700_000_000_000;
    const fiveMinutesAgo = now - VISIBLE_CHECK_COOLDOWN_MS;
    expect(shouldRunAutomaticUpdateCheck(fiveMinutesAgo, now, VISIBLE_CHECK_COOLDOWN_MS)).toBe(true);
  });

  it('rejects invalid non-finite timestamps or negative cooldowns', () => {
    expect(shouldRunAutomaticUpdateCheck(0, Number.NaN, 1000)).toBe(false);
    expect(shouldRunAutomaticUpdateCheck(0, 10_000, -1)).toBe(false);
    expect(shouldRunAutomaticUpdateCheck(0, 10_000, Number.POSITIVE_INFINITY)).toBe(false);
  });
});
