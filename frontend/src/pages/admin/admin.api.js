import api, { isOk } from '../../api/client.js';

export async function adminFetch(path, options = {}) {
  const token = localStorage.getItem('doctruyen_token');
  if (!token) throw new Error('Bạn cần đăng nhập admin');

  const { body, headers, ...rest } = options;
  const response = await api.request({
    url: path,
    method: options.method || 'GET',
    data: body ? JSON.parse(body) : options.data,
    ...rest,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(headers || {}),
    },
  });

  if (!isOk(response)) throw new Error(response.data?.message || 'Yêu cầu thất bại');
  return response.data;
}
