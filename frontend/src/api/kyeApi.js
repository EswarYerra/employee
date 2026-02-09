import api from "./axios";

export const fetchMyKYE = () => api.get("/api/kye/me/");

export const uploadKYEDocument = (formData) =>
  api.post("/api/kye/upload/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });