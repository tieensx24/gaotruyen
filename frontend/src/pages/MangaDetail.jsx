import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Clock3,
  Eye,
  Bookmark,
  MessageCircle,
  Search as SearchIcon,
  Send,
  Star,
  User,
} from "lucide-react";
import MainLayout from "../components/MainLayout.jsx";
import SiteHeader from "../components/SiteHeader.jsx";
import api, { isOk } from "../api/client.js";
import { getChapterTitle } from "../utils/chapter.js";
import { PLACEHOLDER_COVER } from "./manga-detail/constants.js";
import {
  addReplyToTree,
  formatNumber,
  getCommentSubtreeCount,
  getMangaCategories,
  normalizeManga,
  removeCommentFromTree,
  replaceCommentInTree,
} from "./manga-detail/utils.js";
import { CommentSection, RatingBox, RelatedPanel } from "./manga-detail/components.jsx";
export default function MangaDetail({
  mangaId,
  user,
  theme,
  onGoHome,
  onGoMangaList,
  onGoCategories,
  onGoReadingHistory,
  onGoFollowing,
  onGoAuth,
  onGoAdmin,
  onGoDetail,
  onGoChapter,
  onSearchSubmit,
  onLogout,
  onToggleTheme,
}) {
  const [manga, setManga] = useState(null);
  const [relatedMangas, setRelatedMangas] = useState([]);
  const [search, setSearch] = useState("");
  const [chapterSearch, setChapterSearch] = useState("");
  const [activeDetailTab, setActiveDetailTab] = useState("summary");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isFollowed, setIsFollowed] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [readingHistory, setReadingHistory] = useState(null);
  const [ratingInfo, setRatingInfo] = useState(null);
  const [ratingSaving, setRatingSaving] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [comments, setComments] = useState([]);
  const [commentStickers, setCommentStickers] = useState([]);
  const [commentInput, setCommentInput] = useState("");
  const [selectedStickerId, setSelectedStickerId] = useState(null);
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentSaving, setCommentSaving] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentInput, setEditingCommentInput] = useState("");
  const [replyingCommentId, setReplyingCommentId] = useState(null);
  const [replyInput, setReplyInput] = useState("");
  const [replyStickerId, setReplyStickerId] = useState(null);
  const token = localStorage.getItem("doctruyen_token");

  async function loadComments() {
    if (!mangaId) {
      setComments([]);
      return;
    }

    setCommentLoading(true);
    setCommentError("");
    try {
      const requestOptions = token ? { headers: { Authorization: `Bearer ${token}` } } : undefined;
      const response = await api.get(`/mangas/${mangaId}/comments`, requestOptions);
      if (!isOk(response)) throw new Error(response.data?.message || "Không tải được bình luận.");
      setComments(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setComments([]);
      setCommentError(err.message || "Không tải được bình luận.");
    } finally {
      setCommentLoading(false);
    }
  }

  useEffect(() => {
    async function loadManga() {
      if (!mangaId) {
        setManga(null);
        setError("Thiếu mã truyện.");
        return;
      }

      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/mangas/${mangaId}`);
        if (!isOk(response)) throw new Error(response.data?.message || "Không tải được chi tiết truyện.");
        setManga(normalizeManga(response.data));
      } catch (err) {
        setManga(null);
        setError(err.message || "Không tải được chi tiết truyện.");
      } finally {
        setLoading(false);
      }
    }

    loadManga();
  }, [mangaId]);

  useEffect(() => {
    async function increaseView() {
      if (!mangaId) return;

      try {
        const response = await api.post(
          `/mangas/${mangaId}/view`,
          null,
          token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
        );
        if (!isOk(response)) return;
        setManga((current) => current ? {
          ...current,
          view_count: response.data.view_count,
        } : current);
      } catch {
        // View count is updated by backend only; keep UI on database data if the request fails.
      }
    }

    increaseView();
  }, [mangaId, token]);

  useEffect(() => {
    loadComments();
  }, [mangaId, token]);

  useEffect(() => {
    async function loadCommentStickers() {
      try {
        const response = await api.get("/comment-stickers");
        setCommentStickers(isOk(response) && Array.isArray(response.data) ? response.data : []);
      } catch {
        setCommentStickers([]);
      }
    }

    loadCommentStickers();
  }, []);

  const normalized = useMemo(() => normalizeManga(manga), [manga]);
  const categoryNames = getMangaCategories(normalized);
  const statusLabel = normalized?.status === "completed" ? "Hoàn thành" : "Đang cập nhật";
  const chapters = normalized?.Chapters || [];
  const firstChapter = chapters[chapters.length - 1];
  const continueChapter = readingHistory?.Chapter || firstChapter;
  const ratingAverage = ratingInfo?.rating_average ?? normalized?.rating_average ?? 0;
  const ratingCount = ratingInfo?.rating_count ?? normalized?.rating_count ?? 0;
  const currentUserRating = ratingInfo?.current_user_rating ?? null;
  const primaryCategories = categoryNames.slice(0, 2);
  const filteredChapters = useMemo(() => {
    const keyword = chapterSearch.trim().toLowerCase();
    if (!keyword) return chapters;

    return chapters.filter((chapter) => {
      const title = getChapterTitle(chapter, "");
      return title.toLowerCase().includes(keyword) || String(chapter.chapter_number).includes(keyword);
    });
  }, [chapters, chapterSearch]);

  useEffect(() => {
    async function loadFavoriteStatus() {
      if (!normalized?.id || !token) {
        setIsFollowed(false);
        return;
      }

      try {
        const response = await api.get(`/favorites/${normalized.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (isOk(response)) {
          setIsFollowed(Boolean(response.data?.is_favorited));
        }
      } catch {
        setIsFollowed(false);
      }
    }

    loadFavoriteStatus();
  }, [normalized?.id, token]);

  useEffect(() => {
    async function loadReadingHistory() {
      if (!normalized?.id || !token) {
        setReadingHistory(null);
        return;
      }

      try {
        const response = await api.get(`/reading-history/${normalized.slug || normalized.id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReadingHistory(isOk(response) && response.data ? response.data : null);
      } catch {
        setReadingHistory(null);
      }
    }

    loadReadingHistory();
  }, [normalized?.id, normalized?.slug, token]);

  useEffect(() => {
    async function loadRatingInfo() {
      if (!normalized?.id) {
        setRatingInfo(null);
        return;
      }

      if (!token) {
        setRatingInfo({
          manga_id: normalized.id,
          rating_average: normalized.rating_average || 0,
          rating_count: normalized.rating_count || 0,
          current_user_rating: null,
        });
        return;
      }

      try {
        const response = await api.get(`/mangas/${normalized.slug || normalized.id}/rating`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setRatingInfo(isOk(response) ? response.data : null);
      } catch {
        setRatingInfo(null);
      }
    }

    loadRatingInfo();
  }, [normalized?.id, normalized?.slug, normalized?.rating_average, normalized?.rating_count, token]);

  useEffect(() => {
    async function loadRelatedMangas() {
      if (!normalized?.id) {
        setRelatedMangas([]);
        return;
      }

      try {
        const response = await api.get("/mangas");
        if (!isOk(response)) throw new Error("Không tải được truyện liên quan");

        const categoriesSet = new Set(getMangaCategories(normalized));
        const list = Array.isArray(response.data) ? response.data : [];
        const related = list
          .filter((item) => Number(item.id) !== Number(normalized.id))
          .filter((item) => getMangaCategories(item).some((name) => categoriesSet.has(name)));

        const fallback = list.filter((item) => Number(item.id) !== Number(normalized.id));
        setRelatedMangas((related.length ? related : fallback).slice(0, 6));
      } catch {
        setRelatedMangas([]);
      }
    }

    loadRelatedMangas();
  }, [normalized?.id]);

  async function toggleFollow() {
    if (!normalized) return;

    if (!token) {
      onGoAuth?.();
      return;
    }

    setFollowLoading(true);
    try {
      const response = isFollowed
        ? await api.delete(`/favorites/${normalized.id}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await api.post(`/favorites/${normalized.id}`, null, {
            headers: { Authorization: `Bearer ${token}` },
          });

      if (isOk(response)) {
        setIsFollowed((current) => !current);
      }
    } finally {
      setFollowLoading(false);
    }
  }

  async function submitRating(score) {
    if (!normalized) return;

    if (!token) {
      onGoAuth?.();
      return;
    }

    setRatingSaving(true);
    setRatingError("");
    try {
      const response = await api.post(
        `/mangas/${normalized.slug || normalized.id}/rating`,
        { score },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!isOk(response)) throw new Error(response.data?.message || "Không lưu được đánh giá.");

      setRatingInfo(response.data);
      setManga((current) => current ? {
        ...current,
        rating_average: response.data.rating_average,
        rating_count: response.data.rating_count,
      } : current);
    } catch (err) {
      setRatingError(err.message || "Không lưu được đánh giá.");
    } finally {
      setRatingSaving(false);
    }
  }

  async function submitComment(event) {
    event.preventDefault();
    if (!normalized) return;

    if (!token) {
      onGoAuth?.();
      return;
    }

    const content = commentInput.trim();
    if (!content && !selectedStickerId) return;

    setCommentSaving(true);
    setCommentError("");
    try {
      const response = await api.post(
        `/mangas/${normalized.id}/comments`,
        { content: content || null, stickerId: selectedStickerId || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!isOk(response)) throw new Error(response.data?.message || "Không gửi được bình luận.");

      setComments((current) => [response.data, ...current]);
      setCommentInput("");
      setSelectedStickerId(null);
      setReplyingCommentId(null);
      setReplyInput("");
      setReplyStickerId(null);
      setManga((current) => current ? {
        ...current,
        comments_count: Number(current.comments_count || current.comments || 0) + 1,
      } : current);
    } catch (err) {
      setCommentError(err.message || "Không gửi được bình luận.");
    } finally {
      setCommentSaving(false);
    }
  }

  function appendCommentEmoji(emoji) {
    setCommentInput((current) => `${current}${emoji}`.slice(0, 1000));
  }

  function appendEditCommentEmoji(emoji) {
    setEditingCommentInput((current) => `${current}${emoji}`.slice(0, 1000));
  }

  function appendReplyCommentEmoji(emoji) {
    setReplyInput((current) => `${current}${emoji}`.slice(0, 1000));
  }

  function startEditComment(comment) {
    setEditingCommentId(comment.id);
    setEditingCommentInput(comment.content || "");
    setReplyingCommentId(null);
    setReplyInput("");
    setReplyStickerId(null);
    setCommentError("");
  }

  function cancelEditComment() {
    setEditingCommentId(null);
    setEditingCommentInput("");
  }

  function startReplyComment(comment) {
    setReplyingCommentId(comment.id);
    setReplyInput("");
    setReplyStickerId(null);
    setEditingCommentId(null);
    setEditingCommentInput("");
    setCommentError("");
  }

  function cancelReplyComment() {
    setReplyingCommentId(null);
    setReplyInput("");
    setReplyStickerId(null);
  }

  async function submitReplyComment(event, parentId) {
    event.preventDefault();
    if (!normalized) return;

    if (!token) {
      onGoAuth?.();
      return;
    }

    const content = replyInput.trim();
    if (!content && !replyStickerId) return;

    setCommentSaving(true);
    setCommentError("");
    try {
      const response = await api.post(
        `/mangas/${normalized.id}/comments`,
        { content: content || null, stickerId: replyStickerId || null, parentId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!isOk(response)) throw new Error(response.data?.message || "Không gửi được trả lời.");

      setComments((current) => addReplyToTree(current, parentId, response.data));
      cancelReplyComment();
      setManga((current) => current ? {
        ...current,
        comments_count: Number(current.comments_count || current.comments || 0) + 1,
      } : current);
    } catch (err) {
      setCommentError(err.message || "Không gửi được trả lời.");
    } finally {
      setCommentSaving(false);
    }
  }

  async function updateComment(event, commentId) {
    event.preventDefault();

    if (!token) {
      onGoAuth?.();
      return;
    }

    const content = editingCommentInput.trim();
    if (!content) return;

    setCommentSaving(true);
    setCommentError("");
    try {
      const response = await api.put(
        `/comments/${commentId}`,
        { content },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!isOk(response)) throw new Error(response.data?.message || "Không sửa được bình luận.");

      setComments((current) => replaceCommentInTree(current, response.data));
      cancelEditComment();
    } catch (err) {
      setCommentError(err.message || "Không sửa được bình luận.");
    } finally {
      setCommentSaving(false);
    }
  }

  async function deleteComment(commentId) {
    if (!token) {
      onGoAuth?.();
      return;
    }

    const ok = window.confirm("Xóa bình luận này?");
    if (!ok) return;

    setCommentError("");
    try {
      const response = await api.delete(`/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!isOk(response)) throw new Error(response.data?.message || "Không xóa được bình luận.");

      const removedCount = getCommentSubtreeCount(comments, commentId) || 1;
      setComments((current) => removeCommentFromTree(current, commentId));
      setManga((current) => current ? {
        ...current,
        comments_count: Math.max(0, Number(current.comments_count || current.comments || 0) - removedCount),
      } : current);
    } catch (err) {
      setCommentError(err.message || "Không xóa được bình luận.");
    }
  }

  async function reactComment(commentId, reactionType, isActive) {
    if (!token) {
      onGoAuth?.();
      return;
    }

    setCommentError("");
    try {
      const response = isActive
        ? await api.delete(`/comments/${commentId}/reactions`, {
            headers: { Authorization: `Bearer ${token}` },
          })
        : await api.post(
            `/comments/${commentId}/reactions`,
            { reaction_type: reactionType },
            { headers: { Authorization: `Bearer ${token}` } }
          );

      if (!isOk(response)) throw new Error(response.data?.message || "Không cập nhật được cảm xúc.");

      setComments((current) => replaceCommentInTree(current, response.data));
    } catch (err) {
      setCommentError(err.message || "Không cập nhật được cảm xúc.");
    }
  }

  async function reportComment(commentId) {
    if (!token) {
      onGoAuth?.();
      return;
    }

    const reason = window.prompt("Nhập lý do báo cáo bình luận này:", "spam");
    if (!reason || !reason.trim()) return;

    setCommentError("");
    try {
      const response = await api.post(
        `/comments/${commentId}/reports`,
        { reason: reason.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!isOk(response)) throw new Error(response.data?.message || "Không gửi được báo cáo.");
      setCommentError("Đã gửi báo cáo bình luận cho admin xử lý.");
    } catch (err) {
      setCommentError(err.message || "Không gửi được báo cáo.");
    }
  }

  async function shareManga() {
    if (!normalized) return;

    const shareUrl = typeof window !== "undefined" ? window.location.href : "";

    try {
      if (navigator.share) {
        await navigator.share({
          title: normalized.title,
          text: normalized.title,
          url: shareUrl,
        });
        return;
      }

      if (navigator.clipboard?.writeText && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        return;
      }
    } catch {
      // Sharing should never break the detail page.
    }

    if (shareUrl) window.prompt("Copy link:", shareUrl);
  }

  return (
    <MainLayout className="detail-page">
      <SiteHeader
        activePage="detail"
        user={user}
        theme={theme}
        onGoHome={onGoHome}
        onGoMangaList={onGoMangaList}
        onGoCategories={onGoCategories}
        onGoReadingHistory={onGoReadingHistory}
        onGoFollowing={onGoFollowing}
        onGoDetail={onGoDetail}
        onGoAuth={onGoAuth}
        onGoAdmin={onGoAdmin}
        onSearchSubmit={onSearchSubmit}
        onLogout={onLogout}
        onToggleTheme={onToggleTheme}
        search={search}
        setSearch={setSearch}
      />

      <main className="detail-shell">
        <div className="breadcrumb">
          <button onClick={onGoHome} type="button">Trang chủ</button>
          <span>»</span>
          <button onClick={onGoCategories} type="button">Thể loại</button>
          <span>»</span>
          <strong>{normalized?.title || "Chi tiết truyện"}</strong>
        </div>

        {loading ? (
          <div className="empty-state">Đang tải chi tiết truyện...</div>
        ) : error || !normalized ? (
          <div className="empty-state">{error || "Không tìm thấy truyện."}</div>
        ) : (
          <div className="detail-layout">
            <section className="detail-main">
              <section className="detail-hero">
                <img className="detail-cover" src={normalized.cover_image} alt={normalized.title} />

                <div className="detail-hero-info">
                  <h1>{normalized.title}</h1>
                  <div className="detail-author">
                    <User size={18} />
                    <span>{normalized.author}</span>
                  </div>

                  <div className="detail-stats">
                    <span>
                      <Eye size={17} />
                      {formatNumber(normalized.view_count)}
                    </span>
                    <span>
                      <BookOpen size={17} />
                      {chapters.length} chương
                    </span>
                    <span>
                      <MessageCircle size={17} />
                      {formatNumber(normalized.comments_count)}
                    </span>
                  </div>

                  <RatingBox
                    average={ratingAverage}
                    count={ratingCount}
                    currentRating={currentUserRating}
                    saving={ratingSaving}
                    error={ratingError}
                    onRate={submitRating}
                  />

                  <div className="detail-tags">
                    {(primaryCategories.length ? primaryCategories : [statusLabel]).map((name) => (
                      <span key={name}>{name}</span>
                    ))}
                  </div>

                  <div className="detail-action-row">
                    <button className="detail-read-button" disabled={!firstChapter} onClick={() => onGoChapter?.(firstChapter, normalized)} type="button">
                      <BookOpen size={19} />
                      Đọc truyện
                    </button>
                    {readingHistory?.Chapter && (
                      <button className="detail-continue-button" onClick={() => onGoChapter?.(continueChapter, normalized)} type="button">
                        <Clock3 size={18} />
                        Đọc tiếp
                      </button>
                    )}
                    <button
                      className={isFollowed ? "detail-soft-button followed" : "detail-soft-button"}
                      disabled={followLoading}
                      onClick={toggleFollow}
                      type="button"
                    >
                      <Bookmark size={18} fill={isFollowed ? "currentColor" : "none"} />
                      {isFollowed ? "Đã theo dõi" : "Theo dõi"}
                    </button>
                    <button className="detail-soft-button" onClick={shareManga} type="button">
                      <Send size={18} />
                      Chia sẻ
                    </button>
                  </div>
                  {readingHistory?.Chapter && (
                    <div className="detail-reading-progress">
                      <span>
                        Đang đọc {getChapterTitle(readingHistory.Chapter)}
                      </span>
                      <small>{Math.round(Number(readingHistory.progress_percent || 0))}%</small>
                    </div>
                  )}
                </div>
              </section>

              <section className="detail-tabs">
                <div className="detail-tab-head">
                  <button
                    className={activeDetailTab === "summary" ? "active" : ""}
                    onClick={() => setActiveDetailTab("summary")}
                    type="button"
                  >
                    Tóm tắt
                  </button>
                  <button
                    className={activeDetailTab === "chapters" ? "active" : ""}
                    onClick={() => setActiveDetailTab("chapters")}
                    type="button"
                  >
                    Danh sách chương
                  </button>
                  <button
                    className={activeDetailTab === "comments" ? "active" : ""}
                    onClick={() => setActiveDetailTab("comments")}
                    type="button"
                  >
                    Bình luận
                  </button>
                </div>

                {activeDetailTab === "summary" ? (
                  <p>{normalized.description}</p>
                ) : activeDetailTab === "chapters" ? (
                  <div className="detail-chapter-panel">
                    <label className="detail-chapter-search">
                      <SearchIcon size={18} />
                      <input
                        value={chapterSearch}
                        onChange={(event) => setChapterSearch(event.target.value)}
                        placeholder="Tìm theo số chương hoặc tên chương"
                      />
                    </label>

                    <div className="detail-chapter-list">
                      {filteredChapters.length ? (
                        filteredChapters.map((chapter, index) => (
                          <button
                            className="detail-chapter-item"
                            key={chapter.id || chapter.chapter_number}
                            onClick={() => onGoChapter?.(chapter, normalized)}
                            type="button"
                          >
                            <span>{index + 1}</span>
                            <strong>{getChapterTitle(chapter)}</strong>
                          </button>
                        ))
                      ) : (
                        <div className="empty-state">Không tìm thấy chương phù hợp.</div>
                      )}
                    </div>
                  </div>
                ) : (
                  <CommentSection
                    comments={comments}
                    stickers={commentStickers}
                    commentInput={commentInput}
                    selectedStickerId={selectedStickerId}
                    replyInput={replyInput}
                    replyStickerId={replyStickerId}
                    commentError={commentError}
                    commentLoading={commentLoading}
                    commentSaving={commentSaving}
                    editingCommentId={editingCommentId}
                    editingCommentInput={editingCommentInput}
                    replyingCommentId={replyingCommentId}
                    currentUser={user}
                    token={token}
                    onInputChange={setCommentInput}
                    onEmojiSelect={appendCommentEmoji}
                    onStickerSelect={setSelectedStickerId}
                    onClearSticker={() => setSelectedStickerId(null)}
                    onSubmit={submitComment}
                    onStartEdit={startEditComment}
                    onEditInputChange={setEditingCommentInput}
                    onEditEmojiSelect={appendEditCommentEmoji}
                    onUpdate={updateComment}
                    onCancelEdit={cancelEditComment}
                    onDelete={deleteComment}
                    onReport={reportComment}
                    onReact={reactComment}
                    onStartReply={startReplyComment}
                    onReplyInputChange={setReplyInput}
                    onReplyEmojiSelect={appendReplyCommentEmoji}
                    onReplyStickerSelect={setReplyStickerId}
                    onClearReplySticker={() => setReplyStickerId(null)}
                    onSubmitReply={submitReplyComment}
                    onCancelReply={cancelReplyComment}
                    onGoAuth={onGoAuth}
                  />
                )}
              </section>
            </section>

            <RelatedPanel items={relatedMangas} onGoDetail={onGoDetail} />
          </div>
        )}
      </main>
    </MainLayout>
  );
}

