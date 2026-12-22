import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

const TOKEN_KEY = 'aia_access_token';
const REFRESH_KEY = 'aia_refresh_token';
const USER_KEY = 'aia_user';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  getUser: () => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSession: ({ accessToken, refreshToken, user }) => {
    if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshingPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !original.url?.includes('/auth/login') &&
      !original.url?.includes('/auth/refresh')
    ) {
      const refreshToken = tokenStorage.getRefresh();
      if (refreshToken) {
        original._retry = true;
        try {
          if (!refreshingPromise) {
            refreshingPromise = axios
              .post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
              .finally(() => {
                refreshingPromise = null;
              });
          }
          const res = await refreshingPromise;
          const payload = res.data?.data;
          if (payload?.accessToken) {
            tokenStorage.setSession(payload);
            original.headers.Authorization = `Bearer ${payload.accessToken}`;
            return apiClient(original);
          }
        } catch {
          tokenStorage.clear();
          window.dispatchEvent(new Event('auth:expired'));
        }
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'Operation failed') {
  const data = err?.response?.data;
  if (data?.errors) {
    return Object.entries(data.errors)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
  }
  return data?.message || err?.message || fallback;
}

export default apiClient;
