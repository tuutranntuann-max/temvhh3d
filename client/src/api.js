const API_BASE = import.meta.env.VITE_API_URL || '';

export async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem('tg_token');
  const headers = {
    ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Có lỗi xảy ra!');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = apiFetch;
