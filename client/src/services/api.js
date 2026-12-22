import axios from 'axios';

// Auth uses an httpOnly cookie set by the server, so no token is ever stored in JavaScript or localStorage.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', withCredentials: true, timeout: 15000 });

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const isAuthCall = url.startsWith('/auth/login') || url.startsWith('/auth/register') || url.startsWith('/auth/me') || url.startsWith('/auth/forgot') || url.startsWith('/auth/reset');
    const status = err.response?.status;
    const message = err.response?.data?.message || '';
    if (status === 401 && !isAuthCall) window.dispatchEvent(new CustomEvent('auth:expired', { detail: 'Your session has expired. Please log in again' }));
    else if (status === 403 && /deactivated/i.test(message) && !isAuthCall) window.dispatchEvent(new CustomEvent('auth:expired', { detail: 'Your account has been deactivated' }));
    return Promise.reject(err);
  }
);

export const errorMessage = (err) =>
  err.response?.data?.message || (err.code === 'ECONNABORTED' ? 'The server took too long to respond' : err.request ? 'Cannot reach the server. Is the API running?' : err.message) || 'Something went wrong';

export const fieldErrors = (err) =>
  Object.fromEntries((err.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
