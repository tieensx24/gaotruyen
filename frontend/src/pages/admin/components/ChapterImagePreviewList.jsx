import React, { useEffect, useMemo } from 'react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';

export default function ChapterImagePreviewList({ files, onChange }) {
  const previews = useMemo(
    () =>
      (files || []).map((item) => ({
        key: `${item.name}-${item.size}-${item.lastModified}`,
        file: item,
        url: URL.createObjectURL(item),
      })),
    [files]
  );

  useEffect(() => {
    return () => {
      previews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [previews]);

  function moveItem(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= files.length) return;
    const nextFiles = [...files];
    const [moved] = nextFiles.splice(fromIndex, 1);
    nextFiles.splice(toIndex, 0, moved);
    onChange(nextFiles);
  }

  function removeItem(removeIndex) {
    onChange(files.filter((_, index) => index !== removeIndex));
  }

  if (!files?.length) return null;

  return (
    <div className="admin-image-preview-block wide">
      <div className="admin-image-preview-head">
        <strong>Xem trước và sắp xếp ảnh</strong>
        <small>Thứ tự hiện tại sẽ được dùng khi tải lên. Ảnh đầu tiên là trang 1, ảnh tiếp theo là trang 2...</small>
      </div>

      <div className="admin-image-preview-grid">
        {previews.map((item, index) => (
          <article className="admin-image-preview-card" key={item.key}>
            <div className="admin-image-preview-media">
              <img src={item.url} alt={`Ảnh chapter ${index + 1}`} />
              <span className="admin-image-preview-order">Trang {index + 1}</span>
            </div>

            <div className="admin-image-preview-body">
              <strong title={item.file.name}>{item.file.name}</strong>
              <small>{Math.max(1, Math.round(item.file.size / 1024))} KB</small>
            </div>

            <div className="admin-image-preview-actions">
              <button
                type="button"
                onClick={() => moveItem(index, index - 1)}
                disabled={index === 0}
                aria-label="Đưa ảnh lên trước"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                onClick={() => moveItem(index, index + 1)}
                disabled={index === files.length - 1}
                aria-label="Đưa ảnh xuống sau"
              >
                <ArrowDown size={15} />
              </button>
              <button type="button" onClick={() => removeItem(index)} aria-label="Xóa ảnh khỏi danh sách">
                <X size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
