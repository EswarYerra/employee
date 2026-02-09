import React, { useCallback, useEffect, useMemo, useState } from "react";
import { apiUrl } from "./config/api";

const SECTION_CONFIG = [
  {
    key: "employee",
    label: "Employes",
    endpoint: "employee",
    type: "single",
    fields: [
      { name: "employee_code", label: "Employee Code" },
      { name: "first_name", label: "First Name" },
      { name: "last_name", label: "Last Name" },
      { name: "email", label: "Email", type: "email" },
      { name: "phone", label: "Phone" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "personal",
    label: "Personal",
    endpoint: "personal",
    type: "single",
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
    endpoint: "contact",
    type: "single",
    fields: [
      { name: "current_address", label: "Current Address", type: "textarea" },
      { name: "permanent_address", label: "Permanent Address", type: "textarea" },
      { name: "emergency_name", label: "Emergency Name" },
      { name: "emergency_relation", label: "Emergency Relation" },
      { name: "emergency_phone", label: "Emergency Phone" },
    ],
  },
  {
    key: "employment",
    label: "Employment",
    endpoint: "employment",
    type: "single",
    fields: [
      { name: "employment_type", label: "Employment Type" },
      { name: "date_of_joining", label: "Date of Joining", type: "date" },
      { name: "probation_end_date", label: "Probation End Date", type: "date" },
      { name: "confirmation_date", label: "Confirmation Date", type: "date" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "job",
    label: "Job",
    endpoint: "job",
    type: "single",
    fields: [
      { name: "job_title", label: "Job Title" },
      { name: "department", label: "Department" },
      { name: "designation", label: "Designation" },
      { name: "reporting_manager", label: "Reporting Manager" },
    ],
  },
  {
    key: "org",
    label: "Org",
    endpoint: "org",
    type: "single",
    fields: [
      { name: "company", label: "Company" },
      { name: "business_unit", label: "Business Unit" },
      { name: "location", label: "Location" },
      { name: "cost_center", label: "Cost Center" },
    ],
  },
  {
    key: "compensation",
    label: "Compensation",
    endpoint: "compensation",
    type: "single",
    fields: [
      { name: "salary_structure", label: "Salary Structure" },
      { name: "basic_salary", label: "Basic Salary", type: "number" },
      { name: "allowances", label: "Allowances", type: "number" },
      { name: "currency", label: "Currency" },
    ],
  },
  {
    key: "bank",
    label: "Bank",
    endpoint: "bank",
    type: "single",
    fields: [
      { name: "bank_name", label: "Bank Name" },
      { name: "account_number", label: "Account Number" },
      { name: "ifsc_code", label: "IFSC Code" },
      { name: "branch", label: "Branch" },
    ],
  },
  {
    key: "tax",
    label: "Tax",
    endpoint: "tax",
    type: "single",
    fields: [
      { name: "pan_number", label: "PAN Number" },
      { name: "tax_regime", label: "Tax Regime" },
    ],
  },
  {
    key: "statutory",
    label: "Statutory",
    endpoint: "statutory",
    type: "single",
    fields: [
      { name: "aadhaar", label: "Aadhaar" },
      { name: "pf_number", label: "PF Number" },
      { name: "esi_number", label: "ESI Number" },
    ],
  },
  {
    key: "attendance_config",
    label: "Attendance",
    endpoint: "attendance-config",
    type: "single",
    fields: [
      { name: "shift_type", label: "Shift Type" },
      { name: "work_hours", label: "Work Hours" },
    ],
  },
  {
    key: "payroll_config",
    label: "Payroll",
    endpoint: "payroll-config",
    type: "single",
    fields: [
      { name: "payroll_type", label: "Payroll Type" },
      { name: "pay_cycle", label: "Pay Cycle" },
    ],
  },
  {
    key: "exit",
    label: "Exit",
    endpoint: "exit",
    type: "single",
    fields: [
      { name: "exit_date", label: "Exit Date", type: "date" },
      { name: "exit_reason", label: "Exit Reason", type: "textarea" },
      { name: "status", label: "Status" },
    ],
  },
  {
    key: "education",
    label: "Education",
    endpoint: "education",
    type: "list",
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
    endpoint: "experience",
    type: "list",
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
    endpoint: "skills",
    type: "list",
    fields: [
      { name: "skill_name", label: "Skill Name" },
      { name: "skill_level", label: "Skill Level" },
    ],
  },
  {
    key: "documents",
    label: "Documents",
    endpoint: "documents",
    type: "list",
    fields: [
      { name: "document_type", label: "Document Type" },
      { name: "file_url", label: "File URL" },
    ],
  },
  {
    key: "leave_policy",
    label: "Leave Policy",
    endpoint: "leave-policy",
    type: "list",
    fields: [
      { name: "policy_name", label: "Policy Name" },
      { name: "effective_from", label: "Effective From", type: "date" },
      { name: "effective_to", label: "Effective To", type: "date" },
    ],
  },
  {
    key: "performance",
    label: "Performance",
    endpoint: "performance",
    type: "list",
    fields: [
      { name: "review_period", label: "Review Period" },
      { name: "rating", label: "Rating" },
      { name: "notes", label: "Notes", type: "textarea" },
    ],
  },
  {
    key: "training",
    label: "Training",
    endpoint: "training",
    type: "list",
    fields: [
      { name: "program_name", label: "Program Name" },
      { name: "completion_status", label: "Completion Status" },
      { name: "completed_on", label: "Completed On", type: "date" },
    ],
  },
  {
    key: "assets",
    label: "Assets",
    endpoint: "assets",
    type: "list",
    fields: [
      { name: "asset_name", label: "Asset Name" },
      { name: "asset_code", label: "Asset Code" },
      { name: "assigned_on", label: "Assigned On", type: "date" },
      { name: "returned_on", label: "Returned On", type: "date" },
    ],
  },
  {
    key: "access_roles",
    label: "Access Roles",
    endpoint: "access-roles",
    type: "list",
    fields: [
      { name: "role_name", label: "Role Name" },
      { name: "access_level", label: "Access Level" },
    ],
  },
  {
    key: "audit_logs",
    label: "Audit Logs",
    endpoint: "audit-logs",
    type: "list",
    fields: [
      { name: "action", label: "Action" },
      { name: "performed_by", label: "Performed By" },
      { name: "performed_at", label: "Performed At", type: "datetime-local" },
      { name: "details", label: "Details", type: "textarea" },
    ],
  },
];

const AdminEmployeeProfile = ({ employeeId, embedded = false, showIdInput = true }) => {
  const defaultId = employeeId || "";
  const [activeTab, setActiveTab] = useState(SECTION_CONFIG[0].key);
  const [currentEmployeeId, setCurrentEmployeeId] = useState(defaultId);
  const [employeeData, setEmployeeData] = useState(() => {
    const initialState = {};
    SECTION_CONFIG.forEach((section) => {
      initialState[section.key] = section.type === "list" ? [] : {};
    });
    return initialState;
  });
  const [listDrafts, setListDrafts] = useState({});
  const [statusMessage, setStatusMessage] = useState("");

  const token = localStorage.getItem("access");
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const activeSection = useMemo(
    () => SECTION_CONFIG.find((section) => section.key === activeTab),
    [activeTab]
  );

  const fetchSection = useCallback(
    async (section) => {
      if (!currentEmployeeId) {
        return;
      }
      const res = await fetch(
        apiUrl(`/api/admin/employees/${currentEmployeeId}/${section.endpoint}`),
        { headers: authHeaders }
      );
      if (!res.ok) {
        setStatusMessage(`Failed to fetch ${section.label}`);
        return;
      }
      const data = await res.json();
      setEmployeeData((prev) => ({
        ...prev,
        [section.key]: data,
      }));
    },
    [currentEmployeeId, authHeaders]
  );

  useEffect(() => {
    if (employeeId && employeeId !== currentEmployeeId) {
      setCurrentEmployeeId(employeeId);
    }
  }, [employeeId, currentEmployeeId]);

  useEffect(() => {
    if (activeSection) {
      fetchSection(activeSection).catch(() => {
        setStatusMessage(`Failed to load ${activeSection.label}`);
      });
    }
  }, [activeSection, fetchSection]);

  const saveSection = async (section) => {
    if (!currentEmployeeId) {
      setStatusMessage("Employee ID is required");
      return;
    }
    const payload = employeeData[section.key];
    const res = await fetch(
      apiUrl(`/api/admin/employees/${currentEmployeeId}/${section.endpoint}`),
      {
        method: "PUT",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json", ...authHeaders },
      }
    );
    if (!res.ok) {
      setStatusMessage(`Failed to save ${section.label}`);
      return;
    }
    const data = await res.json();
    setEmployeeData((prev) => ({ ...prev, [section.key]: data }));
    setStatusMessage(`${section.label} saved`);
  };

  const addListItem = async (section) => {
    if (!currentEmployeeId) {
      setStatusMessage("Employee ID is required");
      return;
    }
    const payload = listDrafts[section.key] || {};
    const res = await fetch(
      apiUrl(`/api/admin/employees/${currentEmployeeId}/${section.endpoint}`),
      {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json", ...authHeaders },
      }
    );
    if (!res.ok) {
      setStatusMessage(`Failed to add ${section.label}`);
      return;
    }
    const data = await res.json();
    setEmployeeData((prev) => ({
      ...prev,
      [section.key]: [...prev[section.key], data],
    }));
    setListDrafts((prev) => ({ ...prev, [section.key]: {} }));
    setStatusMessage(`${section.label} added`);
  };

  const updateListItem = async (section, index) => {
    if (!currentEmployeeId) {
      setStatusMessage("Employee ID is required");
      return;
    }
    const payload = employeeData[section.key][index];
    const res = await fetch(
      apiUrl(`/api/admin/employees/${currentEmployeeId}/${section.endpoint}`),
      {
        method: "PUT",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json", ...authHeaders },
      }
    );
    if (!res.ok) {
      setStatusMessage(`Failed to update ${section.label}`);
      return;
    }
    const data = await res.json();
    setEmployeeData((prev) => {
      const updated = [...prev[section.key]];
      updated[index] = data;
      return { ...prev, [section.key]: updated };
    });
    setStatusMessage(`${section.label} updated`);
  };

  const handleSingleChange = (sectionKey, field, value) => {
    setEmployeeData((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [field]: value,
      },
    }));
  };

  const handleListChange = (sectionKey, index, field, value) => {
    setEmployeeData((prev) => {
      const updated = [...prev[sectionKey]];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, [sectionKey]: updated };
    });
  };

  const handleDraftChange = (sectionKey, field, value) => {
    setListDrafts((prev) => ({
      ...prev,
      [sectionKey]: {
        ...prev[sectionKey],
        [field]: value,
      },
    }));
  };

  const renderField = (field, value, onChange) => {
    const commonProps = {
      value: value || "",
      onChange: (event) => onChange(event.target.value),
    };

    if (field.type === "textarea") {
      return <textarea rows={3} {...commonProps} />;
    }

    return <input type={field.type || "text"} {...commonProps} />;
  };

  const renderSingleSection = (section) => (
    <div className="profile-card">
      <h3 className="edit-subsection-title">{section.label}</h3>
      <div className="edit-form-grid">
        {section.fields.map((field) => (
          <div className="edit-form-group" key={field.name}>
            <label>{field.label}</label>
            {renderField(
              field,
              employeeData[section.key]?.[field.name],
              (value) => handleSingleChange(section.key, field.name, value)
            )}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 16 }}>
        <button type="button" className="save-btn" onClick={() => saveSection(section)}>
          Save {section.label}
        </button>
      </div>
    </div>
  );

  const renderListSection = (section) => (
    <div className="profile-card">
      <h3 className="edit-subsection-title">{section.label}</h3>
      {employeeData[section.key]?.length === 0 && (
        <p className="vp-loading">No records yet.</p>
      )}
      {employeeData[section.key]?.map((item, index) => (
        <div key={item.id || index} style={{ marginBottom: 16 }}>
          <div className="edit-form-grid">
            {section.fields.map((field) => (
              <div className="edit-form-group" key={`${field.name}-${index}`}>
                <label>{field.label}</label>
                {renderField(
                  field,
                  item[field.name],
                  (value) => handleListChange(section.key, index, field.name, value)
                )}
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="save-btn"
              onClick={() => updateListItem(section, index)}
            >
              Save Row
            </button>
          </div>
        </div>
      ))}
      <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
        <div className="edit-subsection-title">Add New</div>
        <div className="edit-form-grid">
          {section.fields.map((field) => (
            <div className="edit-form-group" key={`new-${field.name}`}>
              <label>{field.label}</label>
              {renderField(
                field,
                listDrafts[section.key]?.[field.name],
                (value) => handleDraftChange(section.key, field.name, value)
              )}
            </div>
          ))}
        </div>
        <div style={{ marginTop: 12 }}>
          <button type="button" className="save-btn" onClick={() => addListItem(section)}>
            Add {section.label}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="view-profile-page">
      {!embedded && (
        <div className="view-profile-header">
          <h2>Admin Employee Profile</h2>
          {showIdInput && (
            <div className="header-actions">
              <input
                style={{ maxWidth: 220 }}
                value={currentEmployeeId}
                onChange={(event) => setCurrentEmployeeId(event.target.value)}
                placeholder="Enter ID"
              />
              <button
                type="button"
                className="edit-btn"
                onClick={() => activeSection && fetchSection(activeSection)}
              >
                Load
              </button>
            </div>
          )}
          {statusMessage && <div className="vp-error">{statusMessage}</div>}
        </div>
      )}
      {embedded && statusMessage && <div className="vp-error">{statusMessage}</div>}
      <div className="profile-card">
        <div className="header-actions">
          {SECTION_CONFIG.map((section) => (
            <button
              key={section.key}
              type="button"
              onClick={() => setActiveTab(section.key)}
              className={activeTab === section.key ? "edit-btn" : "pass-btn"}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>
      {activeSection?.type === "single"
        ? renderSingleSection(activeSection)
        : renderListSection(activeSection)}
    </div>
  );
};

export default AdminEmployeeProfile;



