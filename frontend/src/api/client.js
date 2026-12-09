import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085';

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('curovia_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem('curovia_token')) {
      localStorage.removeItem('curovia_token');
      localStorage.removeItem('curovia_user');
      window.dispatchEvent(new Event('curovia:unauthorized'));
    }
    const data = error.response?.data;
    const details = data && typeof data === 'object' ? data : {};
    return Promise.reject({ ...details, status: error.response?.status, message: details.message || error.message });
  }
);

export default client;
