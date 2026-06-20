import React from 'react';

export default function AdminLayout({ sidebar, header, alert, loading, children }) {
  return (
    <div className="admin-page">
      {sidebar}
      <main className="admin-main">
        {header}
        {alert}
        {loading ? <section className="admin-empty">Đang tải dữ liệu...</section> : children}
      </main>
    </div>
  );
}
