/**
 * Utility per il parsing, validazione e sanitizzazione di file durante l'importazione.
 * Supporta backup JSON completi (.json, .memo), array di note, note singole e documenti Markdown/TXT (.md, .txt).
 */

import { sanitizeSrsData, type SRSData } from './srsUtils';

export interface ImportedNotePayload {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt: number;
  isPinned?: boolean;
  tags?: string[];
  srs?: SRSData;
  summary?: string;
  color?: string;
  deletedAt?: number;
  studyStats?: {
    knows: number;
    dontKnows: number;
    weakWords?: string[];
  };
}

export interface ParsedImportResult {
  type: 'backup_json' | 'text_note' | 'invalid';
  jsonData?: string;
  noteData?: {
    title: string;
    content: string;
  };
  errorMessage?: string;
}

/** Dimensione massima consentita per file di import (25 MB) */
export const MAX_IMPORT_FILE_SIZE = 25 * 1024 * 1024;

/**
 * Sanitizza difensivamente qualsiasi oggetto sconosciuto trasformandolo in una nota sicura.
 * Protegge da injection di tipi anomali, crash su tags.map() o srs corrotti.
 */
export function sanitizeImportedNote(raw: unknown, defaultCategory = ''): ImportedNotePayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;

  const n = raw as Record<string, unknown>;

  // Ricava titolo grezzo
  const rawTitle = typeof n.title === 'string' && n.title.trim()
    ? n.title.trim()
    : (typeof n.name === 'string' && n.name.trim() ? n.name.trim() : '');

  // Ricava contenuto grezzo
  let rawContent = '';
  if (typeof n.content === 'string') {
    rawContent = n.content;
  } else if (typeof n.body === 'string') {
    rawContent = n.body;
  } else if (typeof n.text === 'string') {
    rawContent = n.text;
  }

  // Se mancano sia titolo che contenuto nel payload originale, l'oggetto NON è una nota
  if (!rawTitle && !rawContent) return null;

  const title = rawTitle || 'Appunto importato';
  const content = rawContent;

  // Ricava ID valido (controlla Number.isFinite per ID numerici)
  let id = '';
  if (typeof n.id === 'string' && n.id.trim()) {
    id = n.id.trim();
  } else if (typeof n.id === 'number' && Number.isFinite(n.id)) {
    id = `note_${n.id}`;
  } else {
    id = `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }

  // Categoria valida
  const category = (typeof n.category === 'string' && n.category.trim())
    ? n.category.trim()
    : defaultCategory;

  // Data aggiornamento (supporta timestamp numerico o stringa ISO)
  let updatedAt = Date.now();
  if (typeof n.updatedAt === 'number' && Number.isFinite(n.updatedAt)) {
    updatedAt = n.updatedAt;
  } else if (typeof n.updatedAt === 'string') {
    const parsedTime = Date.parse(n.updatedAt);
    if (!Number.isNaN(parsedTime)) updatedAt = parsedTime;
  } else if (typeof n.date === 'string') {
    const parsedTime = Date.parse(n.date);
    if (!Number.isNaN(parsedTime)) updatedAt = parsedTime;
  }

  // Tags: garantisce sempre un array di stringhe pulite
  let safeTags: string[] | undefined = undefined;
  if (Array.isArray(n.tags)) {
    const tagsSet = new Set<string>();
    for (const item of n.tags) {
      if (typeof item === 'string' && item.trim()) {
        tagsSet.add(item.trim());
      }
    }
    safeTags = Array.from(tagsSet);
  } else if (typeof n.tags === 'string' && n.tags.trim()) {
    const tagsSet = new Set<string>();
    for (const item of n.tags.split(',')) {
      if (item.trim()) {
        tagsSet.add(item.trim());
      }
    }
    safeTags = Array.from(tagsSet);
  }

  // SRS Data sanitizzato (esclude Array)
  let safeSrs: SRSData | undefined = undefined;
  if (n.srs && typeof n.srs === 'object' && !Array.isArray(n.srs)) {
    safeSrs = sanitizeSrsData(n.srs as Partial<SRSData>, updatedAt);
  }

  // Pin & Deleted
  const isPinned = Boolean(n.isPinned);
  const deletedAt = (typeof n.deletedAt === 'number' && Number.isFinite(n.deletedAt))
    ? n.deletedAt
    : undefined;

  const summary = (typeof n.summary === 'string' && n.summary.trim())
    ? n.summary.trim()
    : undefined;

  const color = (typeof n.color === 'string' && n.color.trim())
    ? n.color.trim()
    : undefined;

  // Study stats (esclude Array)
  let safeStudyStats: { knows: number; dontKnows: number; weakWords?: string[] } | undefined = undefined;
  if (n.studyStats && typeof n.studyStats === 'object' && !Array.isArray(n.studyStats)) {
    const s = n.studyStats as Record<string, unknown>;
    const knows = typeof s.knows === 'number' && Number.isFinite(s.knows) ? Math.max(0, Math.floor(s.knows)) : 0;
    const dontKnows = typeof s.dontKnows === 'number' && Number.isFinite(s.dontKnows) ? Math.max(0, Math.floor(s.dontKnows)) : 0;
    const weakWords = Array.isArray(s.weakWords)
      ? s.weakWords.filter((w): w is string => typeof w === 'string' && Boolean(w.trim())).map(w => w.trim().toLowerCase())
      : undefined;
    if (knows > 0 || dontKnows > 0 || (weakWords && weakWords.length > 0)) {
      safeStudyStats = { knows, dontKnows, weakWords };
    }
  }

  return {
    id,
    title,
    content,
    category,
    updatedAt,
    isPinned: isPinned || undefined,
    tags: safeTags,
    srs: safeSrs,
    summary,
    color,
    deletedAt,
    studyStats: safeStudyStats,
  };
}

/**
 * Analizza il testo grezzo di un file importato (.json, .memo, .md, .txt) e ne determina il formato.
 */
export function parseImportedFileContent(rawText: string, filename: string): ParsedImportResult {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return { type: 'invalid', errorMessage: 'Il file è vuoto.' };
  }

  const isExplicitJsonFile = /\.(json|memo)$/i.test(filename.trim());

  // 1. Prova a verificare se è un file JSON
  if (isExplicitJsonFile || (trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const parsed = JSON.parse(trimmed);

      // Caso 1: Backup standard Memo Male ({ app: 'memo_male', notes: [...] })
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (parsed.app === 'memo_male' || Array.isArray(parsed.notes)) {
          return {
            type: 'backup_json',
            jsonData: trimmed,
          };
        }

        // Caso 2: Singolo oggetto nota JSON (supporta alias title/name, content/body/text)
        if (
          typeof parsed.title === 'string' ||
          typeof parsed.name === 'string' ||
          typeof parsed.content === 'string' ||
          typeof parsed.body === 'string' ||
          typeof parsed.text === 'string'
        ) {
          const wrapper = {
            app: 'memo_male',
            version: 1,
            exportedAt: Date.now(),
            notes: [parsed],
          };
          return {
            type: 'backup_json',
            jsonData: JSON.stringify(wrapper),
          };
        }
      }

      // Caso 3: Array diretto di note JSON ([ { title: '...', ... }, ... ])
      if (Array.isArray(parsed)) {
        const wrapper = {
          app: 'memo_male',
          version: 1,
          exportedAt: Date.now(),
          notes: parsed,
        };
        return {
          type: 'backup_json',
          jsonData: JSON.stringify(wrapper),
        };
      }

      if (isExplicitJsonFile) {
        return {
          type: 'invalid',
          errorMessage: 'Il file JSON non contiene un backup o un appunto Memo Male valido.',
        };
      }
    } catch {
      if (isExplicitJsonFile) {
        return {
          type: 'invalid',
          errorMessage: 'File backup JSON non valido o corrotto.',
        };
      }
      // Non è un JSON valido e non ha estensione .json/.memo: prosegui come file di testo/markdown
    }
  }

  // 2. Tratta come file Markdown o Testo semplice (ignorando "# " dentro blocchi di codice fenced)
  const lines = trimmed.split('\n');
  let title = '';
  let content = trimmed;
  let inCodeFence = false;
  let fenceChar = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const fenceMatch = line.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const ch = fenceMatch[1][0];
      if (!inCodeFence) {
        inCodeFence = true;
        fenceChar = ch;
      } else if (ch === fenceChar) {
        inCodeFence = false;
        fenceChar = '';
      }
      continue;
    }

    if (!inCodeFence && line.startsWith('# ')) {
      title = line.replace(/^#\s+/, '').trim();
      if (i === 0) {
        content = lines.slice(1).join('\n').trim();
      }
      break;
    }
  }

  if (!title) {
    title = filename
      .replace(/\.[^/.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (!title) title = 'Appunto importato';
  }

  return {
    type: 'text_note',
    noteData: {
      title,
      content: content || trimmed,
    },
  };
}
