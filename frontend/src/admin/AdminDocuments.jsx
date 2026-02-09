import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  fetchEmployeeDocuments,
  approveDocument,
  viewDocument,
  downloadDocument,
} from "../api/adminDocumentsApi";

export default function AdminDocuments() {
  const { userId } = useParams();

  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Re-upload modal state
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState(null);
  const [reuploadReason, setReuploadReason] = useState("");

  const loadDocs = async () => {
    setLoading(true);
    try {
      const res = await fetchEmployeeDocuments(userId);
      setDocs(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) loadDocs();
  }, [userId]);

  const handleApprove = async (id, status, reason = "") => {
    try {
      await approveDocument(id, status, reason);
      setShowReasonModal(false);
      setReuploadReason("");
      setSelectedDocId(null);
      loadDocs();
    } catch (err) {
      console.error(err);
      alert("Action failed");
    }
  };

  const openReuploadModal = (docId) => {
    setSelectedDocId(docId);
    setShowReasonModal(true);
  };

  // 👁 VIEW
  const handleView = async (id) => {
    try {
      const res = await viewDocument(id);
      const blob = new Blob([res.data], {
        type: res.headers["content-type"] || "application/pdf",
      });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (err) {
      console.error(err);
      alert("Unable to view document");
    }
  };

  // ⬇ DOWNLOAD
  const handleDownload = async (id, name) => {
    try {
      const res = await downloadDocument(id);

      let filename = `${name || "document"}.pdf`;
      const disposition = res.headers["content-disposition"];
      if (disposition?.includes("filename=")) {
        filename = disposition.split("filename=")[1].replace(/"/g, "");
      }

      const blob = new Blob([res.data], {
        type: res.headers["content-type"] || "application/pdf",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 2000);
    } catch (err) {
      console.error(err);
      alert("Unable to download document");
    }
  };

  if (loading) return <p>Loading documents...</p>;

  return (
    <>
      <table className="admin-doc-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Category</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {docs.map((doc) => (
            <tr key={doc.id}>
              <td>{doc.title}</td>
              <td>{doc.category}</td>
              <td>{doc.status}</td>
              <td style={{ display: "flex", gap: "8px" }}>
                <button onClick={() => handleView(doc.id)}>👁</button>
                <button onClick={() => handleDownload(doc.id, doc.title)}>⬇</button>

                {doc.status === "PENDING" && (
                  <>
                    <button onClick={() => handleApprove(doc.id, "APPROVED")}>
                      Approve
                    </button>

                    <button onClick={() => handleApprove(doc.id, "REJECTED")}>
                      Reject
                    </button>

                    <button onClick={() => openReuploadModal(doc.id)}>
                      Request Re-upload
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* 🔴 RE-UPLOAD REASON MODAL */}
      {showReasonModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Request Re-upload</h3>

            <textarea
              placeholder="Enter reason for re-upload"
              value={reuploadReason}
              onChange={(e) => setReuploadReason(e.target.value)}
              rows={4}
              style={{ width: "100%" }}
            />

            <div style={{ marginTop: "12px", display: "flex", gap: "8px" }}>
              <button
                onClick={() => {
                  if (!reuploadReason.trim()) {
                    alert("Reason is required");
                    return;
                  }
                  handleApprove(
                    selectedDocId,
                    "REUPLOAD_REQUIRED",
                    reuploadReason
                  );
                }}
              >
                Submit
              </button>

              <button
                onClick={() => {
                  setShowReasonModal(false);
                  setReuploadReason("");
                  setSelectedDocId(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
