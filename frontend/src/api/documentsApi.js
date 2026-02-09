import api from "../axiosConfig";

// ------------------------------
// LIST DOCUMENTS (optional use)
// ------------------------------
export const fetchMyDocuments = () => {
  return api.get("/api/documents/");
};

// ------------------------------
// UPLOAD DOCUMENT
// ------------------------------
export const uploadDocument = (formData) => {
  return api.post("/api/documents/upload/", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
};

// ------------------------------
// VIEW DOCUMENT (INLINE)
// ------------------------------
export const viewDocument = (id) => {
  return api.get(`/api/documents/${id}/view/`, {
    responseType: "blob",
  });
};

// ------------------------------
// DOWNLOAD DOCUMENT (FORCE)
// ------------------------------
export const downloadDocument = (id) => {
  return api.get(`/api/documents/${id}/download/`, {
    responseType: "blob",
  });
};

// ------------------------------
// DOCUMENT CHECKLIST
// ------------------------------
export const fetchDocumentChecklist = () => {
  return api.get("/api/documents/checklist/");
};
