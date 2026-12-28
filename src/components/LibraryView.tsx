import {useMemo, useState} from 'react';
import {Download, Plus, Trash2} from 'lucide-react';
import type {Story} from '../types';
import {countWords} from '../utils/dictionary';
import {downloadStandaloneHtml} from '../utils/export';
import {StoryCover} from './StoryCover';

type FilterOption = 'ALL' | 'A2' | 'A2–B1' | 'B1' | 'CUSTOM';

interface LibraryViewProps {
  stories: Story[];
  onSelectStory: (story: Story) => void;
  onDeleteCustomStory: (id: string) => void;
  onGoAdd: () => void;
  vocabCount: number;
}

const FILTER_OPTIONS: Array<{value: FilterOption; label: string}> = [
  {value: 'ALL', label: 'Tất cả'},
  {value: 'A2', label: 'A2'},
  {value: 'A2–B1', label: 'A2–B1'},
  {value: 'B1', label: 'B1'},
  {value: 'CUSTOM', label: 'Truyện của tôi'},
];

export function LibraryView({
  stories,
  onSelectStory,
  onDeleteCustomStory,
  onGoAdd,
  vocabCount,
}: LibraryViewProps) {
  const [filter, setFilter] = useState<FilterOption>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return stories.filter((s) => {
      if (filter === 'ALL') return true;
      if (filter === 'CUSTOM') return Boolean(s.isCustom);
      return s.level === filter;
    });
  }, [stories, filter]);

  const customCount = useMemo(
    () => stories.filter((s) => s.isCustom).length,
    [stories],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Intro heading */}
      <div className="flex flex-col gap-6 border-b border-[#E6E2DA] pb-8 dark:border-[#332F29] lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <h1
            className="font-reading text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F3EE] sm:text-4xl"
            style={{textWrap: 'balance'}}
          >
            Luyện đọc truyện tiếng Anh mỗi ngày
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
            Chạm vào bất kỳ từ nào trong truyện để nghe phát âm và tra nghĩa tiếng Việt. Bật chế
            độ đọc toàn bài để theo dõi từng câu được tô sáng vàng.
          </p>
          <p className="mt-3 text-xs text-[#78716C] tabular-nums dark:text-[#9A948A]">
            {stories.length} truyện sẵn sàng · {customCount} truyện tự thêm · {vocabCount} từ đã lưu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGoAdd}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm truyện</span>
          </button>
          <button
            type="button"
            onClick={downloadStandaloneHtml}
            title="Tải về một file index.html duy nhất để mở trực tiếp trên trình duyệt"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D6D3CD] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap shrink-0 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Tải file HTML</span>
          </button>
        </div>
      </div>

      {/* Filter control bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F2F0EC] p-1 dark:bg-[#1D1B18]"
          role="tablist"
          aria-label="Lọc truyện theo trình độ"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(opt.value)}
                className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#1C1917] shadow-xs dark:bg-[#2E2A25] dark:text-[#F5F3EE]'
                    : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A297] dark:hover:text-[#F5F3EE]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[#78716C] tabular-nums dark:text-[#9A948A]">
          Hiển thị {filtered.length} truyện
        </span>
      </div>

      {/* Story grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-[#E6E2DA] bg-white px-6 py-14 text-center dark:border-[#332F29] dark:bg-[#1D1B18]">
          <h2 className="font-reading text-xl font-semibold text-[#1C1917] dark:text-[#F5F3EE]">
            Chưa có truyện nào ở mục này
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#57534E] dark:text-[#C7C2B8]">
            {filter === 'CUSTOM'
              ? 'Bạn có thể dán bất kỳ bài báo hay câu chuyện tiếng Anh nào để luyện đọc với đầy đủ tính năng tra từ.'
              : 'Thử chọn bộ lọc khác để xem tất cả truyện có sẵn.'}
          </p>
          <button
            type="button"
            onClick={filter === 'CUSTOM' ? onGoAdd : () => setFilter('ALL')}
            className="mt-5 inline-flex min-h-[40px] items-center rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#115E59]"
          >
            {filter === 'CUSTOM' ? 'Tự thêm truyện đầu tiên' : 'Xem tất cả truyện'}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((story) => {
            const words = countWords(story.paragraphs);
            const mins = Math.max(1, Math.round(words / 110));
            const isConfirming = confirmDeleteId === story.id;

            return (
              <article
                key={story.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E2DA] bg-white transition-shadow duration-200 hover:shadow-md dark:border-[#332F29] dark:bg-[#1D1B18]"
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(story)}
                  className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F766E]"
                >
                  <StoryCover story={story} className="aspect-[4/3] w-full" />
                </button>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#78716C] tabular-nums dark:text-[#9A948A]">
                    <span className="font-medium text-[#0F766E] dark:text-[#5EEAD4]">
                      {story.level}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{words} từ</span>
                    <span aria-hidden="true">·</span>
                    <span>{mins} phút đọc</span>
                  </div>

                  <h2 className="mt-2 font-reading text-xl font-semibold leading-snug text-[#1C1917] dark:text-[#F5F3EE]">
                    <button
                      type="button"
                      onClick={() => onSelectStory(story)}
                      className="text-left transition-colors hover:text-[#0F766E] dark:hover:text-[#5EEAD4]"
                    >
                      {story.title}
                    </button>
                  </h2>

                  <p className="mt-1 text-xs text-[#78716C] dark:text-[#9A948A]">{story.genre}</p>

                  <p className="mt-3 flex-1 text-sm leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
                    {story.summary}
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#F0EDE6] pt-4 dark:border-[#2C2822]">
                    <button
                      type="button"
                      onClick={() => onSelectStory(story)}
                      className="inline-flex min-h-[38px] items-center rounded-lg bg-[#0F766E] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
                    >
                      Đọc truyện
                    </button>

                    {story.isCustom && (
                      <div className="flex items-center gap-2">
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteCustomStory(story.id);
                                setConfirmDeleteId(null);
                              }}
                              className="min-h-[34px] rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                            >
                              Xác nhận xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[34px] px-2 py-1 text-xs text-[#57534E] hover:text-[#1C1917] dark:text-[#C7C2B8] dark:hover:text-white whitespace-nowrap"
                            >
                              Hủy
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(story.id)}
                            aria-label={`Xóa truyện ${story.title}`}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md px-2 py-1 text-xs text-[#78716C] transition-colors hover:bg-red-50 hover:text-red-700 dark:text-[#9A948A] dark:hover:bg-red-950/40 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
