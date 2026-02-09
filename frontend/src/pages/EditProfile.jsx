// frontend/src/pages/EditProfilePage.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import "./EditProfilePage.css";
import { API_URL, apiUrl } from "../config/api";

// ==============================
//  EDIT PROFILE PAGE
// ==============================

export default function EditProfilePage({ isAdminRoute = false, adminUserId = null }) {
  const [user, setUser] = useState({});
  const [address, setAddress] = useState({});
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [filteredRoles, setFilteredRoles] = useState([]);

  const [tables, setTables] = useState({
    user_error: [],
    user_validation: [],
    user_information: [],
  });

  const [errors, setErrors] = useState({});
  const [loadingPinLookup, setLoadingPinLookup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [validationRules, setValidationRules] = useState({});
  const [photoBust, setPhotoBust] = useState(Date.now());
  const [profileData, setProfileData] = useState({
    personal: {},
    contact: {},
    education: [],
    experience: [],
    skills: [],
    documents: [],
    employment: {},
    job: {},
    attendance: {},
    leave: {},
    payroll: {},
    performance: {},
    training: {},
  });
  const [drafts, setDrafts] = useState({
    education: {},
    experience: {},
    skills: {},
    documents: {},
  });

  const token = localStorage.getItem("access");
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminEditingUser = Boolean(adminUserId);
  const isAdminView = location.pathname.startsWith("/admin") || isAdminRoute || isAdminEditingUser;
  const isUserStyleEdit = !isAdminView || isAdminEditingUser;
  const redirectTo = isAdminEditingUser ? "/admin/users" : isAdminView ? "/admin/profile" : "/profile";

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const userProfileUrl = isAdminEditingUser
    ? apiUrl(`/api/auth/admin/users/${adminUserId}/`)
    : apiUrl("/api/auth/profile/");
  const addressListUrl = isAdminEditingUser
    ? apiUrl(`/api/addresses/?user=${adminUserId}`)
    : apiUrl("/api/addresses/");
  const employeeSectionUrl = (key) =>
    isAdminEditingUser
      ? apiUrl(`/api/admin/users/${adminUserId}/employee/${key}`)
      : apiUrl(`/api/me/${key}`);
  const profileMetaUrl = isAdminEditingUser
    ? apiUrl(`/api/admin/users/${adminUserId}/employee/profile`)
    : apiUrl("/api/me/profile");
  const profilePhotoUrl = isAdminEditingUser
    ? apiUrl(`/api/admin/users/${adminUserId}/employee/profile-photo`)
    : apiUrl("/api/me/profile-photo");

  // ------------------ REGEX ------------------
  const NAME_RE = /^[A-Za-z\s]+$/;
  const USERNAME_RE = /^[A-Za-z0-9_]+$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^[0-9]{10}$/;
  const ALNUM_SPACE_HYPHEN = /^[A-Za-z0-9\s-,]+$/;
  const ALNUM_ONLY = /^[A-Za-z0-9]+$/;

  // ------------------ MESSAGE SYSTEM ------------------
  const fetchBackendMessage = async (code, type) => {
    try {
      const cached = localStorage.getItem(`${type}_${code}`);
      if (cached) return cached;

      const res = await fetch(
        apiUrl(`/api/auth/messages/${type}/${code}/`)
      );
      if (res.ok) {
        const data = await res.json();
        const msg = data?.message || "";
        if (msg) localStorage.setItem(`${type}_${code}`, msg);
        return msg;
      }
    } catch {
      console.warn("Message fetch failed", code, type);
    }
    return "";
  };

  const getErrorText = async (code) => {
    const list = tables.user_error;
    const row = list.find(
      (x) => (x.error_code || "").toUpperCase() === code.toUpperCase()
    );
    return row?.error_message || (await fetchBackendMessage(code, "error"));
  };

  const getValidationText = async (code) => {
    const list = tables.user_validation;
    const row = list.find(
      (x) =>
        (x.validation_code || "").toUpperCase() === code.toUpperCase()
    );
    return (
      row?.validation_message ||
      (await fetchBackendMessage(code, "validation"))
    );
  };

  const getInfoText = async (code) => {
    const list = tables.user_information;
    const row = list.find(
      (x) =>
        (x.information_code || "").toUpperCase() === code.toUpperCase()
    );
    return (
      row?.information_text ||
      (await fetchBackendMessage(code, "information"))
    );
  };

  // ------------------ LOAD MESSAGE TABLES ------------------
  useEffect(() => {
    const loadTables = async () => {
      try {
        const e = JSON.parse(localStorage.getItem("user_error") || "[]");
        const v = JSON.parse(localStorage.getItem("user_validation") || "[]");
        const i = JSON.parse(localStorage.getItem("user_information") || "[]");

        if (e.length || v.length || i.length) {
          setTables({
            user_error: e,
            user_validation: v,
            user_information: i,
          });
        } else {
          const res = await fetch(
            apiUrl("/api/auth/messages/")
          );
          if (res.ok) {
            const data = await res.json();
            setTables(data);

            localStorage.setItem(
              "user_error",
              JSON.stringify(data.user_error || [])
            );
            localStorage.setItem(
              "user_validation",
              JSON.stringify(data.user_validation || [])
            );
            localStorage.setItem(
              "user_information",
              JSON.stringify(data.user_information || [])
            );
          }
        }
      } catch {
        console.error("Table load fail");
      }
    };
    loadTables();
  }, []);

  // ------------------ LOAD USER + ADDRESS + DEPTS + ROLES ------------------
  useEffect(() => {
    if (!token) return navigate("/login");

    const loadAll = async () => {
      try {
        const userRes = await axios.get(
          userProfileUrl,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setUser(userRes.data);

        // address
        const addrRes = await axios.get(
          addressListUrl,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (Array.isArray(addrRes.data) && addrRes.data.length > 0)
          setAddress(addrRes.data[0]);
        else if (addrRes.data && typeof addrRes.data === "object")
          setAddress(addrRes.data);

        // departments + roles
        const deptRes = await axios.get(
          apiUrl("/api/auth/departments/")
        );
        const rolesRes = await axios.get(
          apiUrl("/api/auth/roles/")
        );

        setDepartments(deptRes.data || []);
        setRoles(rolesRes.data || []);

        try {
          await loadSelfProfile();
        } catch (err) {
          console.error("[EditProfile] self profile load failed:", err);
        }
      } catch {
        console.error("Load error");
      }
    };

    loadAll();
  }, [navigate, token, adminUserId, userProfileUrl, addressListUrl]);

  useEffect(() => {
    const loadValidations = async () => {
      try {
      const res = await axios.get(apiUrl("/api/me/profile-validations"), {
        headers: { Authorization: `Bearer ${token}` },
      });
        setValidationRules(res.data || {});
      } catch (err) {
        console.error("[EditProfile] profile validations fetch failed:", err);
      }
    };

    if (token) {
      loadValidations();
    }
  }, [token]);

  // ------------------ FILTER ROLES ------------------
  useEffect(() => {
    if (user.department) {
      setFilteredRoles(
        roles.filter(
          (r) => String(r.department) === String(user.department)
        )
      );
    } else {
      setFilteredRoles([]);
    }
  }, [user.department, roles]);

  // ------------------ VALIDATION ------------------
  const validatePersonalField = async (name, value) => {
    let msg = "";
    const v = String(value || "").trim();

    if (!v) msg = await getValidationText("VA002");
    else if (
      (name === "first_name" || name === "last_name") &&
      !NAME_RE.test(v)
    )
      msg = await getValidationText("VA001");
    else if (name === "username" && !USERNAME_RE.test(v))
      msg = await getValidationText("VA003");
    else if (name === "email" && !EMAIL_RE.test(v))
      msg = await getValidationText("VA005");

    // -----------------------------------------
    // 🔥 PHONE FIX (YOU ASKED FOR EA009 HERE)
    // -----------------------------------------
    else if (name === "phone" && !PHONE_RE.test(v))
      msg = await getErrorText("EA009");
    // -----------------------------------------

    setErrors((p) => ({ ...p, [name]: msg }));
    return !msg;
  };

  const validateAddressField = async (name, value) => {
    let msg = "";
    const v = String(value || "");

    if (name === "landmark") {
      if (v && !ALNUM_SPACE_HYPHEN.test(v))
        msg = await getErrorText("EA003");
    } else if (name === "postal_code") {
      if (!v.trim()) msg = await getErrorText("EA008");
      else if (!ALNUM_ONLY.test(v)) msg = await getErrorText("EA005");
      else if (v.length < 4 || v.length > 10)
        msg = await getErrorText("EA006");
    } else {
      if (!v.trim()) msg = await getErrorText("EA004");
      else if (!ALNUM_SPACE_HYPHEN.test(v))
        msg = await getErrorText("EA003");
    }

    setErrors((p) => ({ ...p, [name]: msg }));
    return !msg;
  };

  // ------------------ POSTAL LOOKUP ------------------
  const lookupPostalCode = async (
    postalCodeValue,
    countryValue = address.country || "India"
  ) => {
    try {
      setLoadingPinLookup(true);

      if (!postalCodeValue || postalCodeValue.length < 4) {
        const msg = await getErrorText("EA006");
        setErrors((p) => ({ ...p, postal_code: msg }));
        return;
      }

      // India POST
      if (countryValue === "India") {
        try {
          const res = await fetch(
            `https://api.postalpincode.in/pincode/${postalCodeValue}`
          );
          const data = await res.json();

          if (Array.isArray(data) && data[0]?.Status === "Success") {
            const info = data[0].PostOffice?.[0];
            if (info) {
              setAddress((prev) => ({
                ...prev,
                district: info.District,
                state: info.State,
                city: info.Name,
                country: "India",
              }));
              setErrors((p) => ({ ...p, postal_code: "" }));
              return;
            }
          }
        } catch {}
      }

      // fallback
      const res = await fetch(
        `https://api.zippopotam.us/${(
          countryValue || "us"
        ).toLowerCase()}/${postalCodeValue}`
      );

      if (!res.ok) {
        const msg = await getErrorText("EA007");
        setErrors((p) => ({ ...p, postal_code: msg }));
        return;
      }

      const data = await res.json();
      const place = data.places?.[0];

      if (place) {
        setAddress((prev) => ({
          ...prev,
          city: place["place name"],
          state: place["state"],
          country: data["country"],
        }));
        setErrors((p) => ({ ...p, postal_code: "" }));
      } else {
        const msg = await getErrorText("EA006");
        setErrors((p) => ({ ...p, postal_code: msg }));
      }
    } catch {
      const msg = await getErrorText("EA007");
      setErrors((p) => ({ ...p, postal_code: msg }));
    } finally {
      setLoadingPinLookup(false);
    }
  };


  const fetchSelfSection = async (key) => {
    const res = await axios.get(employeeSectionUrl(key), {
      headers: authHeaders,
    });
    return res.data;
  };

  const fetchProfileMeta = async () => {
    const res = await axios.get(profileMetaUrl, {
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
          console.error(`[EditProfile] self ${key} fetch failed:`, err);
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
    } catch (err) {
      console.error("[EditProfile] profile meta fetch failed:", err);
    }
    setProfileData(next);
  };

  const saveSelfSection = async (key) => {
    const payload = profileData[key];
    const res = await axios.put(employeeSectionUrl(key), payload, {
      headers: { ...authHeaders, "Content-Type": "application/json" },
    });
    setProfileData((prev) => ({ ...prev, [key]: res.data }));
  };

  const addSelfListItem = async (key) => {
    const payload = drafts[key] || {};
    const res = await axios.post(employeeSectionUrl(key), payload, {
      headers: { ...authHeaders, "Content-Type": "application/json" },
    });
    setProfileData((prev) => ({
      ...prev,
      [key]: [...(prev[key] || []), res.data],
    }));
    setDrafts((prev) => ({ ...prev, [key]: {} }));
  };

  const updateSelfListItem = async (key, item) => {
    const res = await axios.put(employeeSectionUrl(key), item, {
      headers: { ...authHeaders, "Content-Type": "application/json" },
    });
    setProfileData((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((row) =>
        row.id === res.data.id ? res.data : row
      ),
    }));
  };

  const uploadDocument = async () => {
    const payload = drafts.documents || {};
    const body = {
      document_type: payload.document_type || "",
      file_url: payload.file ? payload.file.name : payload.file_url || "",
    };

    const res = await axios.post(employeeSectionUrl("documents"), body, {
      headers: { ...authHeaders, "Content-Type": "application/json" },
    });

    setProfileData((prev) => ({
      ...prev,
      documents: [...(prev.documents || []), res.data],
    }));
    setDrafts((prev) => ({ ...prev, documents: {} }));
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const rule = getRule("personal", "profile_photo");
    const errorKey = makeErrorKey("personal", "profile_photo");
    setErrors((p) => ({ ...p, [errorKey]: "" }));

    const allowedTypes = rule?.allowed_types
      ? rule.allowed_types.split(",").map((t) => t.trim())
      : [];
    const maxSizeMb = rule?.max_size_mb || 0;

    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      setErrors((p) => ({ ...p, [errorKey]: rule?.error_message || "" }));
      return;
    }

    if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
      setErrors((p) => ({ ...p, [errorKey]: rule?.error_message || "" }));
      return;
    }

    const formData = new FormData();
    formData.append("photo", file);

    try {
      const res = await axios.post(
        profilePhotoUrl,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProfileData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          profile_photo_url: res.data?.profile_photo_url || "",
        },
      }));
      if (res.data?.profile_photo_url) {
        localStorage.setItem("profile_photo_url", res.data.profile_photo_url);
      }
      setSuccessMsg("Profile photo updated.");
    } catch (err) {
      console.error("[EditProfile] profile photo upload failed:", err);
      const errorKey = makeErrorKey("personal", "profile_photo");
      setErrors((p) => ({ ...p, [errorKey]: rule?.error_message || "" }));
    }
  };

  const updateSingleField = (section, field, value) => {
    setProfileData((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
  };

  const updateListField = (section, index, field, value) => {
    setProfileData((prev) => {
      const nextList = Array.isArray(prev[section]) ? [...prev[section]] : [];
      nextList[index] = { ...nextList[index], [field]: value };
      return { ...prev, [section]: nextList };
    });
  };

  const updateDraftField = (section, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
  };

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
    if (profileData.personal?.profile_photo_url) {
      setPhotoBust(Date.now());
    }
  }, [profileData.personal?.profile_photo_url]);

  const getRule = (section, field) =>
    validationRules?.[section]?.[field] || null;

  const makeErrorKey = (section, field, index) =>
    index === undefined ? `${section}.${field}` : `${section}.${field}.${index}`;

  const validateField = (section, field, value, index) => {
    const rule = getRule(section, field);
    if (!rule) return true;

    const key = makeErrorKey(section, field, index);
    const errorMessage = rule.error_message || "";
    const normalized = value === null || value === undefined ? "" : String(value);

    if (rule.is_required && !normalized.trim()) {
      setErrors((p) => ({ ...p, [key]: errorMessage }));
      return false;
    }

    if (rule.min_length && normalized.length < rule.min_length) {
      setErrors((p) => ({ ...p, [key]: errorMessage }));
      return false;
    }

    if (rule.max_length && normalized.length > rule.max_length) {
      setErrors((p) => ({ ...p, [key]: errorMessage }));
      return false;
    }

    if (rule.regex_pattern) {
      try {
        const regex = new RegExp(rule.regex_pattern);
        if (!regex.test(normalized)) {
          setErrors((p) => ({ ...p, [key]: errorMessage }));
          return false;
        }
      } catch {
        // invalid regex in DB; skip
      }
    }

    setErrors((p) => ({ ...p, [key]: "" }));
    return true;
  };

  const validateFileField = (section, field, file, index) => {
    const rule = getRule(section, field);
    if (!rule || !file) return true;
    const key = makeErrorKey(section, field, index);
    const allowedTypes = rule.allowed_types
      ? rule.allowed_types.split(",").map((t) => t.trim())
      : [];
    const maxSizeMb = rule.max_size_mb || 0;

    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      setErrors((p) => ({ ...p, [key]: rule.error_message || "" }));
      return false;
    }
    if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
      setErrors((p) => ({ ...p, [key]: rule.error_message || "" }));
      return false;
    }

    setErrors((p) => ({ ...p, [key]: "" }));
    return true;
  };

  // ------------------ HANDLERS ------------------
  const handleChangeUser = async (e) => {
    const { name, value } = e.target;
    setUser((p) => ({ ...p, [name]: value }));
    if (["first_name", "last_name", "username", "email", "phone"].includes(name)) {
      if (isUserStyleEdit) {
        validateField("personal", name, value);
      } else {
        await validatePersonalField(name, value);
      }
    }
  };

  const handleChangeAddress = async (e) => {
    const { name, value } = e.target;
    setAddress((p) => ({ ...p, [name]: value }));

    if (name === "postal_code") {
      await validateAddressField(name, value);
      if (value.length >= 4)
        lookupPostalCode(value, address.country);
    } else {
      await validateAddressField(name, value);
    }
  };

  const validateAll = async () => {
    const personal = ["username", "first_name", "last_name", "phone", "email"];
    const addr = [
      "house_flat",
      "street",
      "area",
      "district",
      "city",
      "state",
      "postal_code",
      "country",
    ];

    if (isUserStyleEdit) {
      const okPersonal = personal.map((f) =>
        validateField("personal", f, user[f] || "")
      );
      const okAddress = await Promise.all(
        addr.map((f) => validateAddressField(f, address[f] || ""))
      );
      return [...okPersonal, ...okAddress].every(Boolean);
    }

    const okPersonal = await Promise.all(
      personal.map((f) => validatePersonalField(f, user[f] || ""))
    );
    const okAddress = await Promise.all(
      addr.map((f) => validateAddressField(f, address[f] || ""))
    );

    return [...okPersonal, ...okAddress].every(Boolean);
  };

  // ------------------ SAVE ------------------
