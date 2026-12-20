import type React from 'react';

export type PaperType = 'grid' | 'lines' | 'blank';
export type PaperScale = 'small' | 'medium' | 'large';
export type PaperTone = 'natural' | 'sepia';
export type PaperContrast = 'subtle' | 'standard' | 'bold';

export interface PaperMetrics {
  pitch: number;              // Altezza riga / quadretto in pixel e line-height
  fontSize: number;           // Font size ideale calibrato sul pitch
  topPadding: number;         // Safe area superiore (riga 1 vuota + appoggio riga 2)
  horizontalPadding: number;  // Safe area orizzontale simmetrica (colonna 1 vuota)
  label: string;              // Etichetta rapida
  detail: string;             // Dettaglio reale (mm / tipo quaderno)
}

export const PAPER_METRICS: Record<PaperScale, PaperMetrics> = {
  small: {
    pitch: 24,
    fontSize: 14.5,
    topPadding: 31,
    horizontalPadding: 24,
    label: 'Piccolo',
    detail: '4mm (compatto)',
  },
  medium: {
    pitch: 30,
    fontSize: 17.5,
    topPadding: 39,
    horizontalPadding: 30,
    label: 'Intermedio',
    detail: '5mm (standard)',
  },
  large: {
    pitch: 38,
    fontSize: 21,
    topPadding: 50,
    horizontalPadding: 38,
    label: 'Grande',
    detail: '10mm (ampio)',
  },
};

/**
 * Restituisce la classe CSS corretta per il foglio selezionato
 */
export function getPaperClassName(
  type: PaperType,
  scale: PaperScale = 'medium',
  contrast: PaperContrast = 'standard',
  tone: PaperTone = 'natural'
): string {
  const contrastClass = `paper-contrast-${contrast}`;
  const toneClass = `paper-tone-${tone}`;
  if (type === 'blank') return `paper-blank ${contrastClass} ${toneClass}`;
  if (type === 'grid') return `paper-grid paper-grid-${scale} ${contrastClass} ${toneClass}`;
  if (type === 'lines') return `paper-lines paper-lines-${scale} ${contrastClass} ${toneClass}`;
  return `${contrastClass} ${toneClass}`;
}

/**
 * Restituisce gli stili in-line tipografici per forzare l'incastro perfetto tra testo e riga/quadretto
 */
export function getPaperTypographyStyles(type: PaperType, scale: PaperScale = 'medium'): React.CSSProperties {
  if (type === 'blank') {
    return {};
  }

  const metrics = PAPER_METRICS[scale] || PAPER_METRICS.medium;
  return {
    lineHeight: `${metrics.pitch}px`,
    fontSize: `${metrics.fontSize}px`,
    paddingTop: `${metrics.topPadding}px`,
    paddingLeft: `${metrics.horizontalPadding}px`,
    paddingRight: `${metrics.horizontalPadding}px`,
  };
}
