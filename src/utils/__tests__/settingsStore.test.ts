import { describe, it, expect, beforeEach } from 'vitest';
import { useSettingsStore } from '@/store/settingsStore';

describe('settingsStore — importSettings & XP/Streak', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('preserva i campi nullable (lastStudyDate, dailyXpDate, lastBackupDate, dismissedBackupReminderUntil) in importSettings', () => {
    const store = useSettingsStore.getState();

    store.importSettings({
      lastStudyDate: '2026-05-14',
      dailyXpDate: '2026-05-14',
      lastBackupDate: 1778750000000,
      dismissedBackupReminderUntil: 1779000000000,
      currentStreak: 7,
      bestStreak: 12,
      globalXp: 1250,
      dailyXp: 120,
      accentColor: 'emerald',
    });

    const after = useSettingsStore.getState();
    expect(after.lastStudyDate).toBe('2026-05-14');
    expect(after.dailyXpDate).toBe('2026-05-14');
    expect(after.lastBackupDate).toBe(1778750000000);
    expect(after.dismissedBackupReminderUntil).toBe(1779000000000);
    expect(after.currentStreak).toBe(7);
    expect(after.bestStreak).toBe(12);
    expect(after.accentColor).toBe('emerald');

    // Anche il reset esplicito a null deve essere rispettato
    store.importSettings({
      lastStudyDate: null,
      lastBackupDate: null,
    });
    expect(useSettingsStore.getState().lastStudyDate).toBeNull();
    expect(useSettingsStore.getState().lastBackupDate).toBeNull();
  });

  it('rifiuta badgeConfig: null, blacklist corrotta e valori enum non validi', () => {
    const initialBadge = { ...useSettingsStore.getState().badgeConfig };

    useSettingsStore.getState().importSettings({
      // @ts-expect-error test input malevolo a runtime
      badgeConfig: null,
      // @ts-expect-error test input malevolo a runtime
      blacklist: ['valida', 123, null],
      // @ts-expect-error test input malevolo a runtime
      accentColor: 'neon_invalid',
      // @ts-expect-error test input malevolo a runtime
      fontSize: 'enorme',
    });

    const state = useSettingsStore.getState();
    expect(state.badgeConfig).toEqual(initialBadge);
    expect(state.blacklist).toEqual([]);
    expect(state.accentColor).toBe('blue');
    expect(state.fontSize).toBe('medium');
  });

  it('applica correttamente il cap giornaliero da 500 XP e aggiorna lo Streak a >= 50 XP', () => {
    useSettingsStore.getState().addXp(30);
    expect(useSettingsStore.getState().dailyXp).toBe(30);
    expect(useSettingsStore.getState().globalXp).toBe(30);
    expect(useSettingsStore.getState().currentStreak).toBe(0);

    useSettingsStore.getState().addXp(25);
    expect(useSettingsStore.getState().dailyXp).toBe(55);
    expect(useSettingsStore.getState().globalXp).toBe(55);
    expect(useSettingsStore.getState().currentStreak).toBe(1);

    // Superamento del cap 500 XP giornaliero
    useSettingsStore.getState().addXp(600);
    expect(useSettingsStore.getState().dailyXp).toBe(500);
    expect(useSettingsStore.getState().globalXp).toBe(500);

    // Ulteriori XP nello stesso giorno vengono bloccati dal cap
    useSettingsStore.getState().addXp(10);
    expect(useSettingsStore.getState().dailyXp).toBe(500);
    expect(useSettingsStore.getState().globalXp).toBe(500);
  });
});
