import axios from "axios";
import { API_BASE_URL, HR_BASE_URL } from "../config/apiConfig";

export const TOKEN_KEY = "omca_hr_token";
export const USER_KEY = "omca_hr_user";
export const PERMS_KEY = "omca_hr_permissions";

export const getStoredToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || localStorage.getItem("token");
  } catch {
    return null;
  }
};

const attachAuth = (config) => {
  const token = getStoredToken();
  if (token) {
    config.headers = config.headers || {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
};

const handleAuthError = (error) => {
  if (error?.response?.status === 401) {
    // Only clear if we are not on the login call itself
    const url = error?.config?.url || "";
    if (!url.endsWith("/login")) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(PERMS_KEY);
      const loginPath = `${process.env.PUBLIC_URL || ""}/`;
      if (window.location.pathname !== loginPath) {
        window.location.href = loginPath;
      }
    }
  }
  return Promise.reject(error);
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

export const hrClient = axios.create({
  baseURL: HR_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(attachAuth);
hrClient.interceptors.request.use(attachAuth);
hrClient.interceptors.response.use((res) => res, handleAuthError);
apiClient.interceptors.response.use((res) => res, handleAuthError);
