import { describe, it, expect } from 'vitest';
import {
  clampDesktopZoom,
  getNextZoomLevel,
  classifyDesktopShortcut,
  MIN_DESKTOP_ZOOM,
  MAX_DESKTOP_ZOOM,
  DEFAULT_DESKTOP_ZOOM,
} from '@/utils/desktopControls';

function makeEvent(overrides: Partial<Parameters<typeof classifyDesktopShortcut>[0]> = {}) {
  return {
    key: '',
    code: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...overrides,
  };
}

describe('desktopControls — Zoom & Fullscreen', () => {
  it('limita e arrotonda correttamente lo zoom', () => {
    expect(clampDesktopZoom(0.2)).toBe(MIN_DESKTOP_ZOOM);
    expect(clampDesktopZoom(3.5)).toBe(MAX_DESKTOP_ZOOM);
    expect(clampDesktopZoom(1.1500000000000001)).toBe(1.2);
    expect(clampDesktopZoom(Number.NaN)).toBe(DEFAULT_DESKTOP_ZOOM);
  });

  it('calcola correttamente in/out/reset rispettando i limiti', () => {
    expect(getNextZoomLevel(1.0, 'in')).toBe(1.1);
    expect(getNextZoomLevel(1.0, 'out')).toBe(0.9);
    expect(getNextZoomLevel(1.4, 'reset')).toBe(1.0);
    expect(getNextZoomLevel(MAX_DESKTOP_ZOOM, 'in')).toBe(MAX_DESKTOP_ZOOM);
    expect(getNextZoomLevel(MIN_DESKTOP_ZOOM, 'out')).toBe(MIN_DESKTOP_ZOOM);
  });

  it('riconosce Ctrl/Cmd +, -, 0 e tastierino numerico', () => {
    expect(classifyDesktopShortcut(makeEvent({ key: '+', ctrlKey: true }))).toBe('in');
    expect(classifyDesktopShortcut(makeEvent({ key: '=', ctrlKey: true }))).toBe('in');
    expect(classifyDesktopShortcut(makeEvent({ key: '+', code: 'NumpadAdd', metaKey: true }))).toBe('in');
    expect(classifyDesktopShortcut(makeEvent({ key: '-', ctrlKey: true }))).toBe('out');
    expect(classifyDesktopShortcut(makeEvent({ key: '-', code: 'NumpadSubtract', ctrlKey: true }))).toBe('out');
    expect(classifyDesktopShortcut(makeEvent({ key: '0', ctrlKey: true }))).toBe('reset');
    expect(classifyDesktopShortcut(makeEvent({ key: '0', code: 'Numpad0', metaKey: true }))).toBe('reset');
  });

  it('riconosce F11 senza modificatori per il toggle fullscreen', () => {
    expect(classifyDesktopShortcut(makeEvent({ key: 'F11' }))).toBe('toggle-fullscreen');
    expect(classifyDesktopShortcut(makeEvent({ key: 'F11', ctrlKey: true }))).toBeNull();
    expect(classifyDesktopShortcut(makeEvent({ key: 'F11', altKey: true }))).toBeNull();
  });

  it('non intercetta mai AltGr (tastiera italiana per parentesi quadre [ e ])', () => {
    expect(classifyDesktopShortcut(makeEvent({ key: ']', ctrlKey: true, altKey: true }))).toBeNull();
    expect(classifyDesktopShortcut(makeEvent({ key: '+', ctrlKey: true, altKey: true }))).toBeNull();
    expect(
      classifyDesktopShortcut(
        makeEvent({
          key: '+',
          ctrlKey: true,
          getModifierState: (k) => k === 'AltGraph',
        })
      )
    ).toBeNull();
  });
});
