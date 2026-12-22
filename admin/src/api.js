export async function adminFetch(endpoint, options = {}) {
  const token = localStorage.getItem('tg_admin_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(endpoint, { ...options, headers });
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    const fallbackMessage =
      res.status === 404
        ? `Máy chủ Admin chưa có API ${endpoint}. Hãy triển khai lại backend.`
        : `Máy chủ Admin trả về lỗi HTTP ${res.status} khi gọi ${endpoint}.`;
    const error = new Error(data.error || fallbackMessage);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}
