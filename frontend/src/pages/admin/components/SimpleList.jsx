import React from 'react';

export default function SimpleList({ items, renderItem }) {
  if (!items.length) return <div className="admin-empty compact">Chưa có dữ liệu.</div>;

  return (
    <div className="admin-simple-list">
      {items.map((item) => (
        <div key={item.id}>
          {renderItem(item)}
        </div>
      ))}
    </div>
  );
}
