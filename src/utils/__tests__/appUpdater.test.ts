import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  info: vi.fn(),
  error: vi.fn(),
  loading: vi.fn(),
  default: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: Object.assign(toastMock.default, {
    success: toastMock.success,
    info: toastMock.info,
    error: toastMock.error,
    loading: toastMock.loading,
  }),
}));

import {
  shouldRunAutomaticUpdateCheck,
  VISIBLE_CHECK_COOLDOWN_MS,
  getAppUpdateSnapshot,
  formatUpdateNotesPreview,
  checkForAppUpdates,
  registerSwRegistration,
  __resetAppUpdaterForTests,
} from '@/utils/appUpdater';
import { getAppRuntimeLabel, isTauriRuntime, isMacDesktop } from '@/utils/runtimeEnv';

describe('runtimeEnv', () => {
  it('returns readable Italian labels for each runtime kind', () => {
    expect(getAppRuntimeLabel('desktop-tauri')).toBe('App Desktop');
    expect(getAppRuntimeLabel('pwa-standalone')).toBe('App installata (PWA)');
    expect(getAppRuntimeLabel('web')).toBe('Browser Web');
  });

  it('returns false for isTauriRuntime in Node test environment', () => {
    expect(isTauriRuntime()).toBe(false);
  });

  it('returns false for isMacDesktop in Node test environment', () => {
    expect(isMacDesktop()).toBe(false);
  });
});

describe('formatUpdateNotesPreview', () => {
  it('returns null for empty or whitespace-only release notes', () => {
    expect(formatUpdateNotesPreview(null)).toBeNull();
    expect(formatUpdateNotesPreview(undefined)).toBeNull();
    expect(formatUpdateNotesPreview('   \n  ')).toBeNull();
  });

  it('strips markdown heading/bullet prefixes from the first non-empty line', () => {
    expect(formatUpdateNotesPreview('\n## Release v1.0.1\n- Fix title bar')).toBe('Release v1.0.1');
    expect(formatUpdateNotesPreview('- Barra sottile desktop')).toBe('Barra sottile desktop');
  });

  it('truncates long lines cleanly with ellipsis', () => {
    const longLine = 'A'.repeat(150);
    const preview = formatUpdateNotesPreview(longLine, 40);
    expect(preview).toHaveLength(40);
    expect(preview?.endsWith('…')).toBe(true);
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
    expect(snap.availableNotes).toBeNull();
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

describe('checkForAppUpdates manual escalation during inFlightCheck', () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;

  beforeEach(() => {
    __resetAppUpdaterForTests();
    vi.clearAllMocks();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
    Object.defineProperty(globalThis, 'navigator', { value: originalNavigator, configurable: true });
  });

  it('shows manual feedback when a manual check joins an in-flight automatic check', async () => {
    let resolveUpdate!: () => void;
    const updatePromise = new Promise<void>((resolve) => {
      resolveUpdate = resolve;
    });
    const fakeReg = {
      waiting: null,
      installing: null,
      update: vi.fn(() => updatePromise),
    } as unknown as ServiceWorkerRegistration;

    Object.defineProperty(globalThis, 'window', { value: {}, configurable: true });
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true, serviceWorker: { controller: {} } },
      configurable: true,
    });
    registerSwRegistration(fakeReg);

    const autoCheck = checkForAppUpdates({ manual: false });
    const manualCheck = checkForAppUpdates({ manual: true });

    resolveUpdate();
    const [autoRes, manualRes] = await Promise.all([autoCheck, manualCheck]);

    expect(autoRes).toBe('up-to-date');
    expect(manualRes).toBe('up-to-date');
    expect(fakeReg.update).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledTimes(1);
  });
});
