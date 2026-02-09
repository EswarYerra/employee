import React, { useEffect, useMemo, useState } from "react";
import { apiUrl } from "./config/api";

const SECTION_CONFIG = [
  {
    key: "personal",
    label: "Personal",
    type: "single",
    editable: true,
    fields: [
      { name: "date_of_birth", label: "Date of Birth", type: "date" },
      { name: "gender", label: "Gender" },
      { name: "marital_status", label: "Marital Status" },
      { name: "nationality", label: "Nationality" },
      { name: "blood_group", label: "Blood Group" },
    ],
  },
  {
    key: "contact",
    label: "Contact",
    type: "single",
    editable: true,
    fields: [
      { name: "current_address", label: "Current Address", type: "textarea" },
      { name: "permanent_address", label: "Permanent Address", type: "textarea" },
      { name: "emergency_name", label: "Emergency Name" },
      { name: "emergency_relation", label: "Emergency Relation" },
      { name: "emergency_phone", label: "Emergency Phone" },
    ],
  },
  {
    key: "education",
    label: "Education",
    type: "list",
    editable: true,
    fields: [
      { name: "degree", label: "Degree" },
      { name: "institution", label: "Institution" },
      { name: "year_of_passing", label: "Year of Passing" },
      { name: "percentage", label: "Percentage", type: "number" },
    ],
  },
  {
    key: "experience",
    label: "Experience",
    type: "list",
    editable: true,
    fields: [
      { name: "company", label: "Company" },
      { name: "role", label: "Role" },
      { name: "start_date", label: "Start Date", type: "date" },
      { name: "end_date", label: "End Date", type: "date" },
    ],
  },
  {
    key: "skills",
    label: "Skills",
    type: "list",
    editable: true,
    fields: [
      { name: "skill_name", label: "Skill Name" },
      { name: "skill_level", label: "Skill Level" },
    ],
  },
  {
    key: "documents",
    label: "Documents",
    type: "list",
    editable: true,
    fields: [
      { name: "document_type", label: "Document Type" },
      { name: "file_url", label: "File URL" },
    ],
  },
  {
    key: "employment",
    label: "Employment",
    type: "single",
    editable: false,
    fields: [
      { name: "employment_type", label: "Employment Type" },
      { name: "date_of_joining", label: "Date of Joining" },
      { name: "probation_end_date", label: "Probation End Date" },
      { name: "confirmation_date", label: "Confirmation Date" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "job",
    label: "Job",
    type: "single",
    editable: false,
    fields: [
      { name: "job_title", label: "Job Title" },
      { name: "department", label: "Department" },
      { name: "designation", label: "Designation" },
      { name: "reporting_manager", label: "Reporting Manager" },
    ],
  },
  {
    key: "attendance",
    label: "Attendance",
    type: "list",
    editable: false,
    fields: [
      { name: "attendance_date", label: "Date" },
      { name: "status", label: "Status" },
      { name: "remarks", label: "Remarks" },
    ],
  },
  {
    key: "leave",
    label: "Leave",
    type: "list",
    editable: false,
    fields: [
      { name: "leave_type", label: "Leave Type" },
      { name: "start_date", label: "Start Date" },
      { name: "end_date", label: "End Date" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "payroll",
    label: "Payroll",
    type: "list",
    editable: false,
    fields: [
      { name: "pay_period", label: "Pay Period" },
      { name: "amount", label: "Amount" },
      { name: "currency", label: "Currency" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "performance",
    label: "Performance",
    type: "list",
    editable: false,
    fields: [
      { name: "review_period", label: "Review Period" },
      { name: "rating", label: "Rating" },
      { name: "notes", label: "Notes" },
    ],
  },
  {
    key: "training",
    label: "Training",
    type: "list",
    editable: false,
    fields: [
      { name: "program_name", label: "Program" },
      { name: "completion_status", label: "Status" },
      { name: "completed_on", label: "Completed On" },
    ],
  },
];

const styles = `
.employee-self-page {
  max-width: 980px;
  margin: 0 auto;
  padding: 24px 16px 40px;
  font-family: "Source Sans 3", "Segoe UI", sans-serif;
  color: #0f172a;
}

.employee-self-header {
  margin-bottom: 16px;
}

.employee-self-title {
  font-size: 24px;
  font-weight: 700;
}

.employee-self-subtitle {
  color: #64748b;
}

.employee-self-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.employee-self-tab {
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  font-weight: 600;
  cursor: pointer;
}

.employee-self-tab.active {
  background: #0f172a;
  color: #ffffff;
}

.employee-self-section {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 20px;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
}

.employee-self-section.readonly {
  background: #f8fafc;
}

.employee-self-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.employee-self-label {
  font-size: 13px;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 6px;
}

.employee-self-input,
.employee-self-textarea {
  width: 100%;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-size: 14px;
  font-family: inherit;
}

.employee-self-textarea {
  resize: vertical;
}

.employee-self-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.employee-self-btn {
  padding: 9px 16px;
  border-radius: 8px;
  border: none;
  background: #1f4fff;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

.employee-self-btn-secondary {
  padding: 9px 16px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #0f172a;
  font-weight: 600;
  cursor: pointer;
}

.employee-self-empty {
  color: #64748b;
  margin-bottom: 12px;
}

.employee-self-status {
  color: #0f172a;
  font-weight: 600;
  margin-top: 8px;
}
`;

const EmployeeSelfProfile = () => {
  const [activeTab, setActiveTab] = useState(SECTION_CONFIG[0].key);
  const [statusMessage, setStatusMessage] = useState("");
  const [data, setData] = useState(() => {
    const initialState = {};
    SECTION_CONFIG.forEach((section) => {
      initialState[section.key] = section.type === "list" ? [] : {};
    });
    return initialState;
  });
  const [drafts, setDrafts] = useState({});
  const token = localStorage.getItem("access");
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    const styleTag = document.createElement("style");
    styleTag.innerHTML = styles;
    document.head.appendChild(styleTag);
    return () => {
      document.head.removeChild(styleTag);
    };
  }, []);

  const activeSection = useMemo(
    () => SECTION_CONFIG.find((section) => section.key === activeTab),
    [activeTab]
  );

  const fetchSection = async (section) => {
    const res = await fetch(apiUrl(`/api/me/${section.key}`), {
      headers: authHeaders,
    });
    if (!res.ok) {
      setStatusMessage(`Failed to load ${section.label}`);
      return;
    }
    const json = await res.json();
    setData((prev) => ({ ...prev, [section.key]: json }));
  };

  useEffect(() => {
    if (activeSection) {
      fetchSection(activeSection).catch(() => {
        setStatusMessage(`Failed to load ${activeSection.label}`);
      });
    }
  }, [activeSection]);

  const saveSection = async (section) => {
    const payload = data[section.key];
    const res = await fetch(apiUrl(`/api/me/${section.key}`), {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setStatusMessage(`Failed to save ${section.label}`);
      return;
    }
    const json = await res.json();
    setData((prev) => ({ ...prev, [section.key]: json }));
    setStatusMessage(`${section.label} saved`);
  };

  const addListItem = async (section) => {
    const payload = drafts[section.key] || {};
    const res = await fetch(apiUrl(`/api/me/${section.key}`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setStatusMessage(`Failed to add ${section.label}`);
      return;
    }
    const json = await res.json();
    setData((prev) => ({
      ...prev,
      [section.key]: [...prev[section.key], json],
    }));
    setDrafts((prev) => ({ ...prev, [section.key]: {} }));
    setStatusMessage(`${section.label} added`);
  };

  const updateListItem = async (section, index) => {
    const payload = data[section.key][index];
    if (!payload?.id) {
      setStatusMessage("Select an item with id to update");
      return;
    }
    const res = await fetch(apiUrl(`/api/me/${section.key}/${payload.id}`), {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      setStatusMessage(`Failed to update ${section.label}`);
      return;
    }
    const json = await res.json();
    setData((prev) => {
      const updated = [...prev[section.key]];
      updated[index] = json;
      return { ...prev, [section.key]: updated };
    });
    setStatusMessage(`${section.label} updated`);
  };

  const handleSingleChange = (sectionKey, field, value) => {
    setData((prev) => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], [field]: value },
    }));
  };

  const handleListChange = (sectionKey, index, field, value) => {
    setData((prev) => {
      const updated = [...prev[sectionKey]];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, [sectionKey]: updated };
    });
  };

  const handleDraftChange = (sectionKey, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [sectionKey]: { ...prev[sectionKey], [field]: value },
    }));
  };

  const renderField = (section, field, value, onChange, readOnly = false) => {
    if (readOnly) {
      return <div>{value || "-"}</div>;
    }

    const commonProps = {
      className: field.type === "textarea" ? "employee-self-textarea" : "employee-self-input",
      value: value || "",
      onChange: (event) => onChange(event.target.value),
    };

    if (field.type === "textarea") {
      return <textarea rows={3} {...commonProps} />;
    }

    return <input type={field.type || "text"} {...commonProps} />;
  };

  const renderSingleSection = (section) => (
    <div className={`employee-self-section ${section.editable ? "" : "readonly"}`}>
      <div className="employee-self-grid">
        {section.fields.map((field) => (
          <div key={field.name}>
            <div className="employee-self-label">{field.label}</div>
            {renderField(
              section,
              field,
              data[section.key]?.[field.name],
              (value) => handleSingleChange(section.key, field.name, value),
              !section.editable
            )}
          </div>
        ))}
      </div>
      {section.editable && (
        <div className="employee-self-actions">
          <button type="button" className="employee-self-btn" onClick={() => saveSection(section)}>
            Save {section.label}
          </button>
        </div>
      )}
    </div>
  );

  const renderListSection = (section) => (
    <div className={`employee-self-section ${section.editable ? "" : "readonly"}`}>
      {data[section.key]?.length === 0 && (
        <div className="employee-self-empty">No records yet.</div>
      )}
      {data[section.key]?.map((item, index) => (
        <div key={item.id || index} style={{ marginBottom: 16 }}>
          <div className="employee-self-grid">
            {section.fields.map((field) => (
              <div key={`${field.name}-${index}`}>
                <div className="employee-self-label">{field.label}</div>
                {renderField(
                  section,
                  field,
                  item[field.name],
                  (value) => handleListChange(section.key, index, field.name, value),
                  !section.editable
                )}
              </div>
            ))}
          </div>
          {section.editable && (
            <div className="employee-self-actions">
              <button
                type="button"
                className="employee-self-btn-secondary"
                onClick={() => updateListItem(section, index)}
              >
                Save Row
              </button>
            </div>
          )}
        </div>
      ))}
      {section.editable && (
        <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
          <div className="employee-self-label" style={{ marginBottom: 8 }}>
            Add New
          </div>
          <div className="employee-self-grid">
            {section.fields.map((field) => (
              <div key={`new-${field.name}`}>
                <div className="employee-self-label">{field.label}</div>
                {renderField(
                  section,
                  field,
                  drafts[section.key]?.[field.name],
                  (value) => handleDraftChange(section.key, field.name, value)
                )}
              </div>
            ))}
          </div>
          <div className="employee-self-actions">
            <button type="button" className="employee-self-btn" onClick={() => addListItem(section)}>
              Add {section.label}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="employee-self-page">
      <div className="employee-self-header">
        <div className="employee-self-title">Employee Self Profile</div>
        <div className="employee-self-subtitle">
          Update your details and view employment information.
        </div>
        {statusMessage && <div className="employee-self-status">{statusMessage}</div>}
      </div>
      <div className="employee-self-tabs">
        {SECTION_CONFIG.map((section) => (
          <button
            key={section.key}
            type="button"
            className={`employee-self-tab ${activeTab === section.key ? "active" : ""}`}
            onClick={() => setActiveTab(section.key)}
          >
            {section.label}
          </button>
        ))}
      </div>
      {activeSection?.type === "single"
        ? renderSingleSection(activeSection)
        : renderListSection(activeSection)}
    </div>
  );
};

export default EmployeeSelfProfile;
