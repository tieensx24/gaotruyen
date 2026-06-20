import React, { useState } from "react";
import {
  Check,
  Edit3,
  Flag,
  Image as ImageIcon,
  MessageCircle,
  Send,
  SmilePlus,
  Star,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { COMMENT_EMOJIS, COMMENT_REACTIONS, PLACEHOLDER_COVER } from "./constants.js";
import { countComments, formatDateTime, formatNumber, formatRating, getLatestChapter } from "./utils.js";

export function RelatedPanel({ items, onGoDetail }) {
  return (
    <aside className="detail-related-panel">
      <h2>Cùng thể loại</h2>
      <div className="detail-related-grid">
        {items.length ? (
          items.map((item) => (
            <button className="detail-related-card" key={item.id} onClick={() => onGoDetail?.(item)} type="button">
              <img src={item.cover_image || PLACEHOLDER_COVER} alt={item.title} />
              <strong>{item.title || "Truyện chưa đặt tên"}</strong>
              <small>{getLatestChapter(item)}</small>
            </button>
          ))
        ) : (
          <div className="empty-state">Chưa có truyện cùng thể loại.</div>
        )}
      </div>
    </aside>
  );
}

export function RatingBox({ average, count, currentRating, saving, error, onRate }) {
  return (
    <div className="detail-rating-box">
      <div className="detail-rating-stars" aria-label="Đánh giá truyện">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            className={Number(currentRating || 0) >= score ? "active" : ""}
            disabled={saving}
            key={score}
            onClick={() => onRate(score)}
            type="button"
            aria-label={`Đánh giá ${score} sao`}
          >
            <Star size={16} fill="currentColor" />
          </button>
        ))}
      </div>
      <span>{formatRating(average)}{count ? ` (${formatNumber(count)})` : ""}</span>
      {error && <em>{error}</em>}
    </div>
  );
}

