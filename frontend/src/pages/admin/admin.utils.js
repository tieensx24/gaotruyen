import { ADMIN_PAGE_SIZE } from './admin.constants.js';

export function normalizeSearch(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function paginate(items, page, pageSize = ADMIN_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(Number(page) || 1, 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    totalPages,
  };
}

export function makeSlug(value) {
  return value
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatDate(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatNumber(value) {
  return new Intl.NumberFormat('vi-VN').format(Number(value) || 0);
}

export function getRoleLabel(roleId) {
  if (Number(roleId) === 1) return 'Admin';
  if (Number(roleId) === 3) return 'Người đăng truyện';
  return 'User';
}

export function getMessage(error, fallback = 'Có lỗi xảy ra') {
  return error?.message || fallback;
}

export function normalizePaginatedResponse(data) {
  if (Array.isArray(data)) {
    return {
      items: data,
      pagination: {
        page: 1,
        limit: data.length || ADMIN_PAGE_SIZE,
        totalItems: data.length,
        totalPages: 1,
      },
    };
  }

  return {
    items: Array.isArray(data?.items) ? data.items : [],
    pagination: data?.pagination || {
      page: 1,
      limit: ADMIN_PAGE_SIZE,
      totalItems: 0,
      totalPages: 1,
    },
  };
}
