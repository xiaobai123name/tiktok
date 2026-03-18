import axios from "axios";

const AUTH_EXPIRED_EVENT = "tikflow:auth-expired";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api"
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("tikflow-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.localStorage.removeItem("tikflow-token");
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

export const authExpiredEvent = AUTH_EXPIRED_EVENT;

