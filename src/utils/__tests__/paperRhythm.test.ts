import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { PAPER_METRICS } from '@/types/paper';

const ROOT = process.cwd();

describe('Digital Paper Vertical Rhythm Contract', () => {
  const scales = ['small', 'medium', 'large'] as const;

  it('definisce metriche positive e coerenti per small, medium e large', () => {
    for (const scale of scales) {
      const metric = PAPER_METRICS[scale];
      expect(metric).toBeDefined();
      expect(metric.pitch).toBeGreaterThan(0);
      expect(metric.fontSize).toBeGreaterThan(0);
      expect(metric.topPadding).toBeGreaterThan(0);
    }
  });

  it('sincronizza --paper-pitch in src/app/globals.css con PAPER_METRICS', () => {
    const css = fs.readFileSync(path.join(ROOT, 'src/app/globals.css'), 'utf8');

    for (const scale of scales) {
      const expectedPitch = PAPER_METRICS[scale].pitch;
      const regex = new RegExp(`\\.paper-(?:grid|lines)-${scale}\\s*\\{[^}]*--paper-pitch:\\s*${expectedPitch}px`, 's');
      expect(regex.test(css)).toBe(true);
    }

    const requiredRules = [
      '.paper-grid .paper-ruled-content',
      '.paper-lines .paper-ruled-content',
      '.markdown-paragraph',
      'line-height: inherit !important',
      'margin-bottom: var(--paper-pitch) !important',
      'line-height: var(--paper-pitch) !important',
      'margin-top: var(--paper-pitch) !important',
      'margin-bottom: 0 !important',
    ];
    for (const rule of requiredRules) {
      expect(css).toContain(rule);
    }
  });

  it('verifica il contratto Vertical Rhythm in EditorView, MarkdownRenderer e useEditorStudy', () => {
    const editorView = fs.readFileSync(path.join(ROOT, 'src/components/views/EditorView.tsx'), 'utf8');
    expect(editorView).toContain('id="study-content-container"');
    expect(editorView).toContain('pb-48 min-h-[300px]');

    const mdRenderer = fs.readFileSync(path.join(ROOT, 'src/components/MarkdownRenderer.tsx'), 'utf8');
    expect(mdRenderer).toContain('markdown-paragraph');
    expect(mdRenderer).toContain('paper-ruled-content');

    const studyHook = fs.readFileSync(path.join(ROOT, 'src/components/editor/hooks/useEditorStudy.tsx'), 'utf8');
    expect(studyHook).toContain('isRuled');
  });

  it('mantiene zero derive di pixel su una simulazione di 400 blocchi misti per ogni scala', () => {
    for (const scale of scales) {
      const pitch = PAPER_METRICS[scale].pitch;
      const topPadding = PAPER_METRICS[scale].topPadding;
      let currentY = topPadding;

      const blocks = [
        { lines: 1, mt: pitch, mb: 0 },
        { lines: 3, mt: 0, mb: pitch },
        { lines: 1, mt: 0, mb: pitch },
        { lines: 1, mt: pitch, mb: 0 },
        { lines: 4, mt: 0, mb: pitch },
        { lines: 1, mt: pitch, mb: 0 },
        { lines: 2, mt: 0, mb: pitch },
        { lines: 2, mt: pitch, mb: pitch },
      ];

      let prevMb = 0;
      for (let i = 0; i < 50; i++) {
        for (const block of blocks) {
          const effectiveMt = i === 0 && block === blocks[0] ? 0 : Math.max(prevMb, block.mt);
          currentY += effectiveMt;
          for (let l = 0; l < block.lines; l++) {
            const relativeY = currentY + l * pitch - topPadding;
            expect(relativeY % pitch).toBe(0);
          }
          currentY += block.lines * pitch;
          prevMb = block.mb;
        }
      }
    }
  });
});
