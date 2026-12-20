/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/ban-ts-comment */
import { visit, SKIP } from 'unist-util-visit';
import type { Plugin } from 'unified';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { STOPWORDS_BY_LANG, type SupportedLanguage } from './stopwords';
import { extractKeywords } from './nlp';

export interface Token {
  id: string;
  text: string;
  displayText: string;
  shouldObscure: boolean;
  isWhitespace: boolean;
  isHighlight?: boolean;
  highlightColor?: string;
}

export interface TokenizerSettings {
  autoObscureCapitals: boolean;
  autoObscureNumbers: boolean;
  autoObscureMinLength: number;
  blacklist: string[];
  noteLanguage?: string;
}

const PUNCTUATION_PREFIX_REGEX = /^[.,;:!?'"(){}«»“”‘’„…–—\-[\]*~_\\/]+/;
const PUNCTUATION_SUFFIX_REGEX = /[.,;:!?'"(){}«»“”‘’„…–—\-[\]*~_\\/]+$/;
// Copre elisioni italiane e francesi (es. l', dell', quest', quell', d')
const ELISION_REGEX = /^([a-zA-Z]{1,5}['’])(.+)$/u;

const SKIPPED_PARENT_TYPES = new Set([
  'code',
  'inlineCode',
  'math',
  'inlineMath',
  'link',
  'linkReference',
  'definition',
]);

// Protegge blocchi di codice e formule LaTeX prima di sostituire \[ e \] con i segnaposto
const PROTECTED_MARKDOWN_SEGMENTS = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g;

export function preprocessEscapedBrackets(content: string): string {
  if (!content || (!content.includes('\\[') && !content.includes('\\]'))) {
    return content;
  }
  return content
    .split(PROTECTED_MARKDOWN_SEGMENTS)
    .map((segment, idx) => {
      // Gli indici dispari sono i gruppi catturati (code/math) da NON alterare
      if (idx % 2 === 1) return segment;
      return segment.replace(/\\\[/g, '@@LBRACKET@@').replace(/\\\]/g, '@@RBRACKET@@');
    })
    .join('');
}

export function buildActiveStopwords(settings?: TokenizerSettings): Set<string> {
  const customBlacklist = settings?.blacklist?.map(w => w.toLowerCase()) || [];
  const lang = (settings?.noteLanguage as SupportedLanguage) || 'it';
  const baseStopwords = STOPWORDS_BY_LANG[lang] || STOPWORDS_BY_LANG['it'];
  return new Set([...baseStopwords, ...customBlacklist]);
}

export function tokenizeString(
  text: string,
  manualOn: boolean,
  autoOn: boolean,
  idCounterStart: number,
  settings?: TokenizerSettings,
  keywords?: Set<string>,
  idPrefix: string = '',
  weakWordsFilter?: Set<string>,
  precomputedStopwords?: Set<string>
): { tokens: Token[]; nextId: number } {
  const tokens: Token[] = [];
  const lang = (settings?.noteLanguage as SupportedLanguage) || 'it';
  const activeStopwords = precomputedStopwords || buildActiveStopwords(settings);
  const supportsElision = lang === 'it' || lang === 'fr';

  // Gestisce \[escaped\], [cloze], ==highlight=={colore}, spazi e parole anche adiacenti a elisioni/parentesi/virgolette
  const segmentRegex = /(\\\[[^\]]*\\\])|(\[[^\]]*\])|(==(?:(?!==).)+==(?:\{[a-zA-Z-]+\})?)|(\s+)|([^\s\[=\\]+|.)/g;
  let match: RegExpExecArray | null;
  let idCounter = idCounterStart;

  const hasWeakFilter = Boolean(weakWordsFilter && weakWordsFilter.size > 0);

  while ((match = segmentRegex.exec(text)) !== null) {
    const [, escapedBracketed, bracketed, highlighted, whitespace, word] = match;

    if (escapedBracketed !== undefined) {
      const innerText = escapedBracketed.slice(2, -2);
      const clean = `[${innerText}]`;
      tokens.push({
        id: `${idPrefix}t-${idCounter++}`,
        text: escapedBracketed,
        displayText: clean,
        shouldObscure: false,
        isWhitespace: false,
      });
    } else if (bracketed !== undefined) {
      const innerText = bracketed.slice(1, -1);
      const trimmed = innerText.trim();
      // Escludi solo checkbox markdown [ ], [x], [X]; consenti date/numeri [1789], [30], [28]
      const isCheckbox = trimmed === '' || trimmed === 'x' || trimmed === 'X';

      if (isCheckbox) {
        tokens.push({
          id: `${idPrefix}t-${idCounter++}`,
          text: bracketed,
          displayText: bracketed,
          shouldObscure: false,
          isWhitespace: false,
        });
      } else {
        const isObscured = manualOn && (!hasWeakFilter || weakWordsFilter!.has(trimmed.toLowerCase()));
        tokens.push({
          id: `${idPrefix}t-${idCounter++}`,
          text: bracketed,
          displayText: innerText,
          shouldObscure: isObscured,
          isWhitespace: false,
        });
      }
    } else if (highlighted !== undefined) {
      const matchColor = highlighted.match(/^==([\s\S]*?)==(?:\{([a-zA-Z-]+)\})?$/);
      const innerText = matchColor ? matchColor[1] : highlighted.slice(2, -2);
      const highlightColor = matchColor && matchColor[2] ? matchColor[2] : 'amber';
      tokens.push({
        id: `${idPrefix}t-${idCounter++}`,
        text: highlighted,
        displayText: innerText,
        shouldObscure: false,
        isWhitespace: false,
        isHighlight: true,
        highlightColor,
      });
    } else if (whitespace !== undefined) {
      tokens.push({
        id: `${idPrefix}ws-${idCounter++}`,
        text: whitespace,
        displayText: whitespace,
        shouldObscure: false,
        isWhitespace: true,
      });
    } else if (word !== undefined) {
      let isAutoTarget = false;
      const prefixMatch = word.match(PUNCTUATION_PREFIX_REGEX);
      const suffixMatch = word.match(PUNCTUATION_SUFFIX_REGEX);
      const rawPrefix = prefixMatch ? prefixMatch[0] : '';
      let cleanWord = rawPrefix.length === word.length
        ? ''
        : word.slice(rawPrefix.length, word.length - (suffixMatch ? suffixMatch[0].length : 0));
      const suffix = rawPrefix.length === word.length ? '' : (suffixMatch ? suffixMatch[0] : '');

      let prefix = rawPrefix;
      // Supporto elisione solo per italiano e francese (evita di spezzare John's / don't in inglese)
      const elisionMatch = supportsElision && cleanWord.length > 2 ? cleanWord.match(ELISION_REGEX) : null;
      if (elisionMatch) {
        prefix = rawPrefix + elisionMatch[1];
        cleanWord = elisionMatch[2];
      }

      if (autoOn && cleanWord.length > 0) {
        const lowerWord = cleanWord.toLowerCase();
        const hasNumbers = /\d/.test(cleanWord);
        const isStopword = activeStopwords.has(lowerWord);

        const checkNums = settings ? settings.autoObscureNumbers : true;

        if (checkNums && hasNumbers && !isStopword) isAutoTarget = true;

        if (keywords && (keywords.has(lowerWord) || (elisionMatch && keywords.has(elisionMatch[2].toLowerCase())))) {
          isAutoTarget = true;
        }
      }

      if (isAutoTarget) {
        const isObscured = !hasWeakFilter || weakWordsFilter!.has(cleanWord.toLowerCase());
        if (prefix) {
          tokens.push({ id: `${idPrefix}t-${idCounter++}`, text: prefix, displayText: prefix, shouldObscure: false, isWhitespace: false });
        }
        tokens.push({ id: `${idPrefix}t-${idCounter++}`, text: cleanWord, displayText: cleanWord, shouldObscure: isObscured, isWhitespace: false });
        if (suffix) {
          tokens.push({ id: `${idPrefix}t-${idCounter++}`, text: suffix, displayText: suffix, shouldObscure: false, isWhitespace: false });
        }
      } else {
        tokens.push({ id: `${idPrefix}t-${idCounter++}`, text: word, displayText: word, shouldObscure: false, isWhitespace: false });
      }
    }
  }

  return { tokens, nextId: idCounter };
}

export interface RemarkActiveRecallOptions {
  manualOn: boolean;
  autoOn: boolean;
  settings?: TokenizerSettings;
  keywords?: Set<string>;
  idPrefix?: string;
  weakWordsFilter?: Set<string>;
}

/**
 * Remark plugin per tokenizzare i nodi testuali del markdown
 * trasformandoli in elementi span con data attributes, che
 * poi react-markdown gestirà in modo personalizzato.
 */
export const remarkActiveRecall: Plugin<[RemarkActiveRecallOptions]> = (options) => {
  return (tree) => {
    let idCounter = 0;
    const activeStopwords = buildActiveStopwords(options.settings);

    // @ts-ignore: visita ai nodi testuali
    visit(tree, 'text', (node: any, index: number, parent: any) => {
      // Non oscurare il testo dentro codice, formule matematiche KaTeX e link Markdown
      if (parent && SKIPPED_PARENT_TYPES.has(parent.type)) {
        return;
      }

      const restoredValue = node.value.replace(/@@LBRACKET@@/g, '\\[').replace(/@@RBRACKET@@/g, '\\]');

      const result = tokenizeString(
        restoredValue,
        options.manualOn,
        options.autoOn,
        idCounter,
        options.settings,
        options.keywords,
        options.idPrefix || '',
        options.weakWordsFilter,
        activeStopwords
      );

      idCounter = result.nextId;
      const tokens = result.tokens;

      const newNodes = tokens.map(t => {
        if (t.shouldObscure || t.isHighlight) {
          return {
            type: 'element',
            data: {
              hName: 'span',
              hProperties: {
                className: 'active-recall-token',
                'data-id': t.id,
                'data-obscure': t.shouldObscure ? 'true' : 'false',
                'data-highlight': t.isHighlight ? 'true' : 'false',
                'data-highlight-color': t.highlightColor || '',
                'data-text': t.displayText,
              },
            },
            children: [{ type: 'text', value: t.displayText }],
          };
        }
        // Emette displayText così \[nota\] mostra [nota] e i cloze inattivi non mostrano le quadre grezze
        return { type: 'text', value: t.displayText };
      });

      if (parent && typeof index === 'number') {
        parent.children.splice(index, 1, ...newNodes);
        return [SKIP, index + newNodes.length] as const;
      }
    });
  };
};

export const remarkRestoreBrackets: Plugin<[]> = () => {
  return (tree) => {
    visit(tree, (node: any) => {
      if (node && typeof node.value === 'string' && (node.value.includes('@@LBRACKET@@') || node.value.includes('@@RBRACKET@@'))) {
        if (node.type === 'code' || node.type === 'inlineCode' || node.type === 'math' || node.type === 'inlineMath') {
          node.value = node.value.replace(/@@LBRACKET@@/g, '\\[').replace(/@@RBRACKET@@/g, '\\]');
        } else {
          node.value = node.value.replace(/@@LBRACKET@@/g, '[').replace(/@@RBRACKET@@/g, ']');
        }
      }
    });
  };
};

export function extractTokensFromMarkdown(
  content: string,
  manualOn: boolean,
  autoOn: boolean,
  settings?: TokenizerSettings,
  idPrefix: string = '',
  precomputedKeywords?: Set<string>,
  weakWordsFilter?: Set<string>
): Token[] {
  const preprocessed = preprocessEscapedBrackets(content);
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(preprocessed);
  let idCounter = 0;
  const allTokens: Token[] = [];

  const keywords = precomputedKeywords || (autoOn ? extractKeywords(content, settings) : new Set<string>());
  const activeStopwords = buildActiveStopwords(settings);

  // @ts-ignore
  visit(tree, 'text', (node: any, _index: number, parent: any) => {
    if (parent && SKIPPED_PARENT_TYPES.has(parent.type)) {
      return;
    }
    const restoredValue = node.value.replace(/@@LBRACKET@@/g, '\\[').replace(/@@RBRACKET@@/g, '\\]');

    const result = tokenizeString(
      restoredValue,
      manualOn,
      autoOn,
      idCounter,
      settings,
      keywords,
      idPrefix,
      weakWordsFilter,
      activeStopwords
    );
    idCounter = result.nextId;
    allTokens.push(...result.tokens);
  });

  return allTokens;
}
