import React, {
  useEffect,
  useState,
  forwardRef,
  useImperativeHandle,
} from "react";
import {
  fetchDocumentChecklist,
  viewDocument,
  downloadDocument,
} from "../../api/documentsApi";
import "./DocumentChecklist.css";

const DocumentChecklist = forwardRef(({ onUpload ,onStatsChange }, ref) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadChecklist = async () => {
    try {
      const res = await fetchDocumentChecklist();
      const data = res.data || [];
      setItems(data);

      // ✅ CALCULATE STATS
      const total = data.length;
      const completed = data.filter(
        (d) => d.status === "APPROVED"
      ).length;

      onStatsChange?.({ total, completed });
    } catch (err) {
      console.error("Failed to load checklist", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChecklist();
  }, []);

  // 🔑 expose refresh method to parent
  useImperativeHandle(ref, () => ({
    refresh: loadChecklist,
  }));

  // 👁 VIEW
  const handleView = async (docId) => {
    if (!docId) return;

    try {
      const res = await viewDocument(docId);
      const blob = new Blob([res.data], {
        type: res.headers["content-type"] || "application/pdf",
      });
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");

      setTimeout(() => window.URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error("View failed", err);
      alert("Unable to view document");
    }
  };

  // ⬇ DOWNLOAD
  const handleDownload = async (docId) => {
    try {
      const res = await downloadDocument(docId);

      let filename = "document.pdf";
      const disposition = res.headers["content-disposition"];
      if (disposition?.includes("filename=")) {
        filename = disposition.split("filename=")[1].replace(/"/g, "");
      }

      const blob = new Blob([res.data], {
        type: res.headers["content-type"] || "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.setAttribute("download", filename);
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        a.remove();
      }, 2000);
    } catch (err) {
      console.error(err);
      alert("Unable to download document");
    }
  };

  if (loading) return <p>Loading document checklist...</p>;

  return (
    <table className="doc-table">
      <thead>
        <tr>
          <th>Document</th>
          <th>Category</th>
          <th>Mandatory</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {items.map((item) => {
          const status = (item.status || "MISSING").toUpperCase();
          const lifecycle = item.lifecycle_status;

          return (
            <tr key={item.document_type_id}>
              <td>{item.name}</td>
              <td>{item.category}</td>
              <td>{item.is_mandatory ? "Yes" : "No"}</td>

              {/* STATUS */}
              <td>
                <span className={`status ${status.toLowerCase()}`}>
                  {status}
                </span>

                {lifecycle === "ARCHIVED" && (
                  <div className="archived-badge">
                    ARCHIVED (Read-only)
                  </div>
                )}

                {status === "REUPLOAD_REQUIRED" && item.reupload_reason && (
                  <div className="reupload-reason">
                    <strong>Reason:</strong> {item.reupload_reason}
                  </div>
                )}
              </td>

              {/* ACTIONS */}
              <td style={{ display: "flex", gap: "8px" }}>
                {/* Upload / Re-upload */}
                {["MISSING", "REUPLOAD_REQUIRED", "EXPIRED"].includes(status) &&
                  lifecycle !== "ARCHIVED" && (
                    <button onClick={() => onUpload(item)}>
                      {status === "REUPLOAD_REQUIRED"
                        ? "Re-upload"
                        : "Upload"}
                    </button>
                  )}

                {/* View / Download */}
                {item.document_id &&
                  ["PENDING", "APPROVED"].includes(status) &&
                  lifecycle !== "ARCHIVED" && (
                    <>
                      <button onClick={() => handleView(item.document_id)}>
                        👁
                      </button>
                      <button onClick={() => handleDownload(item.document_id)}>
                        ⬇
                      </button>
                    </>
                  )}

                {/* Archived → View only */}
                {item.document_id && lifecycle === "ARCHIVED" && (
                  <button onClick={() => handleView(item.document_id)}>
                    👁 View
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
});

export default DocumentChecklist;
