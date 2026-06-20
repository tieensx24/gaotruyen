import React from 'react';
import { Flag, Image as ImageIcon, RefreshCcw, Save, Trash2, Upload, X } from 'lucide-react';
import { Badge, FileDropZone, Pagination, Panel, StickerImagePreviewList } from '../components/index.js';

export default function CommentTab({
  uploadSticker,
  stickerName,
  setStickerName,
  stickerFiles,
  stickerInputKey,
  setStickerFiles,
  uploading,
  commentStickers,
  updateStickerStatus,
  deleteSticker,
  loadCommentAdminData,
  commentSearch,
  setCommentSearch,
  setCommentPage,
  commentMangaFilter,
  setCommentMangaFilter,
  mangas,
  commentUserFilter,
  setCommentUserFilter,
  filteredComments,
  latestComments,
  commentPagination,
  editingCommentId,
  editingCommentContent,
  setEditingCommentContent,
  saving,
  saveAdminComment,
  cancelEditComment,
  formatDateTime,
  updateAdminCommentStatus,
  deleteAdminComment,
  commentReportStatusFilter,
  setCommentReportStatusFilter,
  commentReports,
  updateCommentReportStatus,
}) {
  return (
    <section className="admin-section">
      <div className="admin-two-col">
        <Panel title="Upload sticker">
          <form className="admin-form" onSubmit={uploadSticker}>
            <label>
              Tên sticker
              <input
                value={stickerName}
                onChange={e => setStickerName(e.target.value)}
                placeholder="cat_haha"
              />
            </label>
            <FileDropZone
              label="Ảnh sticker"
              accept="image/*"
              multiple
              files={stickerFiles}
              inputKey={stickerInputKey}
              onFiles={setStickerFiles}
              hint="Kéo ảnh sticker vào đây để upload lên Cloudinary."
            />
            <StickerImagePreviewList files={stickerFiles} onChange={setStickerFiles} />
            <div className="admin-cover-note wide">
              {stickerFiles.length ? (
                <span><ImageIcon size={15} /> Sẽ upload lên Cloudinary: {stickerFiles.length} sticker đã chọn</span>
              ) : (
                <span>Sticker sẽ lưu trên Cloudinary, database chỉ lưu URL và public_id.</span>
              )}
            </div>
            <div className="admin-form-actions wide">
              <button className="admin-primary" type="submit" disabled={uploading}>
                <Upload size={17} /> {uploading ? 'Đang upload...' : 'Upload sticker'}
              </button>
            </div>
          </form>
        </Panel>

        <Panel
          title="Quản lý sticker"
          action={
            <button className="admin-icon-text" onClick={loadCommentAdminData}>
              <RefreshCcw size={15} /> Tải lại
            </button>
          }
        >
          {commentStickers.length ? (
            <div className="admin-sticker-grid">
              {commentStickers.map(sticker => (
                <div className="admin-sticker-card" key={sticker.id}>
                  <img src={sticker.image_url} alt={sticker.name} />
                  <div className="admin-sticker-title">
                    <strong>{sticker.name}</strong>
                    <Badge tone={sticker.status === 'active' ? 'green' : 'gray'}>
                      {sticker.status === 'active' ? 'Đang bật' : 'Đã tắt'}
                    </Badge>
                  </div>
                  <small>{sticker.public_id || 'Không có public_id'}</small>
                  <div className="admin-sticker-actions">
                    {sticker.status === 'active' ? (
                      <button type="button" onClick={() => updateStickerStatus(sticker, 'inactive')}>Tắt</button>
                    ) : (
                      <button type="button" onClick={() => updateStickerStatus(sticker, 'active')}>Bật</button>
                    )}
                    <button type="button" className="danger" onClick={() => deleteSticker(sticker.id)}>Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty compact">Chưa có sticker.</div>
          )}
        </Panel>
      </div>

      <Panel
        title="Bình luận mới nhất"
        action={
          <button className="admin-icon-text" onClick={loadCommentAdminData}>
            <RefreshCcw size={15} /> Tải lại
          </button>
        }
      >
        <div className="admin-filter-bar">
          <input
            value={commentSearch}
            onChange={e => { setCommentSearch(e.target.value); setCommentPage(1); }}
            placeholder="Tìm nội dung, sticker, chapter"
          />
          <select value={commentMangaFilter} onChange={e => { setCommentMangaFilter(e.target.value); setCommentPage(1); }}>
            <option value="all">Tất cả truyện</option>
            {mangas.map(manga => <option key={manga.id} value={manga.id}>{manga.title}</option>)}
          </select>
          <input
            value={commentUserFilter}
            onChange={e => { setCommentUserFilter(e.target.value); setCommentPage(1); }}
            placeholder="Lọc theo user/email"
          />
          <span>{filteredComments.length}/{latestComments.length} bình luận</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-comments-table">
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Nội dung</th>
                <th>Truyện</th>
                <th>Thời gian</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {commentPagination.items.map(comment => (
                <tr key={comment.id}>
                  <td>
                    <strong>{comment.User?.username || 'User'}</strong>
                    <small>{comment.User?.email || '-'}</small>
                  </td>
                  <td>
                    {editingCommentId === comment.id ? (
                      <div className="admin-comment-edit">
                        <textarea
                          rows="3"
                          value={editingCommentContent}
                          onChange={e => setEditingCommentContent(e.target.value)}
                          placeholder="Nội dung bình luận"
                        />
                        {!comment.content && comment.Sticker && (
                          <small>Để trống sẽ giữ sticker hiện tại.</small>
                        )}
                        <div className="admin-comment-edit-actions">
                          <button className="admin-primary" type="button" disabled={saving} onClick={() => saveAdminComment(comment)}>
                            <Save size={15} /> Lưu
                          </button>
                          <button className="admin-secondary" type="button" onClick={cancelEditComment}>
                            Hủy
                          </button>
                        </div>
                      </div>
                    ) : comment.content ? (
                      <span className="admin-comment-content">{comment.content}</span>
                    ) : comment.Sticker ? (
                      <span className="admin-comment-sticker">
                        <img src={comment.Sticker.image_url} alt={comment.Sticker.name} />
                        {comment.Sticker.name}
                      </span>
                    ) : (
                      '-'
                    )}
                    {comment.parent_id && <small>Trả lời bình luận #{comment.parent_id}</small>}
                  </td>
                  <td>
                    <strong>{comment.Manga?.title || '-'}</strong>
                    {comment.Chapter && (
                      <small>{comment.Chapter.title || 'Không tiêu đề'}</small>
                    )}
                  </td>
                  <td>{formatDateTime(comment.created_at)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button onClick={() => updateAdminCommentStatus(comment.id, comment.status === 'hidden' ? 'visible' : 'hidden')} aria-label="Ẩn hoặc hiện bình luận">
                        {comment.status === 'hidden' ? 'Hiện' : 'Ẩn'}
                      </button>
                      <button onClick={() => deleteAdminComment(comment.id)} aria-label="Xóa bình luận"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!commentPagination.items.length && (
                <tr><td colSpan="5">Chưa có bình luận.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={commentPagination.page}
          totalPages={commentPagination.totalPages}
          totalItems={filteredComments.length}
          onPageChange={setCommentPage}
        />
      </Panel>

      <Panel
        title="Báo cáo bình luận"
        action={
          <button className="admin-icon-text" onClick={loadCommentAdminData}>
            <RefreshCcw size={15} /> Tải lại
          </button>
        }
      >
        <div className="admin-filter-bar">
          <select value={commentReportStatusFilter} onChange={e => setCommentReportStatusFilter(e.target.value)}>
            <option value="pending">Đang chờ xử lý</option>
            <option value="resolved">Đã xử lý</option>
            <option value="rejected">Từ chối</option>
            <option value="all">Tất cả</option>
          </select>
          <span>{commentReports.length} báo cáo</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table admin-comments-table">
            <thead>
              <tr>
                <th>Người báo cáo</th>
                <th>Bình luận</th>
                <th>Lý do</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {commentReports.map(report => (
                <tr key={report.id}>
                  <td>
                    <strong>{report.Reporter?.username || 'User'}</strong>
                    <small>{report.Reporter?.email || '-'}</small>
                  </td>
                  <td>
                    <strong>{report.Comment?.User?.username || 'User'}</strong>
                    {report.Comment?.content ? (
                      <span className="admin-comment-content">{report.Comment.content}</span>
                    ) : report.Comment?.Sticker ? (
                      <span className="admin-comment-sticker">
                        <img src={report.Comment.Sticker.image_url} alt={report.Comment.Sticker.name} />
                        {report.Comment.Sticker.name}
                      </span>
                    ) : (
                      <span>-</span>
                    )}
                    <small>{report.Comment?.Manga?.title || '-'}</small>
                  </td>
                  <td>
                    <span>{report.reason}</span>
                    {report.detail && <small>{report.detail}</small>}
                  </td>
                  <td>
                    <Badge tone={report.status === 'pending' ? 'yellow' : report.status === 'resolved' ? 'green' : 'gray'}>
                      {report.status}
                    </Badge>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      {report.Comment?.id && (
                        <button onClick={() => updateAdminCommentStatus(report.Comment.id, 'hidden')} aria-label="Ẩn bình luận bị báo cáo">Ẩn</button>
                      )}
                      <button onClick={() => updateCommentReportStatus(report.id, 'resolved')} aria-label="Đánh dấu đã xử lý"><Flag size={16} /></button>
                      <button onClick={() => updateCommentReportStatus(report.id, 'rejected')} aria-label="Từ chối báo cáo"><X size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!commentReports.length && (
                <tr><td colSpan="5">Chưa có báo cáo bình luận.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
