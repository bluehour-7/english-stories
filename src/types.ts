export type AppTab = 'library' | 'add' | 'vocab';

export type StoryLevel = 'A2' | 'A2–B1' | 'B1' | 'Tự chọn';

export interface StoryParagraph {
  en: string;
  /** Optional pre-bundled Vietnamese translation for instant offline bilingual reading */
  vi?: string;
}

export interface Story {
  id: string;
  title: string;
  level: StoryLevel;
  genre: string;
  authorNote: string;
  coverImage?: string;
  coverGradient: string;
  coverIcon: 'clock' | 'lantern' | 'book' | 'feather';
  summary: string;
  paragraphs: StoryParagraph[];
  isCustom?: boolean;
  createdAt: number;
}

export interface DictionaryLookup {
  word: string;
  viMeaning: string;
  phonetic?: string;
  partOfSpeech?: string;
  enDefinition?: string;
  source: 'api' | 'cache' | 'fallback';
  error?: string;
}

export interface VocabItem {
  id: string;
  word: string;
  viMeaning: string;
  phonetic?: string;
  partOfSpeech?: string;
  contextSentence: string;
  storyId: string;
  storyTitle: string;
  mastered: boolean;
  savedAt: number;
}

export interface SelectedWordState {
  word: string;
  cleanWord: string;
  contextSentence: string;
  rect: DOMRect;
  key: string;
}
