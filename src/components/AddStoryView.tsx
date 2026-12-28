import {useMemo, useState} from 'react';
import {CheckCircle2, FileText} from 'lucide-react';
import type {Story, StoryLevel} from '../types';

interface AddStoryViewProps {
  onSaveStory: (story: Story) => void;
  onCancel: () => void;
}

const SAMPLE_TEXT = `Last Sunday, Anna decided to bake a lemon cake for her grandmother's birthday. She had never baked a cake by herself before, so she placed the open recipe book beside the flour bowl and read every line carefully.

After an hour in the oven, the kitchen smelled warm and sweet. When Anna opened the door, the cake was golden on top and slightly crooked on one side. She smiled, dusted it with white sugar, and added three fresh strawberries.

That evening, her grandmother laughed with delight and took a generous slice. "A crooked cake made with love tastes better than anything from a bakery," she said. Anna learned that perfection matters far less than sharing a warm moment with the people you care about.`;

const COVER_GRADIENTS = [
  'from-[#173B3A] via-[#22524E] to-[#3B4252]',
  'from-[#2D3A4B] via-[#3A4D61] to-[#1F3A3D]',
  'from-[#3E352B] via-[#54473A] to-[#26413C]',
  'from-[#1E3A4C] via-[#2A4D5E] to-[#3D3529]',
];

const LEVEL_OPTIONS: StoryLevel[] = ['A2', 'A2–B1', 'B1', 'Tự chọn'];

export function AddStoryView({onSaveStory, onCancel}: AddStoryViewProps) {
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState<StoryLevel>('A2–B1');
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const stats = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return {words: 0, paragraphs: 0, mins: 0};
    const paragraphs = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    return {
      words,
      paragraphs: paragraphs.length,
      mins: Math.max(1, Math.round(words / 110)),
    };
  }, [content]);

  const handleFillSample = () => {
    setTitle("Grandmother's Lemon Cake");
    setLevel('A2');
    setContent(SAMPLE_TEXT);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const rawParagraphs = content
      .trim()
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\n+/g, ' ').trim())
      .filter(Boolean);

    if (!cleanTitle) {
      setError('Vui lòng nhập tiêu đề truyện.');
      return;
    }
    if (rawParagraphs.length === 0) {
      setError('Vui lòng dán nội dung tiếng Anh vào ô bên dưới.');
      return;
    }

    const preview = rawParagraphs[0];
    const summary = preview.length > 145 ? `${preview.slice(0, 145).trim()}...` : preview;
    const gradient = COVER_GRADIENTS[Math.floor(Math.random() * COVER_GRADIENTS.length)];

    const newStory: Story = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      level,
      genre: 'Truyện của bạn',
      authorNote: 'Tự thêm vào thư viện',
      coverGradient: gradient,
      coverIcon: 'feather',
      summary,
      paragraphs: rawParagraphs.map((en) => ({en})),
      isCustom: true,
      createdAt: Date.now(),
    };

    setError('');
    setSavedNotice(true);
    onSaveStory(newStory);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="border-b border-[#E6E2DA] pb-6 dark:border-[#332F29]">
        <h1
          className="font-reading text-3xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5F3EE]"
          style={{textWrap: 'balance'}}
        >
          Tự thêm truyện mới
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
          Dán bất kỳ đoạn văn, bài báo hay truyện tiếng Anh nào để luyện đọc với đầy đủ tính năng
          tra từ, phát âm và dịch từng đoạn. Dữ liệu được lưu ngay trên trình duyệt của bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="story-title"
              className="block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EE]"
            >
              Tiêu đề truyện
            </label>
            <input
              id="story-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Ví dụ: A Quiet Morning in Paris"
              className="mt-1.5 w-full rounded-lg border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9A948A] transition-colors focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:focus:border-[#2DD4BF]"
            />
          </div>

          <div>
            <label
              htmlFor="story-level"
              className="block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EE]"
            >
              Mức độ khó
            </label>
            <select
              id="story-level"
              value={level}
              onChange={(e) => setLevel(e.target.value as StoryLevel)}
              className="mt-1.5 w-full rounded-lg border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] transition-colors focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:focus:border-[#2DD4BF]"
            >
              {LEVEL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="story-content"
              className="block text-sm font-medium text-[#1C1917] dark:text-[#F5F3EE]"
            >
              Nội dung tiếng Anh
            </label>
            <button
              type="button"
              onClick={handleFillSample}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline dark:text-[#5EEAD4]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Điền đoạn văn mẫu</span>
            </button>
          </div>

          <textarea
            id="story-content"
            rows={10}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (error) setError('');
            }}
            placeholder="Dán nội dung tiếng Anh tại đây. Dùng một dòng trống để tách giữa các đoạn văn..."
            className="mt-1.5 w-full resize-y rounded-lg border border-[#D6D3CD] bg-white px-4 py-3 font-reading text-[15px] leading-relaxed text-[#1C1917] placeholder:font-sans placeholder:text-sm placeholder:text-[#9A948A] transition-colors focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:focus:border-[#2DD4BF]"
          />

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] tabular-nums dark:text-[#9A948A]">
            <span>Tách đoạn văn bằng phím Enter hai lần (một dòng trống).</span>
            <span>
              {stats.words} từ · {stats.paragraphs} đoạn
              {stats.words > 0 ? ` · ~${stats.mins} phút đọc` : ''}
            </span>
          </div>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </p>
        )}

        {savedNotice && (
          <p className="inline-flex items-center gap-2 text-sm text-[#0F766E] dark:text-[#5EEAD4]">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Đã lưu vào thư viện và mở bài đọc.</span>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[#0F766E] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E]"
          >
            Lưu vào thư viện
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[#D6D3CD] bg-white px-5 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
          >
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
}
