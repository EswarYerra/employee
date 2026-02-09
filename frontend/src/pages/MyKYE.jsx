import React, { useEffect, useState } from "react";
import { fetchMyKYE, uploadKYEDocument } from "../api/kyeApi";
import api from "../api/axios";
import "./MyKYE.css";

const DOC_TYPES = ["aadhaar", "pan", "address"];
const MIN_SIZE = 100 * 1024; // 100 KB
const MAX_SIZE = 8 * 1024 * 1024; // 8 MB

const ALLOWED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export default function MyKYE() {
  const [kye, setKye] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loadingDoc, setLoadingDoc] = useState(null);

  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const tenantName = storedUser?.tenant_name || "Tenant";

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const res = await fetchMyKYE();
    setKye(res.data);

    const docs = await api.get("/api/kye/my-documents/");
    setDocuments(docs.data);
  };

  const getDoc = (type) =>
    documents.find((d) => d.document_type === type);

  const validateFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      alert("Only PDF, DOC, DOCX files are allowed");
      return false;
    }
    if (file.size < MIN_SIZE) {
      alert("Minimum file size is 100 KB");
      return false;
    }
    if (file.size > MAX_SIZE) {
      alert("Maximum file size is 8 MB");
      return false;
    }
    return true;
  };

  const upload = async (type, file) => {
    if (!file || !validateFile(file)) return;

    setLoadingDoc(type);

    const formData = new FormData();
    formData.append("document_type", type);
    formData.append("file", file);

    try {
      await uploadKYEDocument(formData);
      await loadAll();
    } finally {
      setLoadingDoc(null);
    }
  };

  if (!kye) return <div className="kye-loading">Loading KYE…</div>;

  const progress =
    kye.kye_status === "verified" ? 100 :
    kye.kye_status === "in_progress" ? 60 : 30;

  return (
    <div className="kye-wrapper">
      <div className="kye-header">
        <div>
          <h1>Know Your Employee</h1>
          <p>Identity & compliance verification</p>
        </div>
        <span className={`kye-status-badge ${kye.kye_status}`}>
          {kye.kye_status.toUpperCase()}
        </span>
      </div>

      <div className="kye-progress-card">
        <div className="progress-text">
          Verification Progress <span>{progress}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="kye-grid">
        <div className="kye-info-card">
          <h3>Employee Information</h3>
          <div className="info-grid">
            <div><label>Employee Code</label><span>{kye.employee_code}</span></div>
            <div><label>Employment Type</label><span>{kye.employment_type}</span></div>
            <div><label>Joining Date</label><span>{kye.joining_date}</span></div>
          </div>

          <div className="kye-meta">
            <div><b>Tenant:</b> {tenantName}</div>
          </div>
        </div>

        <div className="kye-info-card">
          <h3>Uploaded Documents</h3>

          <div className="doc-cards">
            {DOC_TYPES.map((type) => {
              const doc = getDoc(type);

              return (
                <div key={type} className="doc-card">
                  <div className="doc-title">{type.toUpperCase()}</div>

                  <span className={`doc-badge ${doc?.status || "not_uploaded"}`}>
                    {doc?.status || "not uploaded"}
                  </span>

                  {doc?.status === "reupload_required" && (
                    <div className="doc-reupload-msg">
                      Admin requested re-upload
                      {doc.rejection_reason && (
                        <div className="doc-reason">
                          Reason: {doc.rejection_reason}
                        </div>
                      )}
                    </div>
                  )}

                  {(!doc || ["pending", "rejected", "reupload_required"].includes(doc.status)) && (
                    <label className="upload-btn">
                      {loadingDoc === type ? "Uploading…" : "Upload"}
                      <input
                        type="file"
                        hidden
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) upload(type, file);
                        }}
                      />
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
