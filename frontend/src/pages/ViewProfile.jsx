// frontend/src/pages/ViewProfile.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ViewProfilePage.css";
import axios from "axios";
import { API_URL, apiUrl } from "../config/api";
import defaultAvatar from "../assets/react.svg";


function ViewProfile() {
  const [user, setUser] = useState({});
  const [address, setAddress] = useState({});
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [canEditProfile, setCanEditProfile] = useState(false);
  const [canChangePassword, setCanChangePassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [photoBust, setPhotoBust] = useState(Date.now());
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(
    localStorage.getItem("profile_photo_url") || ""
  );
  const [profileData, setProfileData] = useState({
    personal: {},
    contact: {},
    education: [],
    experience: [],
    skills: [],
    documents: [],
    employment: {},
    job: {},
    attendance: [],
    leave: [],
    payroll: [],
    performance: [],
    training: [],
  });


  const token = localStorage.getItem("access");
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");

  const navigate = useNavigate();
  const { userId } = useParams();

  const isViewingOtherUser = !!userId;

  // compute admin flag from stored user; NOT in deps
  const isAdminLoggedIn = (() => {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
      return !!storedUser?.is_admin;
    } catch {
      return false;
    }
  })();

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    return `${date.getDate()}-${months[date.getMonth()]}-${date.getFullYear()}`;
  };

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const fetchSelfSection = async (key) => {
    const res = await axios.get(apiUrl(`/api/me/${key}`), {
      headers: authHeaders,
    });
    return res.data;
  };

  const fetchProfileMeta = async () => {
    const res = await axios.get(apiUrl("/api/me/profile"), {
      headers: authHeaders,
    });
    return res.data;
  };

  const loadSelfProfile = async () => {
    const sectionKeys = [
      "personal",
      "contact",
      "education",
      "experience",
      "skills",
      "documents",
      "employment",
      "job",
      "attendance",
      "leave",
      "payroll",
      "performance",
      "training",
    ];

    const results = await Promise.all(
      sectionKeys.map(async (key) => {
        try {
          const data = await fetchSelfSection(key);
          return [key, data];
        } catch (err) {
          console.error(`[ViewProfile] self ${key} fetch failed:`, err);
          return [key, Array.isArray(profileData[key]) ? [] : {}];
        }
      })
    );

    const next = { ...profileData };
    results.forEach(([key, data]) => {
      next[key] = data;
    });
    try {
      const meta = await fetchProfileMeta();
      next.personal = {
        ...next.personal,
        profile_photo_url: meta?.profile_photo_url || "",
      };
      if (meta?.profile_photo_url) {
        setProfilePhotoUrl(meta.profile_photo_url);
        localStorage.setItem("profile_photo_url", meta.profile_photo_url);
      }
    } catch (err) {
      console.error("[ViewProfile] profile meta fetch failed:", err);
    }
    setProfileData(next);
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg("");

    const fetchData = async () => {
      try {
        // 1) read storedUser once here
        let storedUser;
        try {
          storedUser = JSON.parse(localStorage.getItem("user") || "{}");
        } catch {
          storedUser = {};
        }

        // 2) fetch user (self or other)
        const userUrl = isViewingOtherUser
          ? apiUrl(`/api/auth/admin/users/${userId}/`)
          : apiUrl("/api/auth/profile/");

        const userRes = await axios.get(userUrl, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const fetchedUser = userRes.data;
        setUser(fetchedUser);

        // PLAN FLAGS:
        // 1) prefer subscription on fetchedUser
        // 2) fallback to local stored user

        // 3) subscription / plan flags
        let editFlag = false;
        let passFlag = false;

        if (fetchedUser?.subscription) {
          editFlag = !!fetchedUser.subscription.can_edit_profile;
          passFlag = !!fetchedUser.subscription.can_change_password;
        } else if (storedUser?.subscription) {
          editFlag = !!storedUser.subscription.can_edit_profile;
          passFlag = !!storedUser.subscription.can_change_password;
        }

        setCanEditProfile(editFlag);
        setCanChangePassword(passFlag);

        // 4) address (only for self) â€“ ignore errors
        if (!isViewingOtherUser) {
          try {
            const addrRes = await axios.get(apiUrl("/api/addresses/"), {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (!cancelled) {
              const arr = Array.isArray(addrRes.data) ? addrRes.data : [];
              if (arr.length > 0) setAddress(arr[0]);
            }
          } catch (err) {
            console.error("[ViewProfile] address fetch failed:", err);
            // don't set global error, just skip address
          }
        }

        // 5) departments â€“ with auth header
        try {
          const deptRes = await axios.get(apiUrl("/api/auth/departments/"), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!cancelled) {
            setDepartments(deptRes.data || []);
          }
        } catch (err) {
          console.error("[ViewProfile] departments fetch failed:", err);
        }

        // 6) roles â€“ with auth header
        try {
          const rolesRes = await axios.get(apiUrl("/api/auth/roles/"), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!cancelled) {
            setRoles(rolesRes.data || []);
          }
        } catch (err) {
          console.error("[ViewProfile] roles fetch failed:", err);
        }

        if (!isViewingOtherUser) {
          try {
            await loadSelfProfile();
          } catch (err) {
            console.error("[ViewProfile] self profile load failed:", err);
          }
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        console.error("[ViewProfile] unexpected error:", err);
        if (!cancelled) {
          setErrorMsg("Something went wrong while loading profile.");
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [token, navigate, isViewingOtherUser, userId]);

const getDepartmentName = () => user.department_name || "";
const getRoleName = () => user.role_name || "";


  const handleEdit = () => {
    if (isAdminLoggedIn) navigate("/admin/profile/edit");
    else navigate("/edit-profile");
  };

  const handleChangePassword = () => {
    if (isAdminLoggedIn) navigate("/admin/change-password");
    else navigate("/change-password");
  };

  const handleBackToDashboard = () => navigate("/admin/dashboard");

  const displayValue = (value) => {
    if (Array.isArray(value)) {
      return value
        .map((item) => item?.name || item?.title || item?.id || "")
        .filter(Boolean)
        .join(", ");
    }
    if (value === null || value === undefined) return "";
    return String(value);
  };

  const resolveMediaUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${API_URL}${url}`;
  };

  useEffect(() => {
    if (profileData.personal?.profile_photo_url || profilePhotoUrl) {
      setPhotoBust(Date.now());
    }
  }, [profileData.personal?.profile_photo_url, profilePhotoUrl]);

  if (!token) {
    return null; // already redirected in effect
  }

  return (
    <div className="view-profile-page">
      {/* Simple loading & error banners */}
      {loading && <p className="vp-loading">{/*loading....*/}</p>}
      {!loading && errorMsg && <p className="vp-error">{errorMsg}</p>}

      <div className="view-profile-header">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src={
              (resolveMediaUrl(profileData.personal?.profile_photo_url || profilePhotoUrl) &&
                `${resolveMediaUrl(profileData.personal?.profile_photo_url || profilePhotoUrl)}?t=${photoBust}`) ||
              defaultAvatar
            }
            alt="Profile"
            width="64"
            height="64"
          />
          <h2>
            {isViewingOtherUser
              ? `User Profile: ${user.username}`
              : "Your Profile"}
          </h2>
        </div>

        <div className="header-actions">
          {!isViewingOtherUser && (
            <>
              {(isAdminLoggedIn || canEditProfile) && (
                <button className="edit-btn" onClick={handleEdit}>
                  Edit Details
                </button>
              )}
              {(isAdminLoggedIn || canChangePassword) && (
                <button className="pass-btn" onClick={handleChangePassword}>
                  Change Password
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="profile-card">
        <h3 className="edit-subsection-title">Account Information</h3>
        <div className="edit-form-grid">
          <div className="edit-form-group">
            <label>Department</label>
            <input readOnly value={getDepartmentName()} />
          </div>

          <div className="edit-form-group">
            <label>Role</label>
            <input readOnly value={getRoleName()} />
          </div>

          <div className="edit-form-group">
            <label>Status</label>
            <input readOnly value={user.is_active ? "Active" : "Inactive"} />
          </div>

          <div className="edit-form-group">
            <label>Date Joined</label>
            <input readOnly value={formatDate(user.date_joined)} />
          </div>
        </div>
      </div>

      <div className="profile-card">
        <h3 className="edit-subsection-title">Personal Details</h3>
        <div className="edit-form-grid">
          <div className="edit-form-group">
            <label>Username</label>
            <input readOnly value={user.username || ""} />
          </div>

          <div className="edit-form-group">
            <label>First Name</label>
            <input readOnly value={user.first_name || ""} />
          </div>

          <div className="edit-form-group">
            <label>Last Name</label>
            <input readOnly value={user.last_name || ""} />
          </div>

          <div className="edit-form-group">
            <label>Phone</label>
            <input readOnly value={user.phone || ""} />
          </div>

          <div className="edit-form-group">
            <label>Email</label>
            <input readOnly value={user.email || ""} />
          </div>
        </div>
      </div>

      {!isViewingOtherUser && (
        <>
          <div className="profile-card">
            <h3 className="edit-subsection-title">Address Details</h3>
            <div className="edit-form-grid">
              {[
                { key: "house_flat", label: "Flat/House No" },
                { key: "street", label: "Street" },
                { key: "landmark", label: "Landmark" },
                { key: "area", label: "Area" },
                { key: "district", label: "District" },
                { key: "city", label: "City" },
                { key: "state", label: "State" },
                { key: "postal_code", label: "Postal Code" },
                { key: "country", label: "Country" },
              ].map(({ key, label }) => (
                <div className="edit-form-group" key={key}>
                  <label>{label}</label>
                  <input readOnly value={address[key] || ""} />
                </div>
              ))}
            </div>
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Contact Details</h3>
            <div className="edit-form-grid">
              {[
                { key: "current_address", label: "Current Address" },
                { key: "permanent_address", label: "Permanent Address" },
                { key: "emergency_name", label: "Emergency Contact Name" },
                { key: "emergency_relation", label: "Emergency Relation" },
                { key: "emergency_phone", label: "Emergency Phone" },
              ].map(({ key, label }) => (
                <div className="edit-form-group" key={key}>
                  <label>{label}</label>
                  <input readOnly value={profileData.contact?.[key] || ""} />
                </div>
              ))}
            </div>
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Education</h3>
            {profileData.education?.length === 0 && (
              <p className="vp-loading">No education records yet.</p>
            )}
            {(profileData.education || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "degree", label: "Degree" },
                  { key: "institution", label: "Institution" },
                  { key: "year_of_passing", label: "Year of Passing" },
                  { key: "percentage", label: "Percentage" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={item[key] || ""} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Work Experience</h3>
            {profileData.experience?.length === 0 && (
              <p className="vp-loading">No experience records yet.</p>
            )}
            {(profileData.experience || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "company", label: "Company" },
                  { key: "role", label: "Role" },
                  { key: "start_date", label: "Start Date" },
                  { key: "end_date", label: "End Date" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={item[key] || ""} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Skills</h3>
            {profileData.skills?.length === 0 && (
              <p className="vp-loading">No skills added yet.</p>
            )}
            {(profileData.skills || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "skill_name", label: "Skill Name" },
                  { key: "skill_level", label: "Skill Level" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={item[key] || ""} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Documents</h3>
            {(profileData.documents || []).length === 0 && (
              <p className="vp-loading">No documents uploaded.</p>
            )}
            {(profileData.documents || []).length > 0 && (
              <div className="edit-form-grid" style={{ marginTop: 16 }}>
                {(profileData.documents || []).map((doc, index) => (
                  <div className="edit-form-group" key={doc.id || index}>
                    <label>{doc.document_type || "Document"}</label>
                    <input readOnly value={doc.file_url || doc.file || ""} />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Employment Details</h3>
            <div className="edit-form-grid">
              {[
                { key: "employment_type", label: "Employment Type" },
                { key: "date_of_joining", label: "Date of Joining" },
                { key: "probation_end_date", label: "Probation End Date" },
                { key: "confirmation_date", label: "Confirmation Date" },
                { key: "status", label: "Status" },
              ].map(({ key, label }) => (
                <div className="edit-form-group" key={`employment-${key}`}>
                  <label>{label}</label>
                  <input readOnly value={displayValue(profileData.employment?.[key])} />
                </div>
              ))}
            </div>
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Job Information</h3>
            <div className="edit-form-grid">
              {[
                { key: "job_title", label: "Job Title" },
                { key: "department", label: "Department" },
                { key: "designation", label: "Designation" },
                { key: "reporting_manager", label: "Reporting Manager" },
              ].map(({ key, label }) => (
                <div className="edit-form-group" key={`job-${key}`}>
                  <label>{label}</label>
                  <input readOnly value={displayValue(profileData.job?.[key])} />
                </div>
              ))}
            </div>
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Attendance</h3>
            {profileData.attendance?.length === 0 && (
              <p className="vp-loading">No attendance records yet.</p>
            )}
            {(profileData.attendance || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "attendance_date", label: "Date" },
                  { key: "status", label: "Status" },
                  { key: "remarks", label: "Remarks" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`attendance-${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={displayValue(item?.[key])} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Leave</h3>
            {profileData.leave?.length === 0 && (
              <p className="vp-loading">No leave history yet.</p>
            )}
            {(profileData.leave || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "leave_type", label: "Leave Type" },
                  { key: "start_date", label: "Start Date" },
                  { key: "end_date", label: "End Date" },
                  { key: "status", label: "Status" },
                  { key: "reason", label: "Reason" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`leave-${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={displayValue(item?.[key])} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Payroll</h3>
            {profileData.payroll?.length === 0 && (
              <p className="vp-loading">No payroll records yet.</p>
            )}
            {(profileData.payroll || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "pay_period", label: "Pay Period" },
                  { key: "amount", label: "Amount" },
                  { key: "currency", label: "Currency" },
                  { key: "status", label: "Status" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`payroll-${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={displayValue(item?.[key])} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Performance</h3>
            {profileData.performance?.length === 0 && (
              <p className="vp-loading">No performance records yet.</p>
            )}
            {(profileData.performance || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "review_period", label: "Review Period" },
                  { key: "rating", label: "Rating" },
                  { key: "notes", label: "Notes" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`performance-${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={displayValue(item?.[key])} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="profile-card">
            <h3 className="edit-subsection-title">Training</h3>
            {profileData.training?.length === 0 && (
              <p className="vp-loading">No training records yet.</p>
            )}
            {(profileData.training || []).map((item, index) => (
              <div className="edit-form-grid" key={item.id || index}>
                {[
                  { key: "program_name", label: "Program" },
                  { key: "completion_status", label: "Status" },
                  { key: "completed_on", label: "Completed On" },
                ].map(({ key, label }) => (
                  <div className="edit-form-group" key={`training-${key}-${index}`}>
                    <label>{label}</label>
                    <input readOnly value={displayValue(item?.[key])} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </>
      )}

      {isAdminLoggedIn && (
        <div className="bottom-action">
          <button className="back-btn" onClick={handleBackToDashboard}>
            Back to Dashboard
          </button>
        </div>
      )}
    </div>
  );
}

export default ViewProfile;


