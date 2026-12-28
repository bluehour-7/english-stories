import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Languages,
  Loader2,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import type {DictionaryLookup, SelectedWordState, Story, VocabItem} from '../types';
import {
  cleanWordToken,
  countWords,
  lookupEnglishWord,
  pickEnglishVoice,
  speakWord,
  splitIntoSentences,
  translateTextToVietnamese,
} from '../utils/dictionary';
import {WordPopup} from './WordPopup';

interface ReaderViewProps {
  story: Story;
  nextStory?: Story;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  vocabList: VocabItem[];
  onSaveVocab: (item: Omit<VocabItem, 'id' | 'mastered' | 'savedAt'>) => void;
  onBack: () => void;
  onOpenStory: (story: Story) => void;
}

interface IndexedSentence {
  globalIndex: number;
  paragraphIndex: number;
  text: string;
}

const SPEED_PRESETS = [0.7, 1.0, 1.2] as const;

export function ReaderView({
  story,
  nextStory,
  fontSize,
  onChangeFontSize,
  vocabList,
  onSaveVocab,
  onBack,
  onOpenStory,
}: ReaderViewProps) {
  const [selectedWord, setSelectedWord] = useState<SelectedWordState | null>(null);
  const [lookupResult, setLookupResult] = useState<DictionaryLookup | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [showTranslations, setShowTranslations] = useState(false);
  const [liveTranslations, setLiveTranslations] = useState<Record<number, string>>({});
  const [translationErrors, setTranslationErrors] = useState<Record<number, string>>({});
  const [translatingIndex, setTranslatingIndex] = useState<Record<number, boolean>>({});

  // Full-story speech state
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [isReading, setIsReading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number>(-1);
  const [speechError, setSpeechError] = useState<string>('');

  const readingActiveRef = useRef(false);
  const rateRef = useRef(speechRate);
  const currentIdxRef = useRef(-1);
  const sentenceRefs = useRef<Map<number, HTMLSpanElement>>(new Map());
  const lookupTokenRef = useRef(0);

  rateRef.current = speechRate;

  // Build paragraph -> sentence mapping
  const {paragraphData, flatSentences} = useMemo(() => {
    const flat: IndexedSentence[] = [];
    const pData = story.paragraphs.map((p, pIdx) => {
      const sents = splitIntoSentences(p.en).map((text) => {
        const entry: IndexedSentence = {
          globalIndex: flat.length,
          paragraphIndex: pIdx,
          text,
        };
        flat.push(entry);
        return entry;
      });
      return {
        en: p.en,
        vi: p.vi,
        sentences: sents,
      };
    });
    return {paragraphData: pData, flatSentences: flat};
  }, [story]);

  const wordCount = useMemo(() => countWords(story.paragraphs), [story]);
  const savedSet = useMemo(
    () => new Set(vocabList.map((v) => v.word.toLowerCase())),
    [vocabList],
  );
  const storySavedCount = useMemo(
    () => vocabList.filter((v) => v.storyId === story.id).length,
    [vocabList, story.id],
  );

  const stopReading = useCallback(() => {
    readingActiveRef.current = false;
    currentIdxRef.current = -1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsReading(false);
    setIsPaused(false);
    setActiveSentenceIdx(-1);
  }, []);

  // Reset states when changing story or unmounting
  useEffect(() => {
    stopReading();
    setSelectedWord(null);
    setLookupResult(null);
    setShowTranslations(false);
    setLiveTranslations({});
    setTranslationErrors({});
    setTranslatingIndex({});
    setSpeechError('');
    window.scrollTo({top: 0, behavior: 'auto'});
    return () => {
      stopReading();
    };
  }, [story.id, stopReading]);

  // Trigger live translation for paragraphs without bundled Vietnamese translations
  useEffect(() => {
    if (!showTranslations) return;
    paragraphData.forEach((p, idx) => {
      if (p.vi || liveTranslations[idx] || translatingIndex[idx]) return;
      setTranslatingIndex((prev) => ({...prev, [idx]: true}));
      setTranslationErrors((prev) => {
        const next = {...prev};
        delete next[idx];
        return next;
      });
      translateTextToVietnamese(p.en)
        .then((vi) => {
          setLiveTranslations((prev) => ({...prev, [idx]: vi}));
        })
        .catch(() => {
          setTranslationErrors((prev) => ({
            ...prev,
            [idx]: 'Không thể dịch đoạn này lúc này. Vui lòng kiểm tra kết nối mạng.',
          }));
        })
        .finally(() => {
          setTranslatingIndex((prev) => ({...prev, [idx]: false}));
        });
    });
  }, [showTranslations, paragraphData, liveTranslations, translatingIndex]);

  const speakSentenceAt = useCallback(
    (idx: number) => {
      if (!('speechSynthesis' in window)) {
        setSpeechError('Trình duyệt của bạn chưa hỗ trợ đọc giọng nói.');
        return;
      }
      if (!readingActiveRef.current || idx < 0 || idx >= flatSentences.length) {
        stopReading();
        return;
      }

      const item = flatSentences[idx];
      currentIdxRef.current = idx;
      setActiveSentenceIdx(idx);

      const node = sentenceRefs.current.get(idx);
      if (node) {
        node.scrollIntoView({behavior: 'smooth', block: 'center'});
      }

      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = 'en-US';
      utter.rate = rateRef.current;
      const voice = pickEnglishVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      }

      utter.onend = () => {
        if (!readingActiveRef.current) return;
        speakSentenceAt(idx + 1);
      };

      utter.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        setSpeechError('Không phát được âm thanh trên thiết bị này.');
        stopReading();
      };

      window.speechSynthesis.speak(utter);
    },
    [flatSentences, stopReading],
  );

  const handleTogglePlayAll = () => {
    setSpeechError('');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Trình duyệt chưa hỗ trợ tính năng đọc giọng nói.');
      return;
    }

    if (isReading && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      return;
    }

    if (isReading && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }

    window.speechSynthesis.cancel();
    readingActiveRef.current = true;
    setIsReading(true);
    setIsPaused(false);
    speakSentenceAt(0);
  };

  const handleReadFromParagraph = (pIdx: number) => {
    setSpeechError('');
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechError('Trình duyệt chưa hỗ trợ tính năng đọc giọng nói.');
      return;
    }
    const target = paragraphData[pIdx]?.sentences[0];
    if (!target) return;
    window.speechSynthesis.cancel();
    readingActiveRef.current = true;
    setIsReading(true);
    setIsPaused(false);
    speakSentenceAt(target.globalIndex);
  };

  const performLookup = useCallback(async (word: string) => {
    const token = ++lookupTokenRef.current;
    setLookupLoading(true);
    const res = await lookupEnglishWord(word);
    if (lookupTokenRef.current !== token) return;
    setLookupResult(res);
    setLookupLoading(false);
  }, []);

  const handleWordClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    rawToken: string,
    sentence: string,
    key: string,
  ) => {
    e.stopPropagation();
    const clean = cleanWordToken(rawToken);
    if (!clean) return;

    const rect = e.currentTarget.getBoundingClientRect();
    setSelectedWord({
      word: rawToken,
      cleanWord: clean,
      contextSentence: sentence,
      rect,
      key,
    });
    setLookupResult(null);

    // Pause full-story reading if playing so single word audio is clear
    if (isReading && !isPaused && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }

    speakWord(clean, 0.92);
    void performLookup(clean);
  };

  const handleSaveSelected = () => {
    if (!selectedWord) return;
    if (savedSet.has(selectedWord.cleanWord.toLowerCase())) return;
    onSaveVocab({
      word: selectedWord.cleanWord,
      viMeaning: lookupResult?.viMeaning || '(Chưa có nghĩa)',
      phonetic: lookupResult?.phonetic,
      partOfSpeech: lookupResult?.partOfSpeech,
      contextSentence: selectedWord.contextSentence,
      storyId: story.id,
      storyTitle: story.title,
    });
  };

  const handleRateChange = (nextRate: number) => {
    setSpeechRate(nextRate);
    rateRef.current = nextRate;
    if (isReading && !isPaused && currentIdxRef.current >= 0) {
      // Restart current sentence smoothly at new rate
      window.speechSynthesis.cancel();
      speakSentenceAt(currentIdxRef.current);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Back button */}
      <button
        type="button"
        onClick={() => {
          stopReading();
          onBack();
        }}
        className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[#0F766E] dark:text-[#C7C2B8] dark:hover:text-[#5EEAD4]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Quay lại thư viện</span>
      </button>

      {/* Story Title Header */}
      <header className="mt-5 border-b border-[#E6E2DA] pb-6 dark:border-[#332F29]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#78716C] tabular-nums dark:text-[#9A948A]">
          <span className="font-medium text-[#0F766E] dark:text-[#5EEAD4]">{story.level}</span>
          <span aria-hidden="true">·</span>
          <span>{wordCount} từ</span>
          <span aria-hidden="true">·</span>
          <span>{story.genre}</span>
          {storySavedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Đã lưu {storySavedCount} từ</span>
            </>
          )}
        </div>
        <h1
          className="mt-2 font-reading text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F3EE] sm:text-4xl"
          style={{textWrap: 'balance'}}
        >
          {story.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
          Mẹo đọc: chạm vào bất kỳ từ tiếng Anh nào để nghe phát âm và tra nghĩa tiếng Việt ngay lập
          tức.
        </p>
      </header>

      {/* Audio & Reading Control Bar */}
      <div className="sticky top-14 z-20 -mx-4 mt-4 border-y border-[#E6E2DA] bg-[#FAF9F6]/95 px-4 py-2.5 backdrop-blur-md dark:border-[#332F29] dark:bg-[#141311]/95 sm:mx-0 sm:rounded-xl sm:border">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
          {/* Play / Pause / Stop */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlayAll}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 sm:text-sm"
            >
              {isReading && !isPaused ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tạm dừng</span>
                </>
              ) : isReading && isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tiếp tục</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Đọc toàn bài</span>
                </>
              )}
            </button>

            {isReading && (
              <button
                type="button"
                onClick={stopReading}
                aria-label="Dừng đọc"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#D6D3CD] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap shrink-0 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
              >
                <Square className="h-3 w-3" aria-hidden="true" />
                <span>Dừng</span>
              </button>
            )}
          </div>

          {/* Speed Slider & Quick Stops */}
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="tts-speed-slider"
              className="text-xs font-medium text-[#57534E] whitespace-nowrap tabular-nums dark:text-[#C7C2B8]"
            >
              Tốc độ: <strong className="text-[#1C1917] dark:text-[#F5F3EE]">{speechRate.toFixed(1)}x</strong>
            </label>
            <input
              id="tts-speed-slider"
              type="range"
              min="0.7"
              max="1.2"
              step="0.1"
              value={speechRate}
              onChange={(e) => handleRateChange(Number(e.target.value))}
              className="speed-slider w-20 sm:w-24"
            />
            <div className="hidden items-center gap-1 md:flex">
              {SPEED_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleRateChange(preset)}
                  className={`rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors ${
                    Math.abs(speechRate - preset) < 0.05
                      ? 'bg-[#0F766E]/15 text-[#0F766E] dark:bg-[#2DD4BF]/20 dark:text-[#5EEAD4]'
                      : 'text-[#78716C] hover:text-[#1C1917] dark:text-[#9A948A] dark:hover:text-[#F5F3EE]'
                  }`}
                >
                  {preset.toFixed(1)}x
                </button>
              ))}
            </div>
          </div>

          {/* Font size & Bilingual translation toggles */}
          <div className="ml-auto flex items-center gap-2">
            <div
              className="inline-flex items-center rounded-lg border border-[#D6D3CD] bg-white dark:border-[#3D3830] dark:bg-[#1D1B18]"
              role="group"
              aria-label="Chỉnh cỡ chữ"
            >
              <button
                type="button"
                onClick={() => onChangeFontSize(-2)}
                aria-label="Giảm cỡ chữ"
                className="min-h-[36px] px-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F2F0EC] rounded-l-lg dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
              >
                A-
              </button>
              <span className="border-x border-[#E6E2DA] px-2 text-xs text-[#78716C] tabular-nums dark:border-[#332F29] dark:text-[#9A948A]">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() => onChangeFontSize(2)}
                aria-label="Tăng cỡ chữ"
                className="min-h-[36px] px-2.5 text-xs font-semibold text-[#1C1917] transition-colors hover:bg-[#F2F0EC] rounded-r-lg dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowTranslations((prev) => !prev)}
              aria-pressed={showTranslations}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showTranslations
                  ? 'border-[#0F766E] bg-[#0F766E]/10 text-[#0F766E] dark:border-[#2DD4BF] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]'
                  : 'border-[#D6D3CD] bg-white text-[#1C1917] hover:bg-[#F2F0EC] dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]'
              }`}
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{showTranslations ? 'Ẩn dịch Việt' : 'Hiện dịch Việt'}</span>
            </button>
          </div>
        </div>

        {speechError && (
          <p className="mt-2 text-xs text-amber-800 dark:text-amber-300">{speechError}</p>
        )}
      </div>

      {/* Story Reading Canvas */}
      <article className="mx-auto mt-8 max-w-[68ch] space-y-7 pb-12">
        {paragraphData.map((para, pIdx) => {
          const viText = para.vi || liveTranslations[pIdx];
          const isTranslating = Boolean(translatingIndex[pIdx]);
          const viError = translationErrors[pIdx];

          return (
            <div key={pIdx} className="group/para">
              <div className="relative flex items-start gap-2">
                <p
                  className="font-reading flex-1 text-[#1C1917] dark:text-[#F1EFE9]"
                  style={{fontSize: `${fontSize}px`, lineHeight: 1.88}}
                >
                  {para.sentences.map((sent, sIdx) => {
                    const isActiveSentence = activeSentenceIdx === sent.globalIndex;
                    const tokens = sent.text.split(/(\s+)/);

                    return (
                      <span key={sent.globalIndex}>
                        <span
                          ref={(el) => {
                            if (el) sentenceRefs.current.set(sent.globalIndex, el);
                            else sentenceRefs.current.delete(sent.globalIndex);
                          }}
                          className={isActiveSentence ? 'sentence-highlight' : undefined}
                        >
                          {tokens.map((tok, tIdx) => {
                            if (!tok.trim()) {
                              return <span key={tIdx}>{tok}</span>;
                            }
                            const cleaned = cleanWordToken(tok);
                            if (!cleaned) {
                              return <span key={tIdx}>{tok}</span>;
                            }
                            const wordKey = `${sent.globalIndex}-${tIdx}`;
                            const isSelected = selectedWord?.key === wordKey;
                            const isSavedWord = savedSet.has(cleaned.toLowerCase());

                            return (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={(e) => handleWordClick(e, tok, sent.text, wordKey)}
                                className={`reading-word inline font-inherit text-inherit focus-visible:outline-2 focus-visible:outline-[#0F766E] ${
                                  isSelected ? 'reading-word-active' : ''
                                } ${
                                  isSavedWord && !isSelected
                                    ? 'underline decoration-[#0F766E]/45 decoration-dotted underline-offset-4 dark:decoration-[#2DD4BF]/50'
                                    : ''
                                }`}
                              >
                                {tok}
                              </button>
                            );
                          })}
                        </span>
                        {sIdx < para.sentences.length - 1 ? ' ' : ''}
                      </span>
                    );
                  })}
                </p>

                <button
                  type="button"
                  onClick={() => handleReadFromParagraph(pIdx)}
                  title={`Đọc từ đoạn ${pIdx + 1}`}
                  aria-label={`Đọc từ đoạn ${pIdx + 1}`}
                  className="mt-1.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9A948A] opacity-0 transition-opacity hover:bg-[#F2F0EC] hover:text-[#0F766E] group-hover/para:opacity-100 focus-visible:opacity-100 sm:inline-flex dark:hover:bg-[#26231F] dark:hover:text-[#5EEAD4]"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Quick Vietnamese paragraph translation */}
              {showTranslations && (
                <div className="mt-2.5 rounded-lg border border-[#ECE8E0] bg-[#F4F2ED] px-4 py-3 text-sm leading-relaxed text-[#44403C] dark:border-[#2C2822] dark:bg-[#1D1B18] dark:text-[#D6D1C7]">
                  {isTranslating ? (
                    <span className="inline-flex items-center gap-2 text-xs text-[#78716C] dark:text-[#9A948A]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang dịch đoạn văn sang tiếng Việt...
                    </span>
                  ) : viError ? (
                    <span className="text-xs text-amber-800 dark:text-amber-300">{viError}</span>
                  ) : (
                    viText
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Story footer navigation */}
        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E2DA] pt-6 dark:border-[#332F29]">
          <button
            type="button"
            onClick={() => {
              stopReading();
              onBack();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D6D3CD] px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] dark:border-[#3D3830] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Về thư viện</span>
          </button>

          {nextStory && (
            <button
              type="button"
              onClick={() => {
                stopReading();
                onOpenStory(nextStory);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#115E59]"
            >
              <span className="max-w-[180px] truncate">Tiếp: {nextStory.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </footer>
      </article>

      {/* Interactive Dictionary Popup */}
      {selectedWord && (
        <WordPopup
          selected={selectedWord}
          lookup={lookupResult}
          isLoading={lookupLoading}
          isSaved={savedSet.has(selectedWord.cleanWord.toLowerCase())}
          onRetry={() => void performLookup(selectedWord.cleanWord)}
          onSave={handleSaveSelected}
          onClose={() => setSelectedWord(null)}
        />
      )}
    </div>
  );
}
