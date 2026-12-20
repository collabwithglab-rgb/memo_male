import { describe, it, expect } from 'vitest';
import { parseImportedFileContent, sanitizeImportedNote } from '../fileImportUtils';

describe('fileImportUtils — Import & Sanitization', () => {
  it('rifiuta file .json e .memo corrotti invece di importarli come testo grezzo', () => {
    const badJson = parseImportedFileContent('{ "notes": [ broken json', 'backup.json');
    expect(badJson.type).toBe('invalid');
    expect(badJson.errorMessage).toBeTruthy();

    const badMemo = parseImportedFileContent('not valid json at all', 'export.memo');
    expect(badMemo.type).toBe('invalid');
    expect(badMemo.errorMessage).toBeTruthy();
  });

  it('accetta un backup JSON valido anche con notes: [] (ripristino categorie/impostazioni)', () => {
    const emptyBackup = JSON.stringify({
      app: 'memo_male',
      version: '0.9.9',
      notes: [],
      categories: [{ id: 'cat_1', name: 'Fisica', color: 'blue', icon: 'Atom' }],
      settings: { accentColor: 'emerald' },
    });
    const parsed = parseImportedFileContent(emptyBackup, 'backup.json');
    expect(parsed.type).toBe('backup_json');
    expect(parsed.jsonData).toBeTruthy();
  });

  it('ignora i commenti # dentro blocchi di codice fenced quando estrae il titolo .md', () => {
    const md = [
      '```bash',
      '# Questo è un commento bash, NON il titolo!',
      'echo "hello"',
      '```',
      '',
      '# Titolo Reale della Nota',
      'Contenuto vero.',
    ].join('\n');

    const parsed = parseImportedFileContent(md, 'fallback.md');
    expect(parsed.type).toBe('text_note');
    expect(parsed.noteData?.title).toBe('Titolo Reale della Nota');
  });

  it('sanitizza alias (name/body/text), scarta array in srs/studyStats e gestisce ID Infinity/NaN', () => {
    const clean = sanitizeImportedNote(
      {
        id: Number.POSITIVE_INFINITY,
        name: 'Appunto Alias',
        body: 'Testo dal campo body',
        srs: ['corrotto'],
        studyStats: ['corrotto'],
      },
      'cat_default'
    );

    expect(clean).not.toBeNull();
    expect(clean!.title).toBe('Appunto Alias');
    expect(clean!.content).toBe('Testo dal campo body');
    expect(clean!.id).not.toContain('Infinity');
    expect(clean!.category).toBe('cat_default');
    expect(clean!.srs).toBeUndefined();
    expect(clean!.studyStats).toBeUndefined();
  });
});
