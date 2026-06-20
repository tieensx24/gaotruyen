import React from 'react';
import { Edit3, Plus, Save, Trash2, Upload } from 'lucide-react';
import { ChapterImagePreviewList, FileDropZone, Pagination, Panel } from '../components/index.js';

export default function ChapterTab({
  editingChapterId,
  chapterForm,
  setChapterForm,
  saveChapter,
  selectedMangaId,
  setSelectedMangaId,
  setEditingChapterId,
  setChapterPage,
  mangas,
  saving,
  resetChapterForm,
  uploadChapterImages,
  uploadChapterId,
  setUploadChapterId,
  chapters,
  chapterImageFiles,
  setChapterImageFiles,
  uploading,
  chapterTextFile,
  chapterTextInputKey,
  setChapterTextFile,
  uploadChapterText,
  chapterSearch,
  setChapterSearch,
  chapterTypeFilter,
  setChapterTypeFilter,
  chapterSort,
  setChapterSort,
  chapterPaginationInfo,
  startEditChapter,
  deleteChapter,
  formatDate,
}) {
  return (
    <section className="admin-section admin-grid-main">
      <Panel title={editingChapterId ? 'Sửa chương' : 'Thêm chương'}>
        <form className="admin-form" onSubmit={saveChapter}>
          <label className="wide">
            Truyện
            <select
              value={chapterForm.manga_id}
              onChange={e => {
                setChapterForm({ ...chapterForm, manga_id: e.target.value });
                setSelectedMangaId(e.target.value);
                setEditingChapterId(null);
                setChapterPage(1);
              }}
            >
              <option value="">Chọn truyện</option>
              {mangas.map(manga => <option key={manga.id} value={manga.id}>{manga.title}</option>)}
            </select>
          </label>
          <label>
            Số chương
            <input type="number" step="0.1" value={chapterForm.chapter_number} onChange={e => setChapterForm({ ...chapterForm, chapter_number: e.target.value })} />
          </label>
          <label>
            Tiêu đề
            <input value={chapterForm.title} onChange={e => setChapterForm({ ...chapterForm, title: e.target.value })} />
          </label>
          <label>
            Loại chương
            <select value={chapterForm.chapter_type} onChange={e => setChapterForm({ ...chapterForm, chapter_type: e.target.value })}>
              <option value="image">Truyện tranh / ảnh</option>
              <option value="text">Truyện chữ</option>
            </select>
          </label>
          {chapterForm.chapter_type === 'text' && (
            <label className="wide">
              Nội dung truyện chữ
              <textarea
                rows="8"
                value={chapterForm.content}
                onChange={e => setChapterForm({ ...chapterForm, content: e.target.value })}
                placeholder="Có thể nhập trực tiếp nội dung chương hoặc tạo chương rồi upload file .txt bên dưới."
              />
            </label>
          )}
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={saving}>
              {editingChapterId ? <Save size={17} /> : <Plus size={17} />}
              {saving ? 'Đang lưu...' : editingChapterId ? 'Lưu chương' : 'Thêm chương'}
            </button>
            {editingChapterId && (
              <button className="admin-secondary" type="button" onClick={resetChapterForm}>
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel title="Upload ảnh chapter">
        <form className="admin-form" onSubmit={uploadChapterImages}>
          <label className="wide">
            Chapter
            <select value={uploadChapterId} onChange={e => setUploadChapterId(e.target.value)}>
              <option value="">Chọn chapter</option>
              {chapters.map(chapter => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.title || 'Không tiêu đề'}
                </option>
              ))}
            </select>
          </label>
          <FileDropZone
            label="Ảnh chapter"
            accept="image/*"
            multiple
            files={chapterImageFiles}
            onFiles={setChapterImageFiles}
            hint="Kéo nhiều ảnh chapter vào đây. Thứ tự file chọn sẽ được dùng để lưu trang ảnh."
          />
          <ChapterImagePreviewList files={chapterImageFiles} onChange={setChapterImageFiles} />
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={uploading}>
              <Upload size={17} /> {uploading ? 'Đang upload...' : 'Upload ảnh'}
            </button>
            <span className="admin-label">
              {chapterImageFiles.length ? `${chapterImageFiles.length} ảnh đã chọn` : 'Chưa chọn ảnh'}
            </span>
          </div>
        </form>
      </Panel>

      <Panel title="Upload file .txt cho truyện chữ">
        <form className="admin-form" onSubmit={uploadChapterText}>
          <label className="wide">
            Chapter
            <select value={uploadChapterId} onChange={e => setUploadChapterId(e.target.value)}>
              <option value="">Chọn chapter</option>
              {chapters.map(chapter => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.title || 'Không tiêu đề'}
                </option>
              ))}
            </select>
          </label>
          <FileDropZone
            label="File nội dung"
            accept=".txt,text/plain"
            file={chapterTextFile}
            inputKey={chapterTextInputKey}
            onFile={setChapterTextFile}
            hint="Kéo file .txt vào đây để import nội dung truyện chữ."
          />
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={uploading}>
              <Upload size={17} /> {uploading ? 'Đang upload...' : 'Upload .txt'}
            </button>
            <span className="admin-label">
              {chapterTextFile ? chapterTextFile.name : 'Chưa chọn file .txt'}
            </span>
          </div>
        </form>
      </Panel>

      <Panel title="Chương của truyện">
        <div className="admin-select-row">
          <select
            value={selectedMangaId}
            onChange={e => {
              setSelectedMangaId(e.target.value);
              setChapterForm(form => ({ ...form, manga_id: e.target.value }));
              setEditingChapterId(null);
              setUploadChapterId('');
              setChapterPage(1);
            }}
          >
            <option value="">Chọn truyện</option>
            {mangas.map(manga => <option key={manga.id} value={manga.id}>{manga.title}</option>)}
          </select>
        </div>
        <div className="admin-filter-bar">
          <input
            value={chapterSearch}
            onChange={e => {
              setChapterSearch(e.target.value);
              setChapterPage(1);
            }}
            placeholder="Tìm số chương hoặc tiêu đề"
          />
          <select
            value={chapterTypeFilter}
            onChange={e => {
              setChapterTypeFilter(e.target.value);
              setChapterPage(1);
            }}
          >
            <option value="all">Tất cả loại chương</option>
            <option value="image">Truyện tranh / ảnh</option>
            <option value="text">Truyện chữ</option>
          </select>
          <select
            value={chapterSort}
            onChange={e => {
              setChapterSort(e.target.value);
              setChapterPage(1);
            }}
          >
            <option value="number_asc">Số chương tăng</option>
            <option value="number_desc">Số chương giảm</option>
            <option value="newest">Mới tạo</option>
            <option value="views">Nhiều lượt xem</option>
          </select>
          <span>{chapterPaginationInfo.totalItems} chương</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Chương</th>
                <th>Tiêu đề</th>
                <th>Loại</th>
                <th>Lượt xem</th>
                <th>Nội dung</th>
                <th>Ngày tạo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {chapters.map(chapter => (
                <tr key={chapter.id}>
                  <td>{chapter.chapter_number}</td>
                  <td><strong>{chapter.title || '-'}</strong></td>
                  <td>{chapter.chapter_type === 'text' ? 'Truyện chữ' : 'Ảnh'}</td>
                  <td>{chapter.view_count || 0}</td>
                  <td>
                    {chapter.chapter_type === 'text'
                      ? `${chapter.ChapterContent?.word_count || 0} từ`
                      : `${chapter.ChapterImages?.length || 0} ảnh`}
                  </td>
                  <td>{formatDate(chapter.created_at)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button onClick={() => startEditChapter(chapter)} aria-label="Sửa chương"><Edit3 size={16} /></button>
                      <button onClick={() => setUploadChapterId(String(chapter.id))} aria-label="Upload ảnh"><Upload size={16} /></button>
                      <button onClick={() => deleteChapter(chapter.id)} aria-label="Xóa chương"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!chapters.length && (
                <tr><td colSpan="6">Chưa có chương.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={chapterPaginationInfo.page}
          totalPages={chapterPaginationInfo.totalPages}
          totalItems={chapterPaginationInfo.totalItems}
          onPageChange={setChapterPage}
        />
      </Panel>
    </section>
  );
}
