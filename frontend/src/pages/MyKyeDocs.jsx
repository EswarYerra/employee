import React, { useRef, useState, useEffect } from "react";
import DocumentChecklist from "../components/documents/DocumentChecklist";
import UploadDocumentModal from "./documents/UploadDocumentModal";
import { fetchMyKYE } from "../api/kyeApi";
import "./MyKyeDocs.css";

export default function MyKyeDocs() {
  const checklistRef = useRef();

  const [kye, setKye] = useState(null);
  const [stats, setStats] = useState({ total: 0, completed: 0 });

  // upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState(null);

  useEffect(() => {
    fetchMyKYE().then((res) => setKye(res.data));
  }, []);

  if (!kye) {
    return <div className="kye-page">Loading KYE documents...</div>;
  }

  // progress calculation
  const progressPercent =
    stats.total === 0
      ? 0
      : Math.round((stats.completed / stats.total) * 100);

  const isComplete = kye.kye_status === "verified";

  // 🔑 open upload modal (NOT file explorer)
  const handleUploadClick = (documentType) => {
    setSelectedDocType(documentType);
    setShowUploadModal(true);
  };

  // 🔄 after upload
  const handleUploaded = () => {
    setShowUploadModal(false);
    setSelectedDocType(null);
    checklistRef.current?.refresh();
  };

  return (
    <div className="kye-page">
      {/* HEADER */}
      <div className="kye-header">
        <h1>My KYE Docs</h1>
        <span
          className={`status-badge ${
            isComplete ? "complete" : "incomplete"
          }`}
        >
          {isComplete ? "COMPLETE" : "INCOMPLETE"}
        </span>
      </div>

      {/* PROGRESS */}
      <div className="kye-progress-card">
        <p>Verification Progress</p>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span>{progressPercent}%</span>
      </div>

      {/* EMPLOYEE INFO */}
      <div className="kye-info-card">
        <h3>Employee Information</h3>

        <div className="info-grid">
          <div>
            <label>Employee Code</label>
            <span>{kye.employee.employee_code}</span>
          </div>

          <div>
            <label>Employment Type</label>
            <span>{kye.employee.employment_type}</span>
          </div>

          <div>
            <label>Joining Date</label>
            <span>{kye.employee.joining_date}</span>
          </div>

          <div>
            <label>Tenant</label>
            <span>{kye.tenant.name}</span>
          </div>
        </div>
      </div>

      {/* DOCUMENT CHECKLIST */}
      <DocumentChecklist
        ref={checklistRef}
        onUpload={handleUploadClick}      // ✅ correct
        onStatsChange={setStats}          // ✅ progress update
      />

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <UploadDocumentModal
          documentType={selectedDocType}
          onClose={() => setShowUploadModal(false)}
          onUploaded={handleUploaded}
        />
      )}
    </div>
  );
}
