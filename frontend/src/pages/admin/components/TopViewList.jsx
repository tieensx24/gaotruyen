import React from 'react';

export default function TopViewList({ items, emptyText, renderTitle, renderMeta }) {
  if (!items.length) return <div className="admin-empty compact">{emptyText}</div>;

  return (
    <div className="admin-top-list">
      {items.map((item, index) => (
        <div className="admin-top-item" key={item.id || `${renderTitle(item)}-${index}`}>
          <span>{index + 1}</span>
          <div>
            <strong>{renderTitle(item)}</strong>
            <small>{renderMeta(item)}</small>
          </div>
        </div>
      ))}
    </div>
  );
}
