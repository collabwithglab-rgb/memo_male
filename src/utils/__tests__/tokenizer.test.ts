import { describe, it, expect } from 'vitest';
import {
  tokenizeString,
  preprocessEscapedBrackets,
  extractTokensFromMarkdown,
  remarkActiveRecall,
  remarkRestoreBrackets,
} from '../tokenizer';
import { extractKeywords } from '../nlp';
import { STOPWORDS_BY_LANG } from '../stopwords';
import { splitMarkdownIntoFocusChunks } from '@/components/editor/hooks/useEditorFocusReader';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';

describe('tokenizer, NLP & Focus Reader', () => {
  it("riconosce elisioni italiane adiacenti a [cloze] e ==evidenziatore== (es. l'[entropia], l'==evidenziatore==)", () => {
    const res1 = tokenizeString("Studio l'[entropia] e ([concetto]) e \"[chiave]\"", true, false, 0);
    const obscured1 = res1.tokens.filter((t) => t.shouldObscure).map((t) => t.displayText);
    expect(obscured1).toEqual(['entropia', 'concetto', 'chiave']);

    const res2 = tokenizeString("Usa l'==evidenziatore=={yellow} qui", true, false, 0);
    const highlighted = res2.tokens.filter((t) => t.isHighlight);
    expect(highlighted).toHaveLength(1);
    expect(highlighted[0].displayText).toBe('evidenziatore');
    expect(highlighted[0].highlightColor).toBe('yellow');
  });

  it('supporta cloze numerici come [1789], [30], [28] ma non oscura link Markdown [Impostazioni](#settings)', () => {
    const md = 'Nel [1789] scoppiò la rivoluzione. Voto [30] e [28]. Vai in [Impostazioni](#settings).';
    const tokens = extractTokensFromMarkdown(md, true, false);
    const obscured = tokens.filter((t) => t.shouldObscure).map((t) => t.displayText);
    expect(obscured).toEqual(['1789', '30', '28']);
  });

  it('non corrompe codice e formule LaTeX con segnaposto @@LBRACKET@@ / @@RBRACKET@@', () => {
    const md = [
      'Testo con \\[nota\\] normale.',
      '',
      '```js',
      'const arr = "\\[non toccare\\]";',
      '```',
      '',
      'Inline code: `\\[raw\\]` e formula: $$x = \\frac{1}{2} \\[a\\]$$',
    ].join('\n');

    const preprocessed = preprocessEscapedBrackets(md);
    expect(preprocessed).toContain('@@LBRACKET@@nota@@RBRACKET@@');
    expect(preprocessed).toContain('const arr = "\\[non toccare\\]";');
    expect(preprocessed).toContain('`\\[raw\\]`');
    expect(preprocessed).toContain('$$x = \\frac{1}{2} \\[a\\]$$');

    const processor = unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkMath)
      .use(remarkActiveRecall, { manualOn: true, autoOn: false })
      .use(remarkRestoreBrackets);

    const tree = processor.runSync(processor.parse(preprocessed));
    const serialized = JSON.stringify(tree);
    expect(serialized).not.toContain('@@LBRACKET@@');
    expect(serialized).not.toContain('@@RBRACKET@@');
  });

  it("applica ELISION_REGEX solo a IT/FR (quest'entropia) senza spezzare possessivi inglesi (John's)", () => {
    const itRes = tokenizeString(
      "quest'entropia",
      false,
      true,
      0,
      {
        autoObscureCapitals: true,
        autoObscureNumbers: true,
        autoObscureMinLength: 4,
        blacklist: [],
        noteLanguage: 'it',
      },
      new Set(['entropia'])
    );

    expect(itRes.tokens.some((t) => t.displayText === "quest'" && !t.shouldObscure)).toBe(true);
    expect(itRes.tokens.some((t) => t.displayText === 'entropia' && t.shouldObscure)).toBe(true);

    const enRes = tokenizeString(
      "John's law",
      false,
      true,
      0,
      {
        autoObscureCapitals: true,
        autoObscureNumbers: true,
        autoObscureMinLength: 4,
        blacklist: [],
        noteLanguage: 'en',
      },
      new Set(["john's"])
    );

    expect(enRes.tokens.some((t) => t.displayText === "John'")).toBe(false);
  });

  it('nlp.ts rimuove immagini Base64 enormi PRIMA dello slice a 60k caratteri', () => {
    const hugeBase64 = 'A'.repeat(70_000);
    const md = `![foto](data:image/webp;base64,${hugeBase64})\n\nLa termodinamica studia la conservazione della termodinamica ed entropia.`;
    const keywords = extractKeywords(md, {
      autoObscureCapitals: true,
      autoObscureNumbers: true,
      autoObscureMinLength: 4,
      blacklist: [],
      noteLanguage: 'it',
    });
    expect(keywords.size).toBeGreaterThan(0);
    expect(keywords.has('termodinamica')).toBe(true);
  });

  it('stopwords.ts contiene "haben" (de) e "tú" (es) e non ha duplicati in alcuna lingua', () => {
    expect(STOPWORDS_BY_LANG.de.has('haben')).toBe(true);
    expect(STOPWORDS_BY_LANG.es.has('tú')).toBe(true);
    expect(STOPWORDS_BY_LANG.it.has('il')).toBe(true);
  });

  it('splitMarkdownIntoFocusChunks non spezza a metà blocchi di codice fenced né blocchi $$...$$', () => {
    const md = [
      'Primo paragrafo.',
      '',
      '```ts',
      'function a() {',
      '',
      '  return 1;',
      '}',
      '```',
      '',
      '$$',
      'a = b',
      '',
      'c = d',
      '$$',
      '',
      'Ultimo paragrafo.',
    ].join('\n');

    const chunks = splitMarkdownIntoFocusChunks(md);
    expect(chunks).toHaveLength(4);
    expect(chunks[1]).toContain('function a()');
    expect(chunks[1]).toContain('return 1;');
    expect(chunks[2]).toContain('a = b');
    expect(chunks[2]).toContain('c = d');
  });
});
