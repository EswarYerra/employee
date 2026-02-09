import React, { useEffect, useState } from "react";
import api from "../api/axios";
import "./AdminKYE.css";

export default function AdminKYE() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    loadDocs();
  }, []);

  const loadDocs = async () => {
    setLoading(true);
    const res = await api.get("/api/kye/admin/documents/");
    setDocs(res.data);
    setLoading(false);
  };

  const approve = async (id) => {
    await api.post(`/api/kye/admin/documents/${id}/approve/`);
    loadDocs();
  };

  const reject = async (id) => {
    if (!reason.trim()) {
      alert("Rejection reason is required");
      return;
    }

    const endpoint =
  docs.find(d => d.id === id)?.status === "approved"
    ? `/api/kye/admin/documents/${id}/reupload/`
    : `/api/kye/admin/documents/${id}/reject/`;

await api.post(endpoint, { reason });

    setRejectingId(null);
    setReason("");
    loadDocs();
  };

  if (loading) return <p>Loading KYE documents…</p>;

  return (
    <div className="admin-kye-wrapper">
      <h2>KYE Document Approvals</h2>
      <p className="subtitle">
        Review and verify employee identity documents
      </p>

      <div className="kye-table">
        <div className="kye-header-row">
          <span>User</span>
          <span>Employee Code</span>
          <span>Document</span>
          <span>Status</span>
          <span>Action</span>
        </div>

        {docs.length === 0 && (
          <div className="kye-empty">No pending documents</div>
        )}

        {docs.map((doc) => (
          <div key={doc.id} className="kye-row">
            <span>{doc.user_name}</span>
            <span>{doc.employee_code}</span>
            <span>{doc.document_type.toUpperCase()}</span>

            <span className={`status ${doc.status}`}>
              {doc.status}
            </span>

            <span>
  {/* PENDING */}
  {doc.status === "pending" && (
    <>
      <button
        className="approve-btn"
        onClick={() => approve(doc.id)}
      >
        Approve
      </button>

      <button
        className="reject-btn"
        onClick={() => setRejectingId(doc.id)}
      >
        Reject
      </button>
    </>
  )}

  {/* APPROVED */}
  {doc.status === "approved" && (
    <button
      className="reject-btn"
      onClick={() => setRejectingId(doc.id)}
    >
      Request Re-upload
    </button>
  )}

  {/* REUPLOAD REQUIRED */}
  {doc.status === "reupload_required" && (
    <span className="info-text">
      Waiting for user re-upload
    </span>
  )}

  {/* REJECTED → NOTHING */}
  
  {/* FALLBACK */}
  {!["pending", "approved", "reupload_required", "rejected"].includes(doc.status) && "—"}
</span>



            {rejectingId === doc.id && (
              <div className="reject-box">
                <textarea
                  placeholder="Enter rejection reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <div className="reject-actions">
                  <button
                    className="reject-btn"
                    onClick={() => reject(doc.id)}
                  >
                    Confirm Reject
                  </button>
                  <button
                    className="cancel-btn"
                    onClick={() => setRejectingId(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}