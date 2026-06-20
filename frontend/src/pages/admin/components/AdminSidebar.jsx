import React from 'react';
import { BarChart3, BookOpen, Home, Image as ImageIcon, Layers, LogOut, MessageCircle, Tag, Users } from 'lucide-react';

export default function AdminSidebar({
  activeTab,
  isAdminRole,
  adminRoleLabel,
  onSetActiveTab,
  onGoHome,
  onLogout,
}) {
  return (
    <aside className="admin-sidebar">
      <div className="admin-brand">
        <img className="admin-brand-logo" src="/logo-gao-20260611.png" alt="Gạo" />
        <div>
          <strong>Gạo</strong>
          <span>{adminRoleLabel}</span>
        </div>
      </div>

      <nav className="admin-nav">
        {isAdminRole && (
          <button className={activeTab === 'overview' ? 'active' : ''} onClick={() => onSetActiveTab('overview')}>
            <BarChart3 size={18} /> Tổng quan
          </button>
        )}
        <button className={activeTab === 'mangas' ? 'active' : ''} onClick={() => onSetActiveTab('mangas')}>
          <BookOpen size={18} /> Truyện
        </button>
        {isAdminRole && (
          <button className={activeTab === 'hero' ? 'active' : ''} onClick={() => onSetActiveTab('hero')}>
            <ImageIcon size={18} /> Hero/Banner
          </button>
        )}
        {isAdminRole && (
          <button className={activeTab === 'categories' ? 'active' : ''} onClick={() => onSetActiveTab('categories')}>
            <Tag size={18} /> Thể loại
          </button>
        )}
        <button className={activeTab === 'chapters' ? 'active' : ''} onClick={() => onSetActiveTab('chapters')}>
          <Layers size={18} /> Chương
        </button>
        {isAdminRole && (
          <button className={activeTab === 'comments' ? 'active' : ''} onClick={() => onSetActiveTab('comments')}>
            <MessageCircle size={18} /> Bình luận
          </button>
        )}
        {isAdminRole && (
          <button className={activeTab === 'users' ? 'active' : ''} onClick={() => onSetActiveTab('users')}>
            <Users size={18} /> Người dùng
          </button>
        )}
      </nav>

      <div className="admin-sidebar-actions">
        <button onClick={onGoHome}><Home size={17} /> Về trang chủ</button>
        <button onClick={onLogout}><LogOut size={17} /> Đăng xuất</button>
      </div>
    </aside>
  );
}
