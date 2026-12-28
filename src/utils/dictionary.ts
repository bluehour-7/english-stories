import type {DictionaryLookup} from '../types';

const CACHE_KEY = 'trangdoc_dict_cache_v1';
const SENTENCE_CACHE_KEY = 'trangdoc_sent_cache_v1';

const memoryCache = new Map<string, DictionaryLookup>();
const sentenceCache = new Map<string, string>();

// Load persisted lookup cache safely
function initCache() {
  if (memoryCache.size > 0) return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, DictionaryLookup>;
      Object.entries(parsed).forEach(([k, v]) => memoryCache.set(k, v));
    }
    const rawSent = localStorage.getItem(SENTENCE_CACHE_KEY);
    if (rawSent) {
      const parsedSent = JSON.parse(rawSent) as Record<string, string>;
      Object.entries(parsedSent).forEach(([k, v]) => sentenceCache.set(k, v));
    }
  } catch {
    // Ignore storage parse errors
  }
}

function persistDictCache() {
  try {
    const entries = Array.from(memoryCache.entries()).slice(-250);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Quota full or blocked
  }
}

function persistSentenceCache() {
  try {
    const entries = Array.from(sentenceCache.entries()).slice(-150);
    localStorage.setItem(SENTENCE_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore
  }
}

/**
 * Strip surrounding punctuation while preserving apostrophes inside contractions/possessives.
 */
export function cleanWordToken(raw: string): string {
  return raw
    .replace(/^[^A-Za-zÀ-ÿ0-9]+|[^A-Za-zÀ-ÿ0-9]+$/g, '')
    .replace(/’/g, "'")
    .replace(/'s$/i, '')
    .trim();
}

/**
 * Count total English words across all paragraphs of a story.
 */
export function countWords(paragraphs: Array<{en: string}>): number {
  return paragraphs.reduce((sum, p) => {
    const words = p.en.trim().split(/\s+/).filter(Boolean);
    return sum + words.length;
  }, 0);
}

/**
 * Split a paragraph into readable sentences while handling abbreviations and quotes.
 */
export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  // Keep titles like Mr. Mrs. Dr. St. together with following text
  const placeholder = '__DOT__';
  const safe = normalized.replace(/\b(Mr|Mrs|Ms|Dr|St|Prof)\./gi, `$1${placeholder}`);
  const matches = safe.match(/[^.!?]+[.!?]+["”']?|[^.!?]+$/g);
  if (!matches) return [normalized];
  return matches
    .map((s) => s.replace(new RegExp(placeholder, 'g'), '.').trim())
    .filter(Boolean);
}

/**
 * Fetch Vietnamese meaning from Google Translate free endpoint (no API key).
 */
export async function translateTextToVietnamese(text: string): Promise<string> {
  initCache();
  const key = text.trim().toLowerCase();
  if (sentenceCache.has(key)) {
    return sentenceCache.get(key)!;
  }

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=vi&dt=t&q=${encodeURIComponent(
    text.trim(),
  )}`;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {signal: controller.signal});
    if (!res.ok) throw new Error('Translation service unavailable');
    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error('Unexpected response format');
    }
    const translated = data[0]
      .map((item: unknown[]) => (typeof item[0] === 'string' ? item[0] : ''))
      .join('')
      .trim();
    if (translated) {
      sentenceCache.set(key, translated);
      persistSentenceCache();
      return translated;
    }
    throw new Error('Empty translation');
  } finally {
    window.clearTimeout(timeout);
  }
}

const POS_VI_MAP: Record<string, string> = {
  noun: 'danh từ',
  verb: 'động từ',
  adjective: 'tính từ',
  adverb: 'trạng từ',
  pronoun: 'đại từ',
  preposition: 'giới từ',
  conjunction: 'liên từ',
  interjection: 'thán từ',
  determiner: 'từ hạn định',
};

/**
 * Lookup a single English word: combines dictionaryapi.dev (IPA + part of speech + EN definition)
 * and Google Translate free endpoint (Vietnamese meaning). Gracefully handles offline errors.
 */
export async function lookupEnglishWord(word: string): Promise<DictionaryLookup> {
  initCache();
  const clean = cleanWordToken(word);
  const key = clean.toLowerCase();
  if (!key) {
    return {
      word,
      viMeaning: 'Không xác định được từ vựng.',
      source: 'fallback',
      error: 'Từ không hợp lệ',
    };
  }

  if (memoryCache.has(key)) {
    return {...memoryCache.get(key)!, source: 'cache'};
  }

  if (!navigator.onLine) {
    return {
      word: clean,
      viMeaning: '',
      source: 'fallback',
      error: 'Bạn đang ngoại tuyến. Vui lòng kiểm tra kết nối mạng để tra nghĩa mới.',
    };
  }

  let phonetic = '';
  let partOfSpeech = '';
  let enDefinition = '';
  let viMeaning = '';
  let viError = '';

  const dictPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(key)}`,
        {signal: controller.signal},
      );
      if (!res.ok) return;
      const data = await res.json();
      const first = Array.isArray(data) ? data[0] : null;
      if (!first) return;
      phonetic =
        first.phonetic ||
        first.phonetics?.find((p: {text?: string}) => p.text)?.text ||
        '';
      const firstMeaning = first.meanings?.[0];
      if (firstMeaning?.partOfSpeech) {
        const pos = String(firstMeaning.partOfSpeech).toLowerCase();
        partOfSpeech = POS_VI_MAP[pos] ? `${POS_VI_MAP[pos]} (${pos})` : pos;
      }
      if (firstMeaning?.definitions?.[0]?.definition) {
        enDefinition = String(firstMeaning.definitions[0].definition);
      }
    } catch {
      // Dictionary metadata is optional enhancement; fail softly
    } finally {
      window.clearTimeout(timer);
    }
  })();

  const translatePromise = (async () => {
    try {
      viMeaning = await translateTextToVietnamese(clean);
    } catch {
      viError = 'Không thể kết nối từ điển trực tuyến lúc này. Vui lòng thử lại sau.';
    }
  })();

  await Promise.all([dictPromise, translatePromise]);

  if (!viMeaning && !enDefinition) {
    return {
      word: clean,
      viMeaning: '',
      phonetic: phonetic || undefined,
      partOfSpeech: partOfSpeech || undefined,
      source: 'fallback',
      error: viError || 'Chưa tải được nghĩa tiếng Việt. Vui lòng kiểm tra kết nối mạng.',
    };
  }

  const result: DictionaryLookup = {
    word: clean,
    viMeaning: viMeaning || enDefinition,
    phonetic: phonetic || undefined,
    partOfSpeech: partOfSpeech || undefined,
    enDefinition: enDefinition || undefined,
    source: 'api',
  };

  memoryCache.set(key, result);
  persistDictCache();
  return result;
}

/**
 * Choose a pleasant English voice from Web Speech API.
 */
function pickEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredNames = [
    'Samantha',
    'Daniel',
    'Google US English',
    'Google UK English Female',
    'Microsoft Aria',
    'Microsoft Libby',
    'Karen',
    'Serena',
  ];

  for (const name of preferredNames) {
    const found = voices.find((v) => v.name.includes(name) && v.lang.toLowerCase().startsWith('en'));
    if (found) return found;
  }
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ||
    voices.find((v) => v.lang.toLowerCase() === 'en-gb') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    null
  );
}

/**
 * Speak a single English word or short phrase immediately.
 */
export function speakWord(text: string, rate = 0.92): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'en-US';
    utter.rate = rate;
    const voice = pickEnglishVoice();
    if (voice) {
      utter.voice = voice;
      utter.lang = voice.lang;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export {pickEnglishVoice};
