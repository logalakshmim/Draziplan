import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Send HTTP-only JWT cookies automatically
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

export function getReferenceImageUrl(url) {
  return url.startsWith('/uploads/')
    ? `/api/orders/uploads/${url.slice('/uploads/'.length)}`
    : url;
}

export default api;
