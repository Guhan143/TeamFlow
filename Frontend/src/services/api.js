import axios from "axios";
import { useAuthStore } from "../stores/authStore";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:8000/api/v1",

  headers: {
    "Content-Type": "application/json",
  },
});

// Attach JWT token to API requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;