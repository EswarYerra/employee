import React, { useRef, useState } from "react";
import UploadDocumentModal from "./UploadDocumentModal";
import DocumentChecklist from "../../components/documents/DocumentChecklist";
import "./MyDocuments.css";

export default function MyDocuments() {
  const [showUpload, setShowUpload] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState(null);
  const checklistRef = useRef();

  return (
    <div className="my-documents">
      <h2 style={{ marginBottom: "16px" }}>My Documents</h2>

      <DocumentChecklist
        ref={checklistRef}
        onUpload={(docType) => {
          setSelectedDocType(docType);
          setShowUpload(true);
        }}
      />

      {showUpload && (
        <UploadDocumentModal
          documentType={selectedDocType}
          onClose={() => {
            setShowUpload(false);
            setSelectedDocType(null);
          }}
          onUploaded={() => {
            setShowUpload(false);
            setSelectedDocType(null);
            checklistRef.current?.refresh(); // 🔑 refresh checklist
          }}
        />
      )}
    </div>
  );
}
