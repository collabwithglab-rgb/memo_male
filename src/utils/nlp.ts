import type { TokenizerSettings } from './tokenizer';
import { STOPWORDS_BY_LANG, type SupportedLanguage } from './stopwords';

// Precompilazione delle regex per massimizzare le performance ed evitare ricompilazioni continue
const MATH_BLOCK_REGEX = /\$\$[\s\S]*?\$\$/g;
const MATH_INLINE_REGEX = /\$[^\$\n]+?\$/g;
const ESCAPED_BRACKETS_REGEX = /\\\[.*?\\\]/g;
const CODE_BLOCKS_REGEX = /```[\s\S]*?```/g;
const INLINE_CODE_REGEX = /`[^`]*`/g;
const IMAGES_REGEX = /!\[[^\]]*\]\([^)]*\)/g;
const LINKS_REGEX = /\[[^\]]*\]\([^)]*\)/g;
const MANUAL_BRACKETS_REGEX = /\[.*?\]/g;
const HIGHLIGHTS_REGEX = /==.*?==(?:\{[a-zA-Z-]+\})?/g;
const MARKDOWN_CHARS_REGEX = /[#*~>_`]/g;
const PURE_NUMBER_REGEX = /^\p{N}+$/u;
const CAPS_REGEX = /^\p{Lu}/u;
const WORDS_REGEX = /[\p{L}\p{N}]+/gu;

// Limite massimo di caratteri per l'estrazione TF-IDF: evita blocchi della CPU su dispense enormi
const MAX_SAMPLE_CHARS = 60000;

/**
 * Analizza il testo completo e restituisce un Set di parole chiave
 * basandosi sulla frequenza e sulla capitalizzazione (TF-IDF light).
 */
export function extractKeywords(text: string, settings?: TokenizerSettings): Set<string> {
  if (!text || typeof text !== 'string') return new Set();

  const customBlacklist = settings?.blacklist?.map(w => w.toLowerCase()) || [];
  const lang = (settings?.noteLanguage as SupportedLanguage) || 'it';
  const baseStopwords = STOPWORDS_BY_LANG[lang] || STOPWORDS_BY_LANG['it'];
  const activeStopwords = new Set([...baseStopwords, ...customBlacklist]);

  // Rimuovi prima le immagini Markdown (incluse data:image/... Base64 multi-KB)
  // PRIMA del campionamento a 60k caratteri, così non avvelenano né troncano il testo utile.
  const withoutImages = text.replace(IMAGES_REGEX, ' ');

  // Campionamento difensivo per performance su mobile/appunti enormi
  const sampledText = withoutImages.length > MAX_SAMPLE_CHARS
    ? withoutImages.slice(0, MAX_SAMPLE_CHARS)
    : withoutImages;

  // Rimuovi markdown e formule KaTeX per non inquinare le frequenze,
  // sostituendo con spazio (' ') per non concatenare parole adiacenti.
  const plainText = sampledText
    .replace(MATH_BLOCK_REGEX, ' ')
    .replace(MATH_INLINE_REGEX, ' ')
    .replace(ESCAPED_BRACKETS_REGEX, ' ')
    .replace(CODE_BLOCKS_REGEX, ' ')
    .replace(INLINE_CODE_REGEX, ' ')
    .replace(LINKS_REGEX, ' ')
    .replace(MANUAL_BRACKETS_REGEX, ' ')
    .replace(HIGHLIGHTS_REGEX, ' ')
    .replace(MARKDOWN_CHARS_REGEX, ' ');

  // Usa Unicode property escapes per supportare caratteri accentati (perché, è, città, università)
  const words = plainText.match(WORDS_REGEX) || [];
  if (words.length === 0) return new Set();

  const freqMap = new Map<string, { count: number; capsCount: number }>();
  const minLen = Math.max(2, settings?.autoObscureMinLength ?? 4);

  for (const w of words) {
    if (w.length < minLen) continue;
    if (PURE_NUMBER_REGEX.test(w)) continue;

    const lower = w.toLowerCase();
    if (activeStopwords.has(lower)) continue;

    const isCaps = CAPS_REGEX.test(w);

    const entry = freqMap.get(lower) || { count: 0, capsCount: 0 };
    entry.count++;
    if (isCaps) entry.capsCount++;
    freqMap.set(lower, entry);
  }

  if (freqMap.size === 0) return new Set();

  let targetCount = Math.ceil(freqMap.size * 0.15);
  if (freqMap.size >= 10) {
    targetCount = Math.max(5, targetCount);
  } else {
    targetCount = Math.max(1, Math.min(freqMap.size, Math.ceil(freqMap.size * 0.3)));
  }
  const numToSelect = Math.min(50, targetCount);

  const checkCaps = settings?.autoObscureCapitals ?? true;

  const scoredWords = Array.from(freqMap.entries()).map(([word, stats]) => {
    const capsRatio = stats.capsCount / stats.count;
    let score = stats.count;
    if (checkCaps && capsRatio > 0.3) score *= 1.5;
    if (word.length > 8) score *= 1.1;

    return { word, score };
  });

  scoredWords.sort((a, b) => b.score - a.score);

  return new Set(scoredWords.slice(0, numToSelect).map(w => w.word));
}
