import type {VocabItem} from '../types';

/**
 * Export vocabulary list to UTF-8 CSV with BOM so Excel renders Vietnamese diacritics properly.
 */
export function downloadVocabCsv(items: VocabItem[]) {
  const header = ['Từ vựng', 'Phiên âm', 'Loại từ', 'Nghĩa tiếng Việt', 'Câu ngữ cảnh', 'Truyện', 'Trạng thái'];
  const escape = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const rows = items.map((item) => [
    escape(item.word),
    escape(item.phonetic || ''),
    escape(item.partOfSpeech || ''),
    escape(item.viMeaning),
    escape(item.contextSentence),
    escape(item.storyTitle),
    escape(item.mastered ? 'Đã thuộc' : 'Đang học'),
  ]);
  const csv = '\uFEFF' + [header.map(escape).join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  triggerDownload(csv, 'so-tay-tu-vung.csv', 'text/csv;charset=utf-8;');
}

/**
 * Export vocabulary list to readable plain Text file.
 */
export function downloadVocabTxt(items: VocabItem[]) {
  const lines = [
    'SỔ TAY TỪ VỰNG — TRANG ĐỌC (A2–B1)',
    '========================================',
    '',
    ...items.map((item, idx) => {
      const status = item.mastered ? '[Đã thuộc]' : '[Đang học]';
      const meta = [item.phonetic, item.partOfSpeech].filter(Boolean).join(' · ');
      return [
        `${idx + 1}. ${item.word} ${meta ? `(${meta})` : ''} ${status}`,
        `   Nghĩa: ${item.viMeaning}`,
        `   Câu mẫu: ${item.contextSentence}`,
        `   Nguồn: ${item.storyTitle}`,
        '',
      ].join('\n');
    }),
  ];
  triggerDownload(lines.join('\n'), 'so-tay-tu-vung.txt', 'text/plain;charset=utf-8;');
}

/**
 * Download the standalone single-file HTML version of Trang Đọc
 * (pure HTML + Tailwind CDN + Vanilla JS with Flashcards, Edit Story, Reading Progress & Offline Dict).
 */
export async function downloadStandaloneHtml() {
  try {
    const res = await fetch('/trang-doc-standalone.html');
    if (res.ok) {
      const html = await res.text();
      triggerDownload(html, 'index.html', 'text/html;charset=utf-8;');
      return;
    }
  } catch {
    // Fallback to direct anchor download below
  }
  const link = document.createElement('a');
  link.href = '/trang-doc-standalone.html';
  link.download = 'index.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
