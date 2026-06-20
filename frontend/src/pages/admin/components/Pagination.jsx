import React from 'react';

export default function Pagination({ page, totalPages, totalItems, onPageChange }) {
  if (totalPages <= 1) {
    return <div className="admin-pagination compact">{totalItems} kết quả</div>;
  }

  return (
    <div className="admin-pagination">
      <span>{totalItems} kết quả</span>
      <div>
        <button disabled={page <= 1} onClick={() => onPageChange(page - 1)} type="button">
          Trước
        </button>
        <strong>{page}/{totalPages}</strong>
        <button disabled={page >= totalPages} onClick={() => onPageChange(page + 1)} type="button">
          Sau
        </button>
      </div>
    </div>
  );
}
