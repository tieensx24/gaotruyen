import React from 'react';
import { Edit3, RefreshCcw, Save, Trash2, Upload } from 'lucide-react';
import { Badge, FileDropZone, Pagination, Panel } from '../components/index.js';

export default function MangaTab({
  editingMangaId,
  mangaForm,
  setMangaForm,
  saveManga,
  categories,
  coverFile,
  coverInputKey,
  setCoverFile,
  toggleCategory,
  saving,
  resetMangaForm,
  loadAdminData,
  mangaSearch,
  setMangaSearch,
  setMangaPage,
  mangaStatusFilter,
  setMangaStatusFilter,
  mangaCategoryFilter,
  setMangaCategoryFilter,
  mangaSort,
  setMangaSort,
  mangaPaginationInfo,
  mangaPagination,
  startEditManga,
  deleteManga,
}) {
  return (
    <section className="admin-section admin-grid-main">
      <Panel title={editingMangaId ? 'Sửa truyện' : 'Thêm truyện'}>
        <form className="admin-form" onSubmit={saveManga}>
          <label>
            Tên truyện
            <input value={mangaForm.title} onChange={e => setMangaForm({ ...mangaForm, title: e.target.value })} />
          </label>
          <label>
            Tác giả
            <input value={mangaForm.author} onChange={e => setMangaForm({ ...mangaForm, author: e.target.value })} />
          </label>
          <label className="wide">
            Tên khác
            <input
              value={mangaForm.alternative_names}
              onChange={e => setMangaForm({ ...mangaForm, alternative_names: e.target.value })}
              placeholder="Nhập các tên khác, cách nhau bằng dấu phẩy"
            />
          </label>
          <label>
            Trạng thái
            <select value={mangaForm.status} onChange={e => setMangaForm({ ...mangaForm, status: e.target.value })}>
              <option value="ongoing">Đang ra</option>
              <option value="completed">Hoàn thành</option>
            </select>
          </label>
          <label>
            Ảnh bìa (URL)
            <input value={mangaForm.cover_image} onChange={e => setMangaForm({ ...mangaForm, cover_image: e.target.value })} />
          </label>
          <label>
            Ảnh ngang mặc định (URL)
            <input
              value={mangaForm.banner_image}
              onChange={e => setMangaForm({ ...mangaForm, banner_image: e.target.value })}
              placeholder="Dùng cho hero/banner nếu cần"
            />
          </label>
          <FileDropZone
            label="Upload ảnh bìa"
            accept="image/*"
            file={coverFile}
            inputKey={coverInputKey}
            onFile={setCoverFile}
            hint="Kéo ảnh bìa vào đây. Backend sẽ upload lên Cloudinary và lưu URL."
          />
          <div className="admin-cover-note wide">
            {coverFile ? (
              <span><Upload size={15} /> Sẽ upload lên Cloudinary: {coverFile.name}</span>
            ) : (
              <span>Chọn file nếu muốn backend upload ảnh lên Cloudinary và tự lưu URL vào database.</span>
            )}
          </div>
          <label className="wide">
            Mô tả
            <textarea rows="4" value={mangaForm.description} onChange={e => setMangaForm({ ...mangaForm, description: e.target.value })} />
          </label>
          <div className="wide">
            <span className="admin-label">Thể loại</span>
            <div className="admin-checks">
              {categories.map(category => (
                <label key={category.id}>
                  <input
                    type="checkbox"
                    checked={mangaForm.categoryIds.includes(category.id)}
                    onChange={() => toggleCategory(category.id)}
                  />
                  {category.name}
                </label>
              ))}
            </div>
          </div>
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={saving}>
              <Save size={17} /> {saving ? (coverFile ? 'Đang lưu/upload...' : 'Đang lưu...') : editingMangaId ? 'Lưu thay đổi' : 'Thêm truyện'}
            </button>
            {editingMangaId && (
              <button className="admin-secondary" type="button" onClick={resetMangaForm}>
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel
        title="Danh sách truyện"
        action={
          <button className="admin-icon-text" onClick={loadAdminData}>
            <RefreshCcw size={15} /> Tải lại
          </button>
        }
      >
        <div className="admin-filter-bar">
          <input
            value={mangaSearch}
            onChange={e => {
              setMangaSearch(e.target.value);
              setMangaPage(1);
            }}
            placeholder="Tìm theo tên truyện hoặc tác giả"
          />
          <select
            value={mangaStatusFilter}
            onChange={e => {
              setMangaStatusFilter(e.target.value);
              setMangaPage(1);
            }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="ongoing">Đang ra</option>
            <option value="completed">Hoàn thành</option>
          </select>
          <select
            value={mangaCategoryFilter}
            onChange={e => {
              setMangaCategoryFilter(e.target.value);
              setMangaPage(1);
            }}
          >
            <option value="all">Tất cả thể loại</option>
            {categories.map(category => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
          <select
            value={mangaSort}
            onChange={e => {
              setMangaSort(e.target.value);
              setMangaPage(1);
            }}
          >
            <option value="newest">Mới tạo</option>
            <option value="updated">Mới cập nhật</option>
            <option value="views">Nhiều lượt xem</option>
            <option value="title_asc">Tên A-Z</option>
            <option value="oldest">Cũ nhất</option>
          </select>
          <span>{mangaPaginationInfo.totalItems} truyện</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Truyện</th>
                <th>Tác giả</th>
                <th>Trạng thái</th>
                <th>Chương</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {mangaPagination.items.map(manga => (
                <tr key={manga.id}>
                  <td><strong>{manga.title}</strong><small>{(manga.Categories || []).map(c => c.name).join(', ') || 'Chưa có thể loại'}</small></td>
                  <td>{manga.author || '-'}</td>
                  <td><Badge tone={manga.status === 'ongoing' ? 'green' : 'blue'}>{manga.status === 'ongoing' ? 'Đang ra' : 'Hoàn thành'}</Badge></td>
                  <td>{manga.Chapters?.length || 0}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button onClick={() => startEditManga(manga)} aria-label="Sửa truyện"><Edit3 size={16} /></button>
                      <button onClick={() => deleteManga(manga.id)} aria-label="Xóa truyện"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!mangaPagination.items.length && (
                <tr><td colSpan="5">Không có truyện phù hợp.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={mangaPagination.page}
          totalPages={mangaPagination.totalPages}
          totalItems={mangaPaginationInfo.totalItems}
          onPageChange={setMangaPage}
        />
      </Panel>
    </section>
  );
}
