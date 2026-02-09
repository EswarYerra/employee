import React, { useState } from "react";
import { uploadDocument } from "../../api/documentsApi";
import "./UploadDocumentModal.css";


export default function UploadDocumentModal({
  documentType,
  onClose,
  onUploaded,
}) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!documentType) return null;

const handleSubmit = async (e) => {
  e.preventDefault();

  if (!file) {
    alert("Please select a file");
    return;
  }

  const user = JSON.parse(localStorage.getItem("user"));

  const formData = new FormData();
  formData.append("file", file);
  formData.append("document_type", documentType.document_type_id);
  formData.append("title", documentType.name);
  formData.append("category", documentType.category);
  formData.append("owner_type", "EMPLOYEE");
  formData.append("owner_id", user.id); // ✅ FIX

  setLoading(true);
  try {
    await uploadDocument(formData);
    onUploaded(); // refresh will now WORK
  } catch (err) {
    console.error("Upload failed", err);
    alert("Upload failed");
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h3>Upload {documentType.name}</h3>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "8px" }}>
            <strong>Category:</strong> {documentType.category}
          </div>

          <div style={{ marginBottom: "8px" }}>
            <strong>Mandatory:</strong>{" "}
            {documentType.is_mandatory ? "Yes" : "No"}
          </div>

          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0])}
          />

          <div className="modal-actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={loading}>
              {loading ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
