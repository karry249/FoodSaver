const API = (import.meta.env.VITE_API_URL || 'http://localhost/FoodSaver1/backend/api').replace(/\/$/, '');
export async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData ? {} : {'Content-Type':'application/json'};
  const res = await fetch(`${API}/${path}`, {
    credentials: 'include',
    headers,
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) throw new Error(data.message || 'Request failed');
  return data;
}
export const get = (path) => request(path);
export const post = (path, body) => request(path, {method:'POST', body: JSON.stringify(body)});
export const postForm = (path, body) => request(path, {method:'POST', body});
export const put = (path, body) => request(path, {method:'PUT', body: JSON.stringify(body)});