const handleSave = async () => {
  setSuccessMsg("");
  setErrors({});

  if (!(await validateAll())) return;

  setSaving(true);
  try {
    // ✅ ONLY editable fields
    const profilePayload = {
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      username: user.username || "",
      email: user.email || "",
      phone: user.phone || "",
    };

    // ✅ PATCH profile
    await axios.patch(
      userProfileUrl,
      profilePayload,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    
    // sync employee core profile
    try {
      await axios.put(
        profileMetaUrl,
        {
          first_name: user.first_name || "",
          last_name: user.last_name || "",
          email: user.email || "",
          phone: user.phone || "",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (err) {
      console.error("[EditProfile] employee profile sync failed:", err);
    }

    // sync employee personal info
    try {
      const personalPayload = {
        date_of_birth: profileData.personal?.date_of_birth || null,
        gender: profileData.personal?.gender || "",
        marital_status: profileData.personal?.marital_status || "",
        nationality: profileData.personal?.nationality || "",
        blood_group: profileData.personal?.blood_group || "",
      };
      const personalRes = await axios.put(
        employeeSectionUrl("personal"),
        personalPayload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProfileData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          ...personalRes.data,
        },
      }));
    } catch (err) {
      console.error("[EditProfile] personal info save failed:", err);
    }

    // sync employee contact info
    try {
      const contactPayload = {
        current_address: profileData.contact?.current_address || "",
        permanent_address: profileData.contact?.permanent_address || "",
        emergency_name: profileData.contact?.emergency_name || "",
        emergency_relation: profileData.contact?.emergency_relation || "",
        emergency_phone: profileData.contact?.emergency_phone || "",
      };
      const contactRes = await axios.put(
        employeeSectionUrl("contact"),
        contactPayload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProfileData((prev) => ({
        ...prev,
        contact: {
          ...prev.contact,
          ...contactRes.data,
        },
      }));
    } catch (err) {
      console.error("[EditProfile] contact info save failed:", err);
    }

    // ✅ Save address
    const addrUrl = address.id
      ? apiUrl(`/api/addresses/${address.id}/`)
      : apiUrl("/api/addresses/");

    const addrPayload = isAdminEditingUser ? { ...address, user: adminUserId } : address;
    await axios({
      method: address.id ? "put" : "post",
      url: addrUrl,
      data: addrPayload,
      headers: { Authorization: `Bearer ${token}` },
    });

    // ✅ success message
    const msg = await getInfoText(address.id ? "IA004" : "IA001");
    setSuccessMsg(msg);
    // ? refresh profile meta (photo url)
    try {
      const meta = await fetchProfileMeta();
      setProfileData((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          profile_photo_url: meta?.profile_photo_url || "",
        },
      }));
      if (meta?.profile_photo_url) {
        localStorage.setItem("profile_photo_url", meta.profile_photo_url);
      }
    } catch (err) {
      console.error("[EditProfile] profile meta refresh failed:", err);
    }

    // ✅ FORCE redirect to profile page
    setTimeout(() => {
      window.location.replace(redirectTo);
    }, 700);

  } catch (err) {
    console.error("SAVE FAILED:", err?.response?.data || err);

    if (err?.response?.data) {
      setErrors({ general: "Validation failed. Please check fields." });
    } else {
      setErrors({ general: "Server error. Try again." });
    }
  } finally {
    setSaving(false);
  }
};

  // ------------------ LOGOUT ------------------
  const handleLogout = async () => {
    try {
      const res = await fetch(apiUrl("/api/auth/messages/"));
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("user_error", JSON.stringify(data.user_error || []));
        localStorage.setItem("user_validation", JSON.stringify(data.user_validation || []));
        localStorage.setItem("user_information", JSON.stringify(data.user_information || []));
      }
    } catch {}

    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user_error");
    localStorage.removeItem("user_information");
    localStorage.removeItem("user_validation");
    localStorage.removeItem("messages_loaded");
    navigate("/login");
  };

  // ------------------ RENDER ------------------
  return (
    <div className="edit-profile-page">
      <div className="edit-profile-header">
        <h2>
          {isAdminEditingUser
            ? `Edit User: ${user.username || ""}`
            : "Edit Profile"}
        </h2>

        <div style={{ display: "flex", gap: "8px" }}>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="edit-profile-content">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSave();
          }}
          noValidate
        >
          {/* ACCOUNT INFO */}
          <div className="edit-profile-card">
            <h3>Account Information</h3>
            <div className="edit-form-grid">
              {/* Department */}
              <div className="edit-form-group">
                <label>Department</label>
                <select
                  name="department"
                  value={user.department || ""}
                  onChange={(e) =>
                    setUser((p) => ({
                      ...p,
                      department: Number(e.target.value),
                      role: "",
                    }))
                  }
                  disabled={!isAdminView}
                >
                  <option value="">Select</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Role */}
              <div className="edit-form-group">
                <label>Role</label>
                <select
                  name="role"
                  value={user.role || ""}
                  onChange={(e) =>
                    setUser((p) => ({
                      ...p,
                      role: Number(e.target.value),
                    }))
                  }
                  disabled={!isAdminView}
                >
                  <option value="">Select Role</option>
                  {filteredRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.role_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div className="edit-form-group">
                <label>Status</label>
                <select
                  name="is_active"
                  value={user.is_active ? "Active" : "Inactive"}
                  onChange={(e) =>
                    setUser((prev) => ({
                      ...prev,
                      is_active: e.target.value === "Active",
                    }))
                  }
                  disabled={!isAdminView}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* PERSONAL INFO */}
          <div className="edit-profile-card">
            <h3>Personal Details</h3>
            <div className="edit-form-grid">
              {["username", "first_name", "last_name", "phone", "email"].map(
                (field) => (
                  <div className="edit-form-group" key={field}>
                    <label>{field.replace("_", " ").toUpperCase()}</label>
                    <input
                      name={field}
                      value={user[field] || ""}
                      onChange={handleChangeUser}
                      onBlur={(e) => {
                        if (isUserStyleEdit) {
                          validateField("personal", field, e.target.value);
                        } else {
                          validatePersonalField(field, e.target.value);
                        }
                      }}
                      placeholder={getRule("personal", field)?.placeholder_text || ""}
                    />
                    {(errors[makeErrorKey("personal", field)] || errors[field]) && (
                      <div className="error-text">
                        {errors[makeErrorKey("personal", field)] || errors[field]}
                      </div>
                    )}
                  </div>
                )
              )}
              {isUserStyleEdit && (
                <div className="edit-form-group">
                  <label>Profile Photo</label>
                  {profileData.personal?.profile_photo_url && (
                    <img
                      src={`${resolveMediaUrl(profileData.personal.profile_photo_url)}?t=${photoBust}`}
                      alt="Profile"
                      width="64"
                      height="64"
                    />
                  )}
                  <input type="file" accept="image/*" onChange={handlePhotoChange} />
                  {errors[makeErrorKey("personal", "profile_photo")] && (
                    <div className="error-text">
                      {errors[makeErrorKey("personal", "profile_photo")]}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ADDRESS INFO */}
          <div className="edit-profile-card">
            <h3>Address Details</h3>
            <div className="edit-form-grid">
              {[
                "house_flat",
                "street",
                "landmark",
                "area",
                "district",
                "city",
                "state",
                "postal_code",
                "country",
              ].map((key) => (
                <div className="edit-form-group" key={key}>
                  <label>
                    {key.replace("_", " ").toUpperCase()}
                    {key === "postal_code" && loadingPinLookup && (
                      <span className="lookup"> (Checking...) </span>
                    )}
                  </label>

                  <input
                    name={key}
                    value={address[key] || ""}
                    onChange={handleChangeAddress}
                    onBlur={(e) =>
                      validateAddressField(key, e.target.value)
                    }
                  />

                  {errors[key] && (
                    <div className="error-text">{errors[key]}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {isUserStyleEdit && (
            <>
              <div className="edit-profile-card">
                <h3>Contact Details</h3>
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
                      <input
                        value={profileData.contact?.[key] || ""}
                        onChange={(event) => {
                          updateSingleField("contact", key, event.target.value);
                          validateField("contact", key, event.target.value);
                        }}
                        onBlur={(event) => {
                          validateField("contact", key, event.target.value);
                        }}
                        placeholder={getRule("contact", key)?.placeholder_text || ""}
                      />
                      {errors[makeErrorKey("contact", key)] && (
                        <div className="error-text">
                          {errors[makeErrorKey("contact", key)]}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Save Contact Details disabled for now */}
                {/* <button
                  type="button"
                  className="save-btn"
                  onClick={() => saveSelfSection("contact")}
                >
                  Save Contact Details
                </button> */}
              </div>

              <div className="edit-profile-card">
                <h3>Education</h3>
                {(profileData.education || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No education records yet." />
                    </div>
                  </div>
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
                        <input
                          value={item[key] || ""}
                          onChange={(event) => {
                            updateListField("education", index, key, event.target.value);
                            validateField("education", key, event.target.value, index);
                          }}
                          onBlur={(event) => {
                            validateField("education", key, event.target.value, index);
                          }}
                          placeholder={getRule("education", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("education", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("education", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Save Row disabled for now */}
                    {/* <button
                      type="button"
                      className="save-btn"
                      onClick={() => updateSelfListItem("education", item)}
                    >
                      Save Row
                    </button> */}
                  </div>
                ))}
                <div className="edit-form-grid">
                  {[
                    { key: "degree", label: "Degree" },
                    { key: "institution", label: "Institution" },
                    { key: "year_of_passing", label: "Year of Passing" },
                    { key: "percentage", label: "Percentage" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`new-edu-${key}`}>
                      <label>{label}</label>
                      <input
                        value={drafts.education?.[key] || ""}
                        onChange={(event) => {
                          updateDraftField("education", key, event.target.value);
                          validateField("education", key, event.target.value, "new");
                        }}
                        onBlur={(event) => {
                          validateField("education", key, event.target.value, "new");
                        }}
                        placeholder={getRule("education", key)?.placeholder_text || ""}
                      />
                      {errors[makeErrorKey("education", key, "new")] && (
                        <div className="error-text">
                          {errors[makeErrorKey("education", key, "new")]}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Add Education disabled for now */}
                {/* <button
                  type="button"
                  className="save-btn"
                  onClick={() => addSelfListItem("education")}
                >
                  Add Education
                </button> */}
              </div>

              <div className="edit-profile-card">
                <h3>Work Experience</h3>
                {(profileData.experience || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No experience records yet." />
                    </div>
                  </div>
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
                        <input
                          value={item[key] || ""}
                          onChange={(event) => {
                            updateListField("experience", index, key, event.target.value);
                            validateField("experience", key, event.target.value, index);
                          }}
                          onBlur={(event) => {
                            validateField("experience", key, event.target.value, index);
                          }}
                          placeholder={getRule("experience", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("experience", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("experience", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Save Row disabled for now */}
                    {/* <button
                      type="button"
                      className="save-btn"
                      onClick={() => updateSelfListItem("experience", item)}
                    >
                      Save Row
                    </button> */}
                  </div>
                ))}
                <div className="edit-form-grid">
                  {[
                    { key: "company", label: "Company" },
                    { key: "role", label: "Role" },
                    { key: "start_date", label: "Start Date" },
                    { key: "end_date", label: "End Date" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`new-exp-${key}`}>
                      <label>{label}</label>
                      <input
                        value={drafts.experience?.[key] || ""}
                        onChange={(event) => {
                          updateDraftField("experience", key, event.target.value);
                          validateField("experience", key, event.target.value, "new");
                        }}
                        onBlur={(event) => {
                          validateField("experience", key, event.target.value, "new");
                        }}
                        placeholder={getRule("experience", key)?.placeholder_text || ""}
                      />
                      {errors[makeErrorKey("experience", key, "new")] && (
                        <div className="error-text">
                          {errors[makeErrorKey("experience", key, "new")]}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Add Experience disabled for now */}
                {/* <button
                  type="button"
                  className="save-btn"
                  onClick={() => addSelfListItem("experience")}
                >
                  Add Experience
                </button> */}
              </div>

              <div className="edit-profile-card">
                <h3>Skills</h3>
                {(profileData.skills || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No skills added yet." />
                    </div>
                  </div>
                )}
                {(profileData.skills || []).map((item, index) => (
                  <div className="edit-form-grid" key={item.id || index}>
                    {[
                      { key: "skill_name", label: "Skill Name" },
                      { key: "skill_level", label: "Skill Level" },
                    ].map(({ key, label }) => (
                      <div className="edit-form-group" key={`${key}-${index}`}>
                        <label>{label}</label>
                        <input
                          value={item[key] || ""}
                          onChange={(event) => {
                            updateListField("skills", index, key, event.target.value);
                            validateField("skills", key, event.target.value, index);
                          }}
                          onBlur={(event) => {
                            validateField("skills", key, event.target.value, index);
                          }}
                          placeholder={getRule("skills", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("skills", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("skills", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Save Row disabled for now */}
                    {/* <button
                      type="button"
                      className="save-btn"
                      onClick={() => updateSelfListItem("skills", item)}
                    >
                      Save Row
                    </button> */}
                  </div>
                ))}
                <div className="edit-form-grid">
                  {[
                    { key: "skill_name", label: "Skill Name" },
                    { key: "skill_level", label: "Skill Level" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`new-skill-${key}`}>
                      <label>{label}</label>
                      <input
                        value={drafts.skills?.[key] || ""}
                        onChange={(event) => {
                          updateDraftField("skills", key, event.target.value);
                          validateField("skills", key, event.target.value, "new");
                        }}
                        onBlur={(event) => {
                          validateField("skills", key, event.target.value, "new");
                        }}
                        placeholder={getRule("skills", key)?.placeholder_text || ""}
                      />
                      {errors[makeErrorKey("skills", key, "new")] && (
                        <div className="error-text">
                          {errors[makeErrorKey("skills", key, "new")]}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                {/* Add Skill disabled for now */}
                {/* <button
                  type="button"
                  className="save-btn"
                  onClick={() => addSelfListItem("skills")}
                >
                  Add Skill
                </button> */}
              </div>

              <div className="edit-profile-card">
                <h3>Documents</h3>
                <div className="edit-form-grid">
                  <div className="edit-form-group">
                    <label>Document Type</label>
                    <input
                      value={drafts.documents?.document_type || ""}
                      onChange={(event) => {
                        updateDraftField("documents", "document_type", event.target.value);
                        validateField("documents", "document_type", event.target.value);
                      }}
                      onBlur={(event) => {
                        validateField("documents", "document_type", event.target.value);
                      }}
                      placeholder={getRule("documents", "document_type")?.placeholder_text || ""}
                    />
                    {errors[makeErrorKey("documents", "document_type")] && (
                      <div className="error-text">
                        {errors[makeErrorKey("documents", "document_type")]}
                      </div>
                    )}
                  </div>
                  <div className="edit-form-group">
                    <label>File Upload</label>
                    <input
                      type="file"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        updateDraftField("documents", "file", file);
                        validateFileField("documents", "file", file);
                      }}
                    />
                    {errors[makeErrorKey("documents", "file")] && (
                      <div className="error-text">
                        {errors[makeErrorKey("documents", "file")]}
                      </div>
                    )}
                  </div>
                </div>
                {/* Upload Document disabled for now */}
                {/* <button type="button" className="save-btn" onClick={uploadDocument}>
                  Upload Document
                </button> */}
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

              <div className="edit-profile-card">
                <h3>Employment Details</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "employment_type", label: "Employment Type" },
                    { key: "date_of_joining", label: "Date of Joining" },
                    { key: "status", label: "Status" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`employment-${key}`}>
                      <label>{label}</label>
                      <input readOnly value={displayValue(profileData.employment?.[key])} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Job Information</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "job_title", label: "Job Title" },
                    { key: "department", label: "Department" },
                    { key: "reporting_manager", label: "Reporting Manager" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`job-${key}`}>
                      <label>{label}</label>
                      <input readOnly value={displayValue(profileData.job?.[key])} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Attendance</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "shift_type", label: "Shift" },
                    { key: "work_hours", label: "Work Hours" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`attendance-${key}`}>
                      <label>{label}</label>
                      <input readOnly value={displayValue(profileData.attendance?.[key])} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Leave</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "leave_balance", label: "Leave Balance" },
                    { key: "summary", label: "Leave History Summary" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`leave-${key}`}>
                      <label>{label}</label>
                      <input readOnly value={displayValue(profileData.leave?.[key])} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Payroll</h3>
                <div className="edit-form-grid">
                  <div className="edit-form-group">
                    <label>Payslip List</label>
                    <input readOnly value={displayValue(profileData.payroll?.payslips)} />
                  </div>
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Performance</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "rating", label: "Latest Rating" },
                    { key: "summary", label: "Review Summary" },
                  ].map(({ key, label }) => (
                    <div className="edit-form-group" key={`performance-${key}`}>
                      <label>{label}</label>
                      <input readOnly value={displayValue(profileData.performance?.[key])} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Training</h3>
                <div className="edit-form-grid">
                  <div className="edit-form-group">
                    <label>Assigned Trainings</label>
                    <input readOnly value={displayValue(profileData.training?.assigned)} />
                  </div>
                </div>
              </div>
            </>
          )}

          {/* FEEDBACK */}
          {errors.general && (
            <div className="error-text">{errors.general}</div>
          )}
          {successMsg && (
            <div className="success-text">{successMsg}</div>
          )}

          {/* ACTION BUTTONS */}
          <div className="action-buttons">
            <button
              type="button"
              className="cancel-btn"
              onClick={() => navigate(redirectTo)}
            >
              Cancel
            </button>

            <button type="submit" className="save-btn">
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
} 





