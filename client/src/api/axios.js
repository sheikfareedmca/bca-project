import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.includes('/auth/me') && !url.includes('/auth/login')) {
      window.dispatchEvent(new Event('icb:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const getErrorMessage = (error) => {
  const data = error?.response?.data;
  if (!data) return error?.message || 'Something went wrong. Please try again.';
  if (typeof data === 'string') return data;
  if (data.errors && Array.isArray(data.errors) && data.errors.length) return data.errors[0].message || data.message;
  return data.message || 'Something went wrong. Please try again.';
};

export default api;
