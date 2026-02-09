import React from "react";
import { verifyKYEDocument } from "../api/kyeApi";

export default function AdminKYE({ document }) {
  const update = async (status) => {
    await verifyKYEDocument(document.id, { status });
    alert("Updated");
  };

  return (
    <div>
      <span>{document.document_type}</span>
      <span>{document.status}</span>
      <button onClick={() => update("approved")}>Approve</button>
      <button onClick={() => update("rejected")}>Reject</button>
    </div>
  );
}