import axios from 'axios';

export const BACKEND_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const API = axios.create({
  baseURL: `${BACKEND_BASE_URL}/api/accounts/`,
  timeout: 15000,
});

export function clearAuthStorage() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user_role');
  localStorage.removeItem('username');
}

// Attach JWT access token to every outgoing request
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Automatically refresh an expired access token on 401 responses (supports refresh token rotation)
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry
    ) {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          const refreshResponse = await axios.post<{ access: string; refresh?: string }>(
            `${BACKEND_BASE_URL}/api/token/refresh/`,
            { refresh: refreshToken }
          );
          const newAccess = refreshResponse.data.access;
          localStorage.setItem('access_token', newAccess);
          if (refreshResponse.data.refresh) {
            localStorage.setItem('refresh_token', refreshResponse.data.refresh);
          }
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return API(originalRequest);
        } catch {
          clearAuthStorage();
          window.location.href = '/';
        }
      }
    }

    return Promise.reject(error);
  }
);

export default API;
