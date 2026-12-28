import {useEffect, useMemo, useState} from 'react';
import {BookmarkCheck, BookOpen, Moon, PlusCircle, Sun} from 'lucide-react';
import {BUILT_IN_STORIES} from './data/stories';
import type {AppTab, Story, VocabItem} from './types';
import {AddStoryView} from './components/AddStoryView';
import {LibraryView} from './components/LibraryView';
import {ReaderView} from './components/ReaderView';
import {VocabView} from './components/VocabView';

const STORAGE_CUSTOM_STORIES = 'trangdoc_custom_stories_v1';
const STORAGE_VOCAB = 'trangdoc_vocab_v1';
const STORAGE_THEME = 'trangdoc_theme';
const STORAGE_FONT_SIZE = 'trangdoc_font_size';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('library');
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);

  const [customStories, setCustomStories] = useState<Story[]>(() =>
    readJsonStorage<Story[]>(STORAGE_CUSTOM_STORIES, []),
  );
  const [vocabList, setVocabList] = useState<VocabItem[]>(() =>
    readJsonStorage<VocabItem[]>(STORAGE_VOCAB, []),
  );
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const n = Number(localStorage.getItem(STORAGE_FONT_SIZE));
      return Number.isFinite(n) && n >= 15 && n <= 28 ? n : 19;
    } catch {
      return 19;
    }
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  // Sync dark mode class & localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [isDark]);

  // Persist custom stories
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CUSTOM_STORIES, JSON.stringify(customStories));
    } catch {
      // Ignore
    }
  }, [customStories]);

  // Persist vocabulary list
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOCAB, JSON.stringify(vocabList));
    } catch {
      // Ignore
    }
  }, [vocabList]);

  // Persist font size
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FONT_SIZE, String(fontSize));
    } catch {
      // Ignore
    }
  }, [fontSize]);

  const allStories = useMemo(
    () => [...customStories, ...BUILT_IN_STORIES],
    [customStories],
  );

  const activeStory = useMemo(
    () => (activeStoryId ? allStories.find((s) => s.id === activeStoryId) ?? null : null),
    [allStories, activeStoryId],
  );

  const nextStory = useMemo(() => {
    if (!activeStory || allStories.length < 2) return undefined;
    const idx = allStories.findIndex((s) => s.id === activeStory.id);
    if (idx === -1) return undefined;
    return allStories[(idx + 1) % allStories.length];
  }, [allStories, activeStory]);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setActiveStoryId(null);
    window.scrollTo({top: 0, behavior: 'auto'});
  };

  const handleOpenStory = (story: Story) => {
    setActiveStoryId(story.id);
    setActiveTab('library');
  };

  const handleSaveCustomStory = (story: Story) => {
    setCustomStories((prev) => [story, ...prev]);
    setActiveStoryId(story.id);
    setActiveTab('library');
  };

  const handleDeleteCustomStory = (id: string) => {
    setCustomStories((prev) => prev.filter((s) => s.id !== id));
    if (activeStoryId === id) {
      setActiveStoryId(null);
    }
  };

  const handleSaveVocab = (item: Omit<VocabItem, 'id' | 'mastered' | 'savedAt'>) => {
    setVocabList((prev) => {
      const exists = prev.some((v) => v.word.toLowerCase() === item.word.toLowerCase());
      if (exists) return prev;
      return [
        {
          ...item,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          mastered: false,
          savedAt: Date.now(),
        },
        ...prev,
      ];
    });
  };

  const handleToggleMastered = (id: string) => {
    setVocabList((prev) =>
      prev.map((item) => (item.id === id ? {...item, mastered: !item.mastered} : item)),
    );
  };

  const handleDeleteVocab = (id: string) => {
    setVocabList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleChangeFontSize = (delta: number) => {
    setFontSize((prev) => Math.max(15, Math.min(28, prev + delta)));
  };

  const navItems: Array<{id: AppTab; label: string; shortLabel: string; count?: number}> = [
    {id: 'library', label: 'Thư viện truyện', shortLabel: 'Thư viện'},
    {id: 'add', label: 'Tự thêm truyện', shortLabel: 'Thêm truyện'},
    {
      id: 'vocab',
      label: 'Sổ tay từ vựng',
      shortLabel: 'Từ vựng',
      count: vocabList.length || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] transition-colors duration-200 dark:bg-[#141311] dark:text-[#F5F3EE]">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E2DA] bg-[#FAF9F6]/92 backdrop-blur-md dark:border-[#2C2822] dark:bg-[#141311]/92">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleSelectTab('library')}
            className="font-reading text-xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 transition-colors hover:text-[#0F766E] dark:text-[#F5F3EE] dark:hover:text-[#5EEAD4]"
          >
            Trang Đọc
          </button>

          {/* Zone 2: Desktop Single-Line Typography Navigation */}
          <nav
            className="hidden items-center gap-7 text-sm font-medium md:flex"
            aria-label="Điều hướng chính"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`relative py-4 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#B5AFA5] dark:hover:text-[#F5F3EE]'
                  }`}
                >
                  <span>
                    {item.label}
                    {item.count ? (
                      <span className="ml-1.5 text-xs tabular-nums opacity-75">
                        ({item.count})
                      </span>
                    ) : null}
                  </span>
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Quick Action — Light/Dark Toggle */}
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            aria-label={isDark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D6D3CD] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap shrink-0 dark:border-[#3D3830] dark:bg-[#1D1B18] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Sáng</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-[#57534E]" aria-hidden="true" />
                <span>Tối</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pb-20 md:pb-12">
        {activeStory ? (
          <ReaderView
            story={activeStory}
            nextStory={nextStory}
            fontSize={fontSize}
            onChangeFontSize={handleChangeFontSize}
            vocabList={vocabList}
            onSaveVocab={handleSaveVocab}
            onBack={() => setActiveStoryId(null)}
            onOpenStory={handleOpenStory}
          />
        ) : activeTab === 'library' ? (
          <LibraryView
            stories={allStories}
            onSelectStory={handleOpenStory}
            onDeleteCustomStory={handleDeleteCustomStory}
            onGoAdd={() => handleSelectTab('add')}
            vocabCount={vocabList.length}
          />
        ) : activeTab === 'add' ? (
          <AddStoryView
            onSaveStory={handleSaveCustomStory}
            onCancel={() => handleSelectTab('library')}
          />
        ) : (
          <VocabView
            items={vocabList}
            onToggleMastered={handleToggleMastered}
            onDelete={handleDeleteVocab}
            onGoLibrary={() => handleSelectTab('library')}
          />
        )}
      </main>

      {/* Compact Mobile Bottom Navigation (header 56px + bottom 56px < 14% viewport height) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E6E2DA] bg-[#FAF9F6]/95 backdrop-blur-md md:hidden dark:border-[#2C2822] dark:bg-[#141311]/95"
      >
        <div className="grid h-14 grid-cols-3">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon =
              item.id === 'library'
                ? BookOpen
                : item.id === 'add'
                  ? PlusCircle
                  : BookmarkCheck;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                    : 'text-[#78716C] dark:text-[#9A948A]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="whitespace-nowrap">
                  {item.shortLabel}
                  {item.count ? ` (${item.count})` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
