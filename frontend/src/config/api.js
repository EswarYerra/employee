const RAW_API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
export const API_URL = RAW_API_URL.replace(/\/+$/, "");

export const apiUrl = (path = "") => {
  if (!path) return API_URL;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${API_URL}${normalized}`;
};
