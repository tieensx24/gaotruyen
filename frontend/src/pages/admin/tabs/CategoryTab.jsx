import React from 'react';
import { Edit3, RefreshCcw, Save, Trash2 } from 'lucide-react';
import { Panel } from '../components/index.js';

export default function CategoryTab({
  editingCategoryId,
  categoryForm,
  setCategoryForm,
  saveCategory,
  makeSlug,
  saving,
  resetCategoryForm,
  loadAdminData,
  categories,
  startEditCategory,
  deleteCategory,
}) {
  return (
    <section className="admin-section admin-grid-main">
      <Panel title={editingCategoryId ? 'Sửa thể loại' : 'Thêm thể loại'}>
        <form className="admin-form" onSubmit={saveCategory}>
          <label>
            Tên thể loại
            <input
              value={categoryForm.name}
              onChange={e =>
                setCategoryForm({
                  ...categoryForm,
                  name: e.target.value,
                  slug: editingCategoryId ? categoryForm.slug : makeSlug(e.target.value),
                })
              }
            />
          </label>
          <label>
            Slug
            <input
              value={categoryForm.slug}
              onChange={e => setCategoryForm({ ...categoryForm, slug: e.target.value })}
              placeholder="vi-du-the-loai"
            />
          </label>
          <div className="admin-form-actions wide">
            <button className="admin-primary" type="submit" disabled={saving}>
              <Save size={17} /> {saving ? 'Đang lưu...' : editingCategoryId ? 'Lưu thay đổi' : 'Thêm thể loại'}
            </button>
            {editingCategoryId && (
              <button className="admin-secondary" type="button" onClick={resetCategoryForm}>
                Hủy sửa
              </button>
            )}
          </div>
        </form>
      </Panel>

      <Panel
        title="Danh sách thể loại"
        action={
          <button className="admin-icon-text" onClick={loadAdminData}>
            <RefreshCcw size={15} /> Tải lại
          </button>
        }
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tên thể loại</th>
                <th>Slug</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map(category => (
                <tr key={category.id}>
                  <td>
                    <strong>{category.name}</strong>
                  </td>
                  <td>{category.slug}</td>
                  <td>
                    <div className="admin-row-actions">
                      <button onClick={() => startEditCategory(category)} aria-label="Sửa thể loại">
                        <Edit3 size={16} />
                      </button>
                      <button onClick={() => deleteCategory(category.id)} aria-label="Xóa thể loại">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!categories.length && (
                <tr>
                  <td colSpan="3">Chưa có thể loại.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
