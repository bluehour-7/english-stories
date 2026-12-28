import {useMemo, useState} from 'react';
import {Check, Download, Search, Trash2, Volume2} from 'lucide-react';
import type {VocabItem} from '../types';
import {speakWord} from '../utils/dictionary';
import {downloadVocabCsv, downloadVocabTxt} from '../utils/export';

type VocabFilter = 'all' | 'learning' | 'mastered';

interface VocabViewProps {
  items: VocabItem[];
  onToggleMastered: (id: string) => void;
  onDelete: (id: string) => void;
  onGoLibrary: () => void;
}

function highlightWordInSentence(sentence: string, word: string) {
  if (!sentence || !word) return sentence;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(\\b${escaped}\\w*\\b)`, 'gi');
  const parts = sentence.split(regex);
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <strong
        key={idx}
        className="font-semibold text-[#0F766E] not-italic dark:text-[#5EEAD4]"
      >
        {part}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function VocabView({
  items,
  onToggleMastered,
  onDelete,
  onGoLibrary,
}: VocabViewProps) {
  const [filter, setFilter] = useState<VocabFilter>('all');
  const [query, setQuery] = useState('');

  const masteredCount = useMemo(
    () => items.filter((item) => item.mastered).length,
    [items],
  );
  const learningCount = items.length - masteredCount;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'learning' && item.mastered) return false;
      if (filter === 'mastered' && !item.mastered) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.viMeaning.toLowerCase().includes(q) ||
        item.storyTitle.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-[#E6E2DA] pb-6 dark:border-[#332F29] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            className="font-reading text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F3EE]"
            style={{textWrap: 'balance'}}
          >
            Sổ tay từ vựng
          </h1>
          <p className="mt-2 text-sm text-[#78716C] tabular-nums dark:text-[#9A948A]">
            {items.length} từ đã lưu · {learningCount} đang học · {masteredCount} đã thuộc
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => downloadVocabCsv(filtered.length ? filtered : items)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xuất CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadVocabTxt(filtered.length ? filtered : items)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D6D3CD] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Xuất TXT</span>
            </button>
          </div>
        )}
      </div>

      {/* Empty state */}
      {items.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E6E2DA] bg-white px-6 py-16 text-center dark:border-[#332F29] dark:bg-[#1D1B18]">
          <h2 className="font-reading text-xl font-semibold text-[#1C1917] dark:text-[#F5F3EE]">
            Sổ tay từ vựng đang trống
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
            Khi đọc truyện, hãy chạm vào bất kỳ từ mới nào để xem nghĩa tiếng Việt và nhấn “Lưu từ
            vựng” để ôn tập lại tại đây.
          </p>
          <button
            type="button"
            onClick={onGoLibrary}
            className="mt-6 inline-flex min-h-[40px] items-center rounded-lg bg-[#0F766E] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#115E59]"
          >
            Mở thư viện truyện
          </button>
        </div>
      ) : (
        <>
          {/* Filter and search toolbar */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div
              className="inline-flex w-fit items-center gap-1 rounded-lg bg-[#F2F0EC] p-1 dark:bg-[#1D1B18]"
              role="tablist"
              aria-label="Lọc từ vựng"
            >
              {(
                [
                  {value: 'all', label: 'Tất cả'},
                  {value: 'learning', label: 'Đang học'},
                  {value: 'mastered', label: 'Đã thuộc'},
                ] as const
              ).map((tab) => {
                const active = filter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.value)}
                    className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#2E2A25] dark:text-[#F5F3EE]'
                        : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A297] dark:hover:text-[#F5F3EE]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A948A]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm từ hoặc nghĩa..."
                aria-label="Tìm trong sổ tay từ vựng"
                className="w-full rounded-lg border border-[#D6D3CD] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#9A948A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:focus:border-[#2DD4BF]"
              />
            </div>
          </div>

          {/* List of saved words */}
          {filtered.length === 0 ? (
            <p className="mt-10 text-center text-sm text-[#78716C] dark:text-[#9A948A]">
              Không tìm thấy từ vựng nào khớp với bộ lọc hiện tại.
            </p>
          ) : (
            <div className="mt-6 divide-y divide-[#E6E2DA] rounded-xl border border-[#E6E2DA] bg-white dark:divide-[#2C2822] dark:border-[#332F29] dark:bg-[#1D1B18]">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h3
                        className={`font-reading text-xl font-semibold text-[#1C1917] dark:text-[#F5F3EE] ${
                          item.mastered ? 'line-through opacity-55' : ''
                        }`}
                      >
                        {item.word}
                      </h3>
                      {(item.phonetic || item.partOfSpeech) && (
                        <span className="text-xs text-[#78716C] dark:text-[#9A948A]">
                          {item.phonetic && (
                            <span className="font-mono">{item.phonetic}</span>
                          )}
                          {item.phonetic && item.partOfSpeech && ' · '}
                          {item.partOfSpeech}
                        </span>
                      )}
                      <span
                        className={`text-xs font-medium ${
                          item.mastered
                            ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                            : 'text-[#78716C] dark:text-[#9A948A]'
                        }`}
                      >
                        {item.mastered ? 'Đã thuộc' : 'Đang học'}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[15px] font-medium text-[#1C1917] dark:text-[#F5F3EE]">
                      {item.viMeaning}
                    </p>

                    {item.contextSentence && (
                      <p className="mt-2 font-reading text-sm italic leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
                        “{highlightWordInSentence(item.contextSentence, item.word)}”
                      </p>
                    )}

                    <p className="mt-1.5 text-xs text-[#78716C] dark:text-[#9A948A]">
                      Nguồn: {item.storyTitle}
                    </p>
                  </div>

                  {/* Row controls */}
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakWord(item.word, 0.9)}
                      aria-label={`Nghe phát âm từ ${item.word}`}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D6D3CD] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap dark:border-[#3D3830] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Nghe</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleMastered(item.id)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        item.mastered
                          ? 'border-[#0F766E]/40 bg-[#E6F4F1] text-[#0F766E] hover:bg-[#D4EBE6] dark:border-[#2DD4BF]/40 dark:bg-[#134E4A]/50 dark:text-[#5EEAD4]'
                          : 'border-[#D6D3CD] text-[#1C1917] hover:bg-[#F2F0EC] dark:border-[#3D3830] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{item.mastered ? 'Học lại' : 'Đã thuộc'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Xóa từ ${item.word}`}
                      className="inline-flex min-h-[36px] w-9 items-center justify-center rounded-lg text-[#78716C] transition-colors hover:bg-red-50 hover:text-red-700 dark:text-[#9A948A] dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
