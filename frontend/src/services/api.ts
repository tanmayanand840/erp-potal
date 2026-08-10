import axios from 'axios';
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
});
api.interceptors.request.use((c) => {
  const t = localStorage.getItem('erp_token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
export async function request<T>(url: string, options?: object): Promise<T> {
  const r = await api(url, options);
  return r.data.data as T;
}
