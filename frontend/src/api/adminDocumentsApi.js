import api from "./axios";

// ------------------------------
// FETCH EMPLOYEE DOCUMENTS
// ------------------------------
export const fetchEmployeeDocuments = (employeeId) => {
  return api.get("/api/documents/", {
    params: {
      owner_type: "EMPLOYEE",
      owner_id: employeeId,
    },
  });
};

// ------------------------------
// APPROVE / REJECT / REQUEST RE-UPLOAD
// ------------------------------
export const approveDocument = (id, status, reason = "") => {
  return api.post(`/api/documents/${id}/approve/`, {
    status,
    reason, // 🔑 required for REUPLOAD_REQUIRED
  });
};

// ------------------------------
// 👁 VIEW DOCUMENT (INLINE)
// ------------------------------
export const viewDocument = (id) => {
  return api.get(`/api/documents/${id}/view/`, {
    responseType: "blob",
  });
};

// ------------------------------
// ⬇ DOWNLOAD DOCUMENT
// ------------------------------
export const downloadDocument = (id) => {
  return api.get(`/api/documents/${id}/download/`, {
    responseType: "blob",
  });
};
