import React from 'react';
import { Edit3, RefreshCcw, Save, Trash2 } from 'lucide-react';
import { Badge, FileDropZone, Panel } from '../components/index.js';

export default function HeroTab({
  editingHeroSlideId,
  heroForm,
  setHeroForm,
  saveHeroSlide,
  heroMangaOptions,
  heroImageFile,
  heroImageInputKey,
  setHeroImageFile,
  saving,
  resetHeroForm,
  reloadHeroSlides,
  heroSlides,
  startEditHeroSlide,
  toggleHeroSlideStatus,
  deleteHeroSlide,
}) {
  return (
    <section className="admin-section admin-grid-main">
      <Panel title={editingHeroSlideId ? 'Sửa hero slide' : 'Thêm hero slide'}>
        <form className="admin-form" onSubmit={saveHeroSlide}>
          <label className="wide">
            Truyện liên kết
            <select value={heroForm.manga_id} onChange={e => setHeroForm({ ...heroForm, manga_id: e.target.value })}>
              <option value="">Chọn truyện</option>
              {heroMangaOptions.map(manga => (
                <option key={manga.id} value={manga.id}>
                  {manga.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tiêu đề hiển thị
            <input
              value={heroForm.title}
              onChange={e => setHeroForm({ ...heroForm, title: e.target.value })}
              placeholder="Để trống sẽ dùng tên truyện"
            />
          </label>
          <label>
            Thứ tự
            <input type="number" value={heroForm.sort_order} onChange={e => setHeroForm({ ...heroForm, sort_order: e.target.value })} />
          </label>
          <label className="wide">
            Mô tả ngắn
            <input
              value={heroForm.subtitle}
              onChange={e => setHeroForm({ ...heroForm, subtitle: e.target.value })}
              placeholder="Mô tả ngắn trên banner"
            />
          </label>
          <label className="wide">
            Ảnh ngang (URL)
            <input
              value={heroForm.image_url}
              onChange={e => setHeroForm({ ...heroForm, image_url: e.target.value })}
              placeholder="Có thể upload file thay vì nhập URL"
            />
          </label>
          <FileDropZone
            label="Upload ảnh ngang hero"
            accept="image/*"
            file={heroImageFile}
            inputKey={heroImageInputKey}
            onFile={setHeroImageFile}
            hint="Nên dùng ảnh ngang 1600x700 hoặc 1920x800."
          />
          <label className="admin-check wide">
            <input
              type="checkbox"
              checked={heroForm.is_active}
              onChange={e => setHeroForm({ ...heroForm, is_active: e.target.checked })}
            />
            Hiển thị trên trang chủ
          </label>
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={saving}>
              <Save size={17} /> {saving ? 'Đang lưu...' : editingHeroSlideId ? 'Lưu slide' : 'Thêm slide'}
            </button>
            {editingHeroSlideId && (
              <button className="admin-secondary" type="button" onClick={resetHeroForm}>
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel
        title="Danh sách hero slide"
        action={
          <button className="admin-icon-text" onClick={reloadHeroSlides}>
            <RefreshCcw size={15} /> Tải lại
          </button>
        }
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ảnh</th>
                <th>Slide</th>
                <th>Thứ tự</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {heroSlides.map(slide => (
                <tr key={slide.id}>
                  <td>
                    <img className="admin-hero-thumb" src={slide.image_url} alt={slide.title || slide.Manga?.title || 'Hero'} />
                  </td>
                  <td>
                    <strong>{slide.title || slide.Manga?.title || 'Hero slide'}</strong>
                    <small>{slide.subtitle || slide.Manga?.title || 'Chưa có mô tả'}</small>
                  </td>
                  <td>{slide.sort_order}</td>
                  <td>
                    <Badge tone={slide.is_active ? 'green' : 'gray'}>{slide.is_active ? 'Đang hiển thị' : 'Đã tắt'}</Badge>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button onClick={() => startEditHeroSlide(slide)} type="button">
                        <Edit3 size={16} />
                      </button>
                      <button onClick={() => toggleHeroSlideStatus(slide)} type="button">
                        {slide.is_active ? 'Tắt' : 'Bật'}
                      </button>
                      <button onClick={() => deleteHeroSlide(slide.id)} type="button">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!heroSlides.length && <div className="admin-empty">Chưa có hero slide.</div>}
      </Panel>
    </section>
  );
}
