import {useEffect, useRef, useState} from 'react';
import {Bookmark, Check, Loader2, RotateCcw, Volume2, X} from 'lucide-react';
import type {DictionaryLookup, SelectedWordState} from '../types';
import {speakWord} from '../utils/dictionary';

interface WordPopupProps {
  selected: SelectedWordState;
  lookup: DictionaryLookup | null;
  isLoading: boolean;
  isSaved: boolean;
  onRetry: () => void;
  onSave: () => void;
  onClose: () => void;
}

export function WordPopup({
  selected,
  lookup,
  isLoading,
  isSaved,
  onRetry,
  onSave,
  onClose,
}: WordPopupProps) {
  const popupRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{top: number; left: number; mobile: boolean}>({
    top: 120,
    left: 16,
    mobile: false,
  });

  useEffect(() => {
    const computePosition = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 640) {
        setPosition({top: 0, left: 0, mobile: true});
        return;
      }
      const width = 320;
      const estimatedHeight = popupRef.current?.offsetHeight || 220;
      let left = selected.rect.left + selected.rect.width / 2 - width / 2;
      left = Math.max(16, Math.min(left, vw - width - 16));

      let top = selected.rect.bottom + 10;
      if (top + estimatedHeight > vh - 16) {
        const aboveTop = selected.rect.top - estimatedHeight - 10;
        top = aboveTop >= 16 ? aboveTop : Math.max(16, vh - estimatedHeight - 16);
      }
      setPosition({top, left, mobile: false});
    };

    computePosition();
    window.addEventListener('resize', computePosition);
    window.addEventListener('scroll', computePosition, true);
    return () => {
      window.removeEventListener('resize', computePosition);
      window.removeEventListener('scroll', computePosition, true);
    };
  }, [selected, isLoading, lookup]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('.reading-word')) return;
      if (popupRef.current && !popupRef.current.contains(target)) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [onClose]);

  const cardStyle = position.mobile
    ? undefined
    : {top: `${position.top}px`, left: `${position.left}px`};

  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-label={`Tra từ ${selected.cleanWord}`}
      style={cardStyle}
      className={`animate-popup z-50 border border-[#E6E2DA] bg-white p-4 shadow-xl dark:border-[#3A352E] dark:bg-[#1D1B18] ${
        position.mobile
          ? 'fixed inset-x-3 bottom-20 rounded-xl'
          : 'fixed w-80 rounded-xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-reading text-xl font-semibold text-[#1C1917] dark:text-[#F5F3EE]">
            {selected.cleanWord}
          </h3>
          {(lookup?.phonetic || lookup?.partOfSpeech) && (
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#78716C] dark:text-[#9A948A]">
              {lookup.phonetic && (
                <span className="font-mono text-[#57534E] dark:text-[#C7C2B8]">
                  {lookup.phonetic}
                </span>
              )}
              {lookup.phonetic && lookup.partOfSpeech && <span aria-hidden="true">·</span>}
              {lookup.partOfSpeech && <span>{lookup.partOfSpeech}</span>}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng hộp tra từ"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#78716C] transition-colors hover:bg-[#F2F0EC] hover:text-[#1C1917] dark:text-[#9A948A] dark:hover:bg-[#2A2620] dark:hover:text-[#F5F3EE]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Meaning body */}
      <div className="mt-3 min-h-[52px]">
        {isLoading ? (
          <div className="flex items-center gap-2 py-2 text-sm text-[#78716C] dark:text-[#9A948A]">
            <Loader2 className="h-4 w-4 animate-spin text-[#0F766E] dark:text-[#2DD4BF]" />
            <span>Đang tra nghĩa tiếng Việt...</span>
          </div>
        ) : lookup?.error && !lookup.viMeaning ? (
          <div className="rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <p>{lookup.error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 inline-flex items-center gap-1.5 font-medium text-[#0F766E] hover:underline dark:text-[#5EEAD4]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thử tra lại</span>
            </button>
          </div>
        ) : (
          <div>
            <p className="text-[15px] font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
              {lookup?.viMeaning || 'Chưa có nghĩa'}
            </p>
            {lookup?.enDefinition && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#57534E] dark:text-[#C7C2B8]">
                {lookup.enDefinition}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-[#F0EDE6] pt-3 dark:border-[#2C2822]">
        <button
          type="button"
          onClick={() => speakWord(selected.cleanWord, 0.9)}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D6D3CD] px-3 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2F0EC] whitespace-nowrap dark:border-[#3D3830] dark:text-[#F5F3EE] dark:hover:bg-[#26231F]"
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Nghe lại</span>
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={isLoading && !lookup?.viMeaning}
          className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
            isSaved
              ? 'bg-[#E6F4F1] text-[#0F766E] dark:bg-[#134E4A]/60 dark:text-[#5EEAD4]'
              : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
          }`}
        >
          {isSaved ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đã lưu</span>
            </>
          ) : (
            <>
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lưu từ vựng</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
