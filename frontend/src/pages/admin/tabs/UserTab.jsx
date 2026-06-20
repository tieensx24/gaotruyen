import React from 'react';
import { Trash2 } from 'lucide-react';
import { Badge, Pagination, Panel } from '../components/index.js';

export default function UserTab({
  userSearch,
  setUserSearch,
  setUserPage,
  userRoleFilter,
  setUserRoleFilter,
  filteredUsers,
  users,
  userPagination,
  getRoleLabel,
  formatDate,
  updateUserRole,
  user,
  deleteUser,
}) {
  return (
    <section className="admin-section">
      <Panel title="Danh sách người dùng">
        <div className="admin-filter-bar">
          <input
            value={userSearch}
            onChange={e => {
              setUserSearch(e.target.value);
              setUserPage(1);
            }}
            placeholder="Tìm username hoặc email"
          />
          <select
            value={userRoleFilter}
            onChange={e => {
              setUserRoleFilter(e.target.value);
              setUserPage(1);
            }}
          >
            <option value="all">Tất cả vai trò</option>
            <option value="1">Admin</option>
            <option value="3">Người đăng truyện</option>
            <option value="2">User</option>
          </select>
          <span>{filteredUsers.length}/{users.length} người dùng</span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Tài khoản</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Ngày tạo</th>
                <th>Đổi quyền</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {userPagination.items.map(item => (
                <tr key={item.id}>
                  <td><strong>{item.username}</strong></td>
                  <td>{item.email}</td>
                  <td><Badge tone={item.role_id === 1 ? 'blue' : item.role_id === 3 ? 'yellow' : 'gray'}>{getRoleLabel(item.role_id)}</Badge></td>
                  <td>{formatDate(item.created_at)}</td>
                  <td>
                    <select value={item.role_id} onChange={e => updateUserRole(item.id, Number(e.target.value))}>
                      <option value={1}>Admin</option>
                      <option value={3}>Người đăng truyện</option>
                      <option value={2}>User</option>
                    </select>
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <button
                        disabled={Number(item.id) === Number(user?.id)}
                        onClick={() => deleteUser(item.id)}
                        aria-label="Xóa người dùng"
                        title={Number(item.id) === Number(user?.id) ? 'Không thể xóa tài khoản đang đăng nhập' : 'Xóa người dùng'}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!userPagination.items.length && (
                <tr><td colSpan="6">Không có người dùng phù hợp.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={userPagination.page}
          totalPages={userPagination.totalPages}
          totalItems={filteredUsers.length}
          onPageChange={setUserPage}
        />
      </Panel>
    </section>
  );
}
