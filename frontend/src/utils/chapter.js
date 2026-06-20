export function getChapterTitle(chapter, fallback = "Chưa có chương") {
  return chapter?.title || fallback;
}

export function getLatestChapterTitle(manga, fallback = "Chưa có chương") {
  const chapters = Array.isArray(manga?.Chapters) ? manga.Chapters : [];
  const chapter = [...chapters].sort((a, b) => Number(b.chapter_number || 0) - Number(a.chapter_number || 0))[0];
  return getChapterTitle(chapter, fallback);
}
