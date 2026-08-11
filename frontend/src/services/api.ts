import axios from 'axios';

// In production (Vercel / any host), VITE_API_URL must be set at build time.
// For local dev it falls back to localhost:4000.
// If it is missing in a non-dev build, log a clear warning so it doesn't fail silently.
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

if (!import.meta.env.VITE_API_URL && import.meta.env.PROD) {
  console.warn(
    '[OpsFlow] VITE_API_URL is not set. ' +
    'Set it in your deployment environment (Vercel → Settings → Environment Variables). ' +
    'Falling back to http://localhost:4000/api which will not work in production.'
  );
}

export const api = axios.create({ baseURL: apiUrl });

api.interceptors.request.use((c) => {
  const t = localStorage.getItem('erp_token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

export async function request<T>(url: string, options?: object): Promise<T> {
  const r = await api(url, options);
  return r.data.data as T;
}
