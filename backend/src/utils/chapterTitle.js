const stripChapterTitlePrefix = value => String(value || '')
  .trim()
  .replace(/^(?:chương|chuong)\s+\d+(?:[.,]\d+)?\s*:?\s*/iu, '')
  .trim();

const formatChapterNumberLabel = value => {
  const raw = String(value ?? '').trim().replace(',', '.');
  if (!raw) return '';

  const number = Number(raw);
  if (!Number.isFinite(number)) return raw;
  return Number.isInteger(number) ? String(number) : String(number);
};

const buildChapterTitle = (chapterNumber, title) => {
  const numberLabel = formatChapterNumberLabel(chapterNumber);
  const cleanTitle = stripChapterTitlePrefix(title);

  if (!numberLabel) return cleanTitle || 'Chương';
  return cleanTitle ? `Chương ${numberLabel} : ${cleanTitle}` : `Chương ${numberLabel}`;
};

const getChapterDisplayTitle = (chapter, fallback = 'Chưa có chương') => {
  if (!chapter) return fallback;
  return chapter.title || buildChapterTitle(chapter.chapter_number, chapter.title);
};

module.exports = {
  stripChapterTitlePrefix,
  formatChapterNumberLabel,
  buildChapterTitle,
  getChapterDisplayTitle,
};
