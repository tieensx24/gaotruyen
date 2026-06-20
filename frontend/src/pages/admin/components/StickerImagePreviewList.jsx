import React, { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';

export default function StickerImagePreviewList({ files, onChange }) {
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

  if (!files?.length) return null;

  return (
    <div className="admin-image-preview-block wide">
      <div className="admin-image-preview-head">
        <strong>Xem trước sticker</strong>
        <small>Có thể tải nhiều sticker cùng lúc. Tên sticker sẽ tự lấy theo tên file nếu bạn chọn nhiều ảnh.</small>
      </div>

      <div className="admin-image-preview-grid">
        {previews.map((item, index) => (
          <article className="admin-image-preview-card" key={item.key}>
            <div className="admin-image-preview-media">
              <img src={item.url} alt={item.file.name || `Sticker ${index + 1}`} />
            </div>

            <div className="admin-image-preview-body">
              <strong title={item.file.name}>{item.file.name}</strong>
              <small>{Math.max(1, Math.round(item.file.size / 1024))} KB</small>
            </div>

            <div className="admin-image-preview-actions">
              <button
                type="button"
                onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
                aria-label="Xóa sticker khỏi danh sách"
              >
                <X size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