function EmojiPicker({ compact = false, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={compact ? "detail-emoji-picker compact" : "detail-emoji-picker"}>
      <button
        className="detail-emoji-toggle"
        onClick={() => setOpen((current) => !current)}
        type="button"
        aria-label="Chọn emoji"
      >
        <SmilePlus size={16} />
      </button>
      {open && (
        <div className="detail-emoji-panel" role="menu" aria-label="Chọn emoji">
          {COMMENT_EMOJIS.map((emoji) => (
            <button key={emoji} onClick={() => onSelect(emoji)} type="button" role="menuitem">
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function StickerPicker({ stickers = [], selectedStickerId, onSelect, onClear }) {
  const [open, setOpen] = useState(false);
  if (!stickers.length) return null;

  const selectedSticker = stickers.find((sticker) => Number(sticker.id) === Number(selectedStickerId));

  return (
    <div className="detail-sticker-picker">
      <button
        className={selectedSticker ? "detail-sticker-toggle active" : "detail-sticker-toggle"}
        onClick={() => setOpen((current) => !current)}
        type="button"
        aria-label="Chọn sticker"
      >
        <ImageIcon size={16} />
        {selectedSticker && <img src={selectedSticker.image_url} alt={selectedSticker.name} />}
      </button>
      {open && (
        <div className="detail-sticker-panel" role="menu" aria-label="Chọn sticker">
          {stickers.map((sticker) => (
            <button
              className={Number(sticker.id) === Number(selectedStickerId) ? "active" : ""}
              key={sticker.id}
              onClick={() => {
                onSelect(sticker.id);
                setOpen(false);
              }}
              type="button"
              role="menuitem"
            >
              <img src={sticker.image_url} alt={sticker.name} />
            </button>
          ))}
          {selectedSticker && (
            <button className="clear" onClick={onClear} type="button">
              Bỏ chọn
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function CommentReactionPicker({ comment, onReact }) {
  const isLiked = comment.current_user_reaction === "like";
  const [animate, setAnimate] = useState(false);

  const totalCount = COMMENT_REACTIONS.reduce((sum, reaction) => (
    sum + Number(comment.reaction_counts?.[reaction.type] || 0)
  ), 0);

  const handleClick = () => {
    if (!isLiked) {
      setAnimate(true);
      setTimeout(() => setAnimate(false), 200);
    }
    onReact(comment.id, "like", isLiked);
  };

  return (
    <div className="detail-comment-reaction-picker">
      <button
        className={`reaction-main ${isLiked ? "active" : ""} ${animate ? "animate-like" : ""}`}
        onClick={handleClick}
        type="button"
      >
        <ThumbsUp
          size={14}
          fill={isLiked ? "currentColor" : "none"}
          className="like-icon"
        />
        {totalCount > 0 && <span className="like-count">{totalCount}</span>}
      </button>
    </div>
  );
}

function CommentItem({
  comment,
  isReply = false,
  currentUser,
  token,
  stickers,
  commentSaving,
  editingCommentId,
  editingCommentInput,
  replyingCommentId,
  replyInput,
  replyStickerId,
  onStartEdit,
  onEditInputChange,
  onEditEmojiSelect,
  onUpdate,
  onCancelEdit,
  onDelete,
  onReport,
  onReact,
  onStartReply,
  onReplyInputChange,
  onReplyEmojiSelect,
  onReplyStickerSelect,
  onClearReplySticker,
  onSubmitReply,
  onCancelReply,
}) {
  const ownerId = comment.User?.id || comment.user_id;
  const canManage = Number(currentUser?.id) === Number(ownerId) || Number(currentUser?.role_id) === 1;
  const canEdit = Number(currentUser?.id) === Number(ownerId) && Boolean(comment.content);
  const canReport = token && Number(currentUser?.id) !== Number(ownerId);
  const isEditing = Number(editingCommentId) === Number(comment.id);
  const isReplying = Number(replyingCommentId) === Number(comment.id);
  const replies = comment.replies || [];
  const edited = comment.updated_at && new Date(comment.updated_at).getTime() > new Date(comment.created_at).getTime() + 1000;

  return (
    <article className={isReply ? "detail-comment-item reply" : "detail-comment-item"}>
      <div className="detail-comment-avatar">
        {(comment.User?.username || "U").charAt(0).toUpperCase()}
      </div>
      <div className="detail-comment-body">
        <div className="detail-comment-meta">
          <strong>{comment.User?.username || "Người dùng"}</strong>
          <span>{formatDateTime(comment.created_at)}</span>
          {edited && <small>đã chỉnh sửa</small>}
        </div>

        {isEditing ? (
          <form className="detail-comment-edit-form" onSubmit={(event) => onUpdate(event, comment.id)}>
            <textarea
              value={editingCommentInput}
              onChange={(event) => onEditInputChange(event.target.value)}
              maxLength={1000}
              rows="3"
            />
            <EmojiPicker compact onSelect={onEditEmojiSelect} />
            <div className="detail-comment-edit-actions">
              <small>{editingCommentInput.trim().length}/1000 ký tự</small>
              <button disabled={commentSaving || !editingCommentInput.trim()} type="submit">
                <Check size={16} />
                Lưu
              </button>
              <button className="secondary" disabled={commentSaving} onClick={onCancelEdit} type="button">
                <X size={16} />
                Huỷ
              </button>
            </div>
          </form>
        ) : (
          <>
            {comment.content && <p>{comment.content}</p>}
            {comment.Sticker && (
              <img className="detail-comment-sticker" src={comment.Sticker.image_url} alt={comment.Sticker.name} />
            )}
          </>
        )}

        {!isEditing && (
          <div className="detail-comment-toolbar">
            <CommentReactionPicker comment={comment} onReact={onReact} />
            {token && (
              <button className="detail-comment-reply" onClick={() => onStartReply(comment)} type="button">
                <MessageCircle size={15} />
                Trả lời
              </button>
            )}
            {canReport && (
              <button className="detail-comment-report" onClick={() => onReport(comment.id)} type="button">
                <Flag size={15} />
                Báo cáo
              </button>
            )}
          </div>
        )}

        {isReplying && (
          <form className="detail-comment-reply-form" onSubmit={(event) => onSubmitReply(event, comment.id)}>
            <textarea
              value={replyInput}
              onChange={(event) => onReplyInputChange(event.target.value)}
              maxLength={1000}
              placeholder="Viết trả lời..."
              rows="2"
            />
            <div className="detail-comment-tools compact">
              <EmojiPicker compact onSelect={onReplyEmojiSelect} />
              <StickerPicker
                stickers={stickers}
                selectedStickerId={replyStickerId}
                onSelect={onReplyStickerSelect}
                onClear={onClearReplySticker}
              />
            </div>
            <div className="detail-comment-edit-actions">
              <small>{replyInput.trim().length}/1000 ký tự</small>
              <button disabled={commentSaving || (!replyInput.trim() && !replyStickerId)} type="submit">
                <Send size={16} />
                Gửi
              </button>
              <button className="secondary" disabled={commentSaving} onClick={onCancelReply} type="button">
                <X size={16} />
                Huỷ
              </button>
            </div>
          </form>
        )}

        {replies.length > 0 && (
          <div className="detail-comment-replies">
            {replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                isReply
                currentUser={currentUser}
                token={token}
                stickers={stickers}
                commentSaving={commentSaving}
                editingCommentId={editingCommentId}
                editingCommentInput={editingCommentInput}
                replyingCommentId={replyingCommentId}
                replyInput={replyInput}
                replyStickerId={replyStickerId}
                onStartEdit={onStartEdit}
                onEditInputChange={onEditInputChange}
                onEditEmojiSelect={onEditEmojiSelect}
                onUpdate={onUpdate}
                onCancelEdit={onCancelEdit}
                onDelete={onDelete}
                onReport={onReport}
                onReact={onReact}
                onStartReply={onStartReply}
                onReplyInputChange={onReplyInputChange}
                onReplyEmojiSelect={onReplyEmojiSelect}
                onReplyStickerSelect={onReplyStickerSelect}
                onClearReplySticker={onClearReplySticker}
                onSubmitReply={onSubmitReply}
                onCancelReply={onCancelReply}
              />
            ))}
          </div>
        )}
      </div>

      {canManage && !isEditing && (
        <div className="detail-comment-actions">
          {canEdit && (
            <button
              className="detail-comment-edit"
              onClick={() => onStartEdit(comment)}
              type="button"
              aria-label="Sửa bình luận"
            >
              <Edit3 size={16} />
            </button>
          )}
          <button
            className="detail-comment-delete"
            onClick={() => onDelete(comment.id)}
            type="button"
            aria-label="Xóa bình luận"
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </article>
  );
}

export function CommentSection({
  comments,
  stickers,
  commentInput,
  selectedStickerId,
  replyInput,
  replyStickerId,
  commentError,
  commentLoading,
  commentSaving,
  editingCommentId,
  editingCommentInput,
  replyingCommentId,
  currentUser,
  token,
  onInputChange,
  onEmojiSelect,
  onStickerSelect,
  onClearSticker,
  onSubmit,
  onStartEdit,
  onEditInputChange,
  onEditEmojiSelect,
  onUpdate,
  onCancelEdit,
  onDelete,
  onReport,
  onReact,
  onStartReply,
  onReplyInputChange,
  onReplyEmojiSelect,
  onReplyStickerSelect,
  onClearReplySticker,
  onSubmitReply,
  onCancelReply,
  onGoAuth,
}) {
  return (
    <section className="detail-comments">
      <div className="detail-comments-head">
        <h2>
          <MessageCircle size={20} />
          Bình luận
        </h2>
        <span>{countComments(comments)} bình luận</span>
      </div>

      {token ? (
        <form className="detail-comment-form" onSubmit={onSubmit}>
          <textarea
            value={commentInput}
            onChange={(event) => onInputChange(event.target.value)}
            maxLength={1000}
            placeholder="Viết bình luận của bạn..."
            rows="3"
          />
          <div className="detail-comment-tools">
            <EmojiPicker onSelect={onEmojiSelect} />
            <StickerPicker
              stickers={stickers}
              selectedStickerId={selectedStickerId}
              onSelect={onStickerSelect}
              onClear={onClearSticker}
            />
          </div>
          <div className="detail-comment-submit">
            <small>{commentInput.trim().length}/1000 ký tự</small>
            <button disabled={commentSaving || (!commentInput.trim() && !selectedStickerId)} type="submit">
              <Send size={17} />
              {commentSaving ? "Đang gửi..." : "Gửi bình luận"}
            </button>
          </div>
        </form>
      ) : (
        <div className="detail-comment-login">
          <span>Đăng nhập để bình luận truyện này.</span>
          <button onClick={onGoAuth} type="button">Đăng nhập</button>
        </div>
      )}

      {commentError && <div className="detail-comment-error">{commentError}</div>}

      <div className="detail-comment-list">
        {commentLoading ? (
          <div className="empty-state">Đang tải bình luận...</div>
        ) : comments.length ? (
          comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUser={currentUser}
              token={token}
              stickers={stickers}
              commentSaving={commentSaving}
              editingCommentId={editingCommentId}
              editingCommentInput={editingCommentInput}
              replyingCommentId={replyingCommentId}
              replyInput={replyInput}
              replyStickerId={replyStickerId}
              onStartEdit={onStartEdit}
              onEditInputChange={onEditInputChange}
              onEditEmojiSelect={onEditEmojiSelect}
              onUpdate={onUpdate}
              onCancelEdit={onCancelEdit}
              onDelete={onDelete}
              onReport={onReport}
              onReact={onReact}
              onStartReply={onStartReply}
              onReplyInputChange={onReplyInputChange}
              onReplyEmojiSelect={onReplyEmojiSelect}
              onReplyStickerSelect={onReplyStickerSelect}
              onClearReplySticker={onClearReplySticker}
              onSubmitReply={onSubmitReply}
              onCancelReply={onCancelReply}
            />
          ))
        ) : (
          <div className="empty-state">Chưa có bình luận nào.</div>
        )}
      </div>
    </section>
  );
}
