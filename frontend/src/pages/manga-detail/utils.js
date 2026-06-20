import { getLatestChapterTitle } from "../../utils/chapter.js";
import { PLACEHOLDER_COVER } from "./constants.js";

export function getMangaCategories(manga) {
  if (Array.isArray(manga?.categories)) return manga.categories;
  if (Array.isArray(manga?.Categories)) return manga.Categories.map((category) => category.name);
  return [];
}

export function getSortedChapters(manga) {
  const chapters = Array.isArray(manga?.Chapters) ? manga.Chapters : [];
  return [...chapters].sort((a, b) => Number(b.chapter_number || 0) - Number(a.chapter_number || 0));
}

export function formatNumber(value) {
  return new Intl.NumberFormat("vi-VN").format(value || 0);
}

export function formatRating(value) {
  const rating = Number(value || 0);
  return rating ? rating.toFixed(1) : "0.0";
}

export function formatDateTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

export function countComments(items = []) {
  return items.reduce((total, comment) => total + 1 + countComments(comment.replies || []), 0);
}

export function replaceCommentInTree(items, updatedComment) {
  return items.map((comment) => {
    if (Number(comment.id) === Number(updatedComment.id)) {
      return {
        ...updatedComment,
        replies: updatedComment.replies || comment.replies || [],
      };
    }

    return {
      ...comment,
      replies: replaceCommentInTree(comment.replies || [], updatedComment),
    };
  });
}

export function addReplyToTree(items, parentId, reply) {
  return items.map((comment) => {
    if (Number(comment.id) === Number(parentId)) {
      return {
        ...comment,
        replies: [...(comment.replies || []), { ...reply, replies: [] }],
      };
    }

    return {
      ...comment,
      replies: addReplyToTree(comment.replies || [], parentId, reply),
    };
  });
}

export function getCommentSubtreeCount(items, commentId) {
  for (const comment of items) {
    if (Number(comment.id) === Number(commentId)) return 1 + countComments(comment.replies || []);
    const nestedCount = getCommentSubtreeCount(comment.replies || [], commentId);
    if (nestedCount) return nestedCount;
  }

  return 0;
}

export function removeCommentFromTree(items, commentId) {
  return items
    .filter((comment) => Number(comment.id) !== Number(commentId))
    .map((comment) => ({
      ...comment,
      replies: removeCommentFromTree(comment.replies || [], commentId),
    }));
}

export function normalizeManga(manga) {
  if (!manga) return null;

  return {
    ...manga,
    title: manga.title || "Truyện chưa đặt tên",
    author: manga.author || "Đang cập nhật",
    status: manga.status || "ongoing",
    cover_image: manga.cover_image || manga.coverImage || PLACEHOLDER_COVER,
    description: manga.description || "Truyện này chưa có mô tả.",
    view_count: Number(manga.view_count || manga.views || 0),
    comments_count: Number(manga.comments_count || manga.comments || 0),
    rating_average: Number(manga.rating_average || 0),
    rating_count: Number(manga.rating_count || 0),
    Categories: getMangaCategories(manga).map((name) => ({ name })),
    Chapters: getSortedChapters(manga),
  };
}

export function getLatestChapter(manga) {
  return getLatestChapterTitle(manga);
}
