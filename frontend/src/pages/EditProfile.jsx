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
    leave: [],
    payroll: [],
    performance: [],
    training: [],
  });
  const [drafts, setDrafts] = useState({
    education: {},
    experience: {},
    skills: {},
    documents: {},
    leave: {},
    payroll: {},
    performance: {},
    training: {},
  });

  const token = localStorage.getItem("access");
  const navigate = useNavigate();
  const location = useLocation();

  const isAdminEditingUser = Boolean(adminUserId);
  const isAdminView = location.pathname.startsWith("/admin") || isAdminRoute || isAdminEditingUser;
  const isUserStyleEdit = !isAdminView || isAdminEditingUser;
  const canEditAdminFields = isAdminView;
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
    // PHONE FIX (EA009)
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

  const sanitizeNumberInput = (value) => {
    if (value === null || value === undefined) return "";
    const cleaned = String(value).replace(/[^0-9.]/g, "");
    const parts = cleaned.split(".");
    if (parts.length <= 2) return cleaned;
    return `${parts[0]}.${parts.slice(1).join("")}`;
  };

  const LIST_FIELDS = {
    education: ["degree", "institution", "year_of_passing", "percentage"],
    experience: ["company", "role", "start_date", "end_date"],
    skills: ["skill_name", "skill_level"],
    leave: ["leave_type", "start_date", "end_date", "status", "reason"],
    payroll: ["pay_period", "amount", "currency", "status"],
    performance: ["review_period", "rating", "notes"],
    training: ["program_name", "completion_status", "completed_on"],
  };

  const isEmptyValue = (value) => {
    if (value === null || value === undefined) return true;
    if (typeof value === "string") return value.trim() === "";
    if (Array.isArray(value)) return value.length === 0;
    return false;
  };

  const isEmptyRecord = (record, ignoreKeys = []) => {
    if (!record || typeof record !== "object") return true;
    const keys = Object.keys(record).filter((k) => !ignoreKeys.includes(k));
    if (keys.length === 0) return true;
    return keys.every((k) => isEmptyValue(record[k]));
  };

  const normalizeRecord = (record) => {
    const dateFields = new Set([
      "start_date",
      "end_date",
      "date_of_joining",
      "probation_end_date",
      "confirmation_date",
      "completed_on",
    ]);
    const decimalFields = new Set(["percentage", "amount"]);
    const next = {};
    Object.entries(record || {}).forEach(([key, value]) => {
      if (value === "") {
        if (dateFields.has(key) || decimalFields.has(key)) {
          next[key] = null;
        } else {
          next[key] = "";
        }
        return;
      }
      next[key] = value;
    });
    return next;
  };

  const resolveMediaUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `${API_URL}${url}`;
  };

  const getDocumentUrl = (doc) => {
    const raw = doc?.file_url || doc?.file || "";
    if (!raw) return "";
    if (String(raw).startsWith("http")) return raw;
    if (String(raw).startsWith("/")) return resolveMediaUrl(raw);
    // If we only have a filename (no path), we can't build a valid URL.
    return "";
  };

  const getDocumentName = (doc) => {
    const raw = doc?.file_url || doc?.file || doc?.document_type || "";
    const parts = String(raw).split("/");
    const name = parts[parts.length - 1] || "";
    return name || doc?.document_type || "Document";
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

  const validateListSections = () => {
    let ok = true;
    const sections = ["education", "experience", "skills"];
    if (canEditAdminFields) {
      sections.push("leave", "payroll", "performance", "training");
    }

    sections.forEach((sectionKey) => {
      const fields = LIST_FIELDS[sectionKey] || [];
      const list = Array.isArray(profileData[sectionKey]) ? profileData[sectionKey] : [];

      list.forEach((item, index) => {
        if (isEmptyRecord(item, ["id"])) return;
        fields.forEach((field) => {
          const valid = validateField(sectionKey, field, item?.[field], index);
          if (!valid) ok = false;
        });
      });

      const draft = drafts[sectionKey];
      if (draft && !isEmptyRecord(draft)) {
        fields.forEach((field) => {
          const valid = validateField(sectionKey, field, draft?.[field], "new");
          if (!valid) ok = false;
        });
      }
    });

    return ok;
  };

  const extractApiError = (err, fallback = "Save failed. Please check inputs.") => {
    const data = err?.response?.data;
    if (!data) return fallback;
    if (typeof data === "string") return data;
    if (data.detail) return String(data.detail);
    if (Array.isArray(data)) return data.join(", ");
    if (typeof data === "object") {
      return Object.entries(data)
        .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : String(v)}`)
        .join("; ");
    }
    return fallback;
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
    if (!validateListSections()) return;

  setSaving(true);
  try {
    // ONLY editable fields
    const profilePayload = {
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      username: user.username || "",
      email: user.email || "",
      phone: user.phone || "",
    };

    // PATCH profile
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

    if (canEditAdminFields) {
      try {
        const employmentPayload = {
          employment_type: profileData.employment?.employment_type || "",
          date_of_joining: profileData.employment?.date_of_joining || null,
          status: profileData.employment?.status || "",
        };
        const employmentRes = await axios.put(
          employeeSectionUrl("employment"),
          employmentPayload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setProfileData((prev) => ({
          ...prev,
          employment: {
            ...prev.employment,
            ...employmentRes.data,
          },
        }));
      } catch (err) {
        console.error("[EditProfile] employment info save failed:", err);
      }

      try {
        const jobPayload = {
          job_title: profileData.job?.job_title || "",
          department: profileData.job?.department || "",
          reporting_manager: profileData.job?.reporting_manager || "",
        };
        const jobRes = await axios.put(
          employeeSectionUrl("job"),
          jobPayload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setProfileData((prev) => ({
          ...prev,
          job: {
            ...prev.job,
            ...jobRes.data,
          },
        }));
      } catch (err) {
        console.error("[EditProfile] job info save failed:", err);
      }

      try {
        const attendancePayload = {
          shift_type: profileData.attendance?.shift_type || "",
          work_hours: profileData.attendance?.work_hours || "",
        };
        const attendanceRes = await axios.put(
          employeeSectionUrl("attendance"),
          attendancePayload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setProfileData((prev) => ({
          ...prev,
          attendance: {
            ...prev.attendance,
            ...attendanceRes.data,
          },
        }));
      } catch (err) {
        console.error("[EditProfile] attendance info save failed:", err);
      }
    }

    // Save address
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

    const saveListSection = async (sectionKey) => {
      const currentList = Array.isArray(profileData[sectionKey])
        ? profileData[sectionKey]
        : [];
      const savedList = [];

      for (const item of currentList) {
        if (!item) continue;
        const sanitized = normalizeRecord({ ...item });
        delete sanitized.employee;
        delete sanitized.created_at;
        delete sanitized.updated_at;
        if (isEmptyRecord(sanitized, ["id"])) continue;

        try {
          if (item.id) {
            const res = await axios.put(employeeSectionUrl(sectionKey), sanitized, {
              headers: { ...authHeaders, "Content-Type": "application/json" },
            });
            savedList.push(res.data);
          } else {
            const res = await axios.post(employeeSectionUrl(sectionKey), sanitized, {
              headers: { ...authHeaders, "Content-Type": "application/json" },
            });
            savedList.push(res.data);
          }
        } catch (err) {
          const msg = extractApiError(err);
          throw new Error(`${sectionKey} save failed: ${msg}`);
        }
      }

      const draft = normalizeRecord(drafts[sectionKey]);
      if (draft && !isEmptyRecord(draft)) {
        try {
          const res = await axios.post(employeeSectionUrl(sectionKey), draft, {
            headers: { ...authHeaders, "Content-Type": "application/json" },
          });
          savedList.push(res.data);
          setDrafts((prev) => ({ ...prev, [sectionKey]: {} }));
        } catch (err) {
          const msg = extractApiError(err);
          throw new Error(`${sectionKey} save failed: ${msg}`);
        }
      }

      setProfileData((prev) => ({ ...prev, [sectionKey]: savedList }));
    };

    // Save list-based sections (education/experience/skills/leave/payroll/performance/training)
    let listSaveFailed = false;
    let listSaveErrorMsg = "";
    try {
      await saveListSection("education");
      await saveListSection("experience");
      await saveListSection("skills");
      if (canEditAdminFields) {
        await saveListSection("leave");
        await saveListSection("payroll");
        await saveListSection("performance");
        await saveListSection("training");
      }
    } catch (err) {
      listSaveFailed = true;
      listSaveErrorMsg = err?.message || "";
      console.error("[EditProfile] list section save failed:", err);
    }

    // Save document metadata if provided (no file upload here)
    try {
      const docDraft = drafts.documents || {};
      const hasDocDraft =
        !isEmptyRecord(docDraft) &&
        (docDraft.document_type || docDraft.file || docDraft.file_url);
      if (hasDocDraft) {
        await uploadDocument();
      }
    } catch (err) {
      listSaveFailed = true;
      console.error("[EditProfile] document save failed:", err);
    }

    // Success message
    if (listSaveFailed) {
      setErrors({
        general: listSaveErrorMsg || "Some sections could not be saved. Please retry.",
      });
    } else {
      const msg = await getInfoText(address.id ? "IA004" : "IA001");
      setSuccessMsg(msg);
    }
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

    // Force redirect to profile page
    if (!listSaveFailed) {
      setTimeout(() => {
        window.location.replace(redirectTo);
      }, 700);
    }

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
                          type={key === "percentage" ? "number" : "text"}
                          value={item[key] || ""}
                          onChange={(event) => {
                            const nextValue =
                              key === "percentage"
                                ? sanitizeNumberInput(event.target.value)
                                : event.target.value;
                            updateListField("education", index, key, nextValue);
                            validateField("education", key, nextValue, index);
                          }}
                          onBlur={(event) => {
                            const nextValue =
                              key === "percentage"
                                ? sanitizeNumberInput(event.target.value)
                                : event.target.value;
                            validateField("education", key, nextValue, index);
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
                        type={key === "percentage" ? "number" : "text"}
                        value={drafts.education?.[key] || ""}
                        onChange={(event) => {
                          const nextValue =
                            key === "percentage"
                              ? sanitizeNumberInput(event.target.value)
                              : event.target.value;
                          updateDraftField("education", key, nextValue);
                          validateField("education", key, nextValue, "new");
                        }}
                        onBlur={(event) => {
                          const nextValue =
                            key === "percentage"
                              ? sanitizeNumberInput(event.target.value)
                              : event.target.value;
                          validateField("education", key, nextValue, "new");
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
                          type={key === "start_date" || key === "end_date" ? "date" : "text"}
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
                        type={key === "start_date" || key === "end_date" ? "date" : "text"}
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
                {(profileData.documents || []).length > 0 && (
                  <div className="edit-form-grid" style={{ marginTop: 16 }}>
                    {(() => {
                      const list = profileData.documents || [];
                      const doc = list[list.length - 1];
                      if (!doc) return null;
                      const docUrl = getDocumentUrl(doc);
                      return (
                        <div className="doc-item" key={doc.id || "latest-doc"}>
                          <div className="doc-meta">
                            <div className="doc-type">
                              {doc.document_type ? `Type: ${doc.document_type}` : "Type: Document"}
                            </div>
                            <div className="doc-name">File: {getDocumentName(doc)}</div>
                          </div>
                          {docUrl ? null : (
                            <span className="doc-missing">No file link</span>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div className="edit-profile-card">
                <h3>Employment Details</h3>
                <div className="edit-form-grid">
                  {[
                    { key: "employment_type", label: "Employment Type", type: "text" },
                    { key: "date_of_joining", label: "Date of Joining", type: "date" },
                    { key: "status", label: "Status", type: "text" },
                  ].map(({ key, label, type }) => (
                    <div className="edit-form-group" key={`employment-${key}`}>
                      <label>{label}</label>
                      {canEditAdminFields ? (
                        <>
                          <input
                            type={type}
                            value={profileData.employment?.[key] || ""}
                            onChange={(event) => {
                              updateSingleField("employment", key, event.target.value);
                              validateField("employment", key, event.target.value);
                            }}
                            onBlur={(event) => {
                              validateField("employment", key, event.target.value);
                            }}
                            placeholder={getRule("employment", key)?.placeholder_text || ""}
                          />
                          {errors[makeErrorKey("employment", key)] && (
                            <div className="error-text">
                              {errors[makeErrorKey("employment", key)]}
                            </div>
                          )}
                        </>
                      ) : (
                        <input readOnly value={displayValue(profileData.employment?.[key])} />
                      )}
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
                      {canEditAdminFields ? (
                        <>
                          <input
                            value={profileData.job?.[key] || ""}
                            onChange={(event) => {
                              updateSingleField("job", key, event.target.value);
                              validateField("job", key, event.target.value);
                            }}
                            onBlur={(event) => {
                              validateField("job", key, event.target.value);
                            }}
                            placeholder={getRule("job", key)?.placeholder_text || ""}
                          />
                          {errors[makeErrorKey("job", key)] && (
                            <div className="error-text">
                              {errors[makeErrorKey("job", key)]}
                            </div>
                          )}
                        </>
                      ) : (
                        <input readOnly value={displayValue(profileData.job?.[key])} />
                      )}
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
                      {canEditAdminFields ? (
                        <>
                          <input
                            value={profileData.attendance?.[key] || ""}
                            onChange={(event) => {
                              updateSingleField("attendance", key, event.target.value);
                              validateField("attendance", key, event.target.value);
                            }}
                            onBlur={(event) => {
                              validateField("attendance", key, event.target.value);
                            }}
                            placeholder={getRule("attendance", key)?.placeholder_text || ""}
                          />
                          {errors[makeErrorKey("attendance", key)] && (
                            <div className="error-text">
                              {errors[makeErrorKey("attendance", key)]}
                            </div>
                          )}
                        </>
                      ) : (
                        <input readOnly value={displayValue(profileData.attendance?.[key])} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="edit-profile-card">
                <h3>Leave</h3>
                {(profileData.leave || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No leave records yet." />
                    </div>
                  </div>
                )}
                {(profileData.leave || []).map((item, index) => (
                  <div className="edit-form-grid" key={item.id || index}>
                    {[
                      { key: "leave_type", label: "Leave Type" },
                      { key: "start_date", label: "Start Date", type: "date" },
                      { key: "end_date", label: "End Date", type: "date" },
                      { key: "status", label: "Status" },
                      { key: "reason", label: "Reason", type: "textarea" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`leave-${key}-${index}`}>
                        <label>{label}</label>
                        {type === "textarea" ? (
                          <textarea
                            rows={3}
                            value={item[key] || ""}
                            readOnly={!canEditAdminFields}
                            onChange={(event) => {
                              if (!canEditAdminFields) return;
                              updateListField("leave", index, key, event.target.value);
                              validateField("leave", key, event.target.value, index);
                            }}
                            onBlur={(event) => {
                              if (!canEditAdminFields) return;
                              validateField("leave", key, event.target.value, index);
                            }}
                            placeholder={getRule("leave", key)?.placeholder_text || ""}
                          />
                        ) : (
                          <input
                            type={type || "text"}
                            value={item[key] || ""}
                            readOnly={!canEditAdminFields}
                            onChange={(event) => {
                              if (!canEditAdminFields) return;
                              updateListField("leave", index, key, event.target.value);
                              validateField("leave", key, event.target.value, index);
                            }}
                            onBlur={(event) => {
                              if (!canEditAdminFields) return;
                              validateField("leave", key, event.target.value, index);
                            }}
                            placeholder={getRule("leave", key)?.placeholder_text || ""}
                          />
                        )}
                        {errors[makeErrorKey("leave", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("leave", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                {canEditAdminFields && (
                  <div className="edit-form-grid">
                    {[
                      { key: "leave_type", label: "Leave Type" },
                      { key: "start_date", label: "Start Date", type: "date" },
                      { key: "end_date", label: "End Date", type: "date" },
                      { key: "status", label: "Status" },
                      { key: "reason", label: "Reason", type: "textarea" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`new-leave-${key}`}>
                        <label>{label}</label>
                        {type === "textarea" ? (
                          <textarea
                            rows={3}
                            value={drafts.leave?.[key] || ""}
                            onChange={(event) => {
                              updateDraftField("leave", key, event.target.value);
                              validateField("leave", key, event.target.value, "new");
                            }}
                            onBlur={(event) => {
                              validateField("leave", key, event.target.value, "new");
                            }}
                            placeholder={getRule("leave", key)?.placeholder_text || ""}
                          />
                        ) : (
                          <input
                            type={type || "text"}
                            value={drafts.leave?.[key] || ""}
                            onChange={(event) => {
                              updateDraftField("leave", key, event.target.value);
                              validateField("leave", key, event.target.value, "new");
                            }}
                            onBlur={(event) => {
                              validateField("leave", key, event.target.value, "new");
                            }}
                            placeholder={getRule("leave", key)?.placeholder_text || ""}
                          />
                        )}
                        {errors[makeErrorKey("leave", key, "new")] && (
                          <div className="error-text">
                            {errors[makeErrorKey("leave", key, "new")]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="edit-profile-card">
                <h3>Payroll</h3>
                {(profileData.payroll || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No payroll records yet." />
                    </div>
                  </div>
                )}
                {(profileData.payroll || []).map((item, index) => (
                  <div className="edit-form-grid" key={item.id || index}>
                    {[
                      { key: "pay_period", label: "Pay Period" },
                      { key: "amount", label: "Amount", type: "number" },
                      { key: "currency", label: "Currency" },
                      { key: "status", label: "Status" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`payroll-${key}-${index}`}>
                        <label>{label}</label>
                        <input
                          type={type || "text"}
                          value={item[key] || ""}
                          readOnly={!canEditAdminFields}
                          onChange={(event) => {
                            if (!canEditAdminFields) return;
                            updateListField("payroll", index, key, event.target.value);
                            validateField("payroll", key, event.target.value, index);
                          }}
                          onBlur={(event) => {
                            if (!canEditAdminFields) return;
                            validateField("payroll", key, event.target.value, index);
                          }}
                          placeholder={getRule("payroll", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("payroll", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("payroll", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                {canEditAdminFields && (
                  <div className="edit-form-grid">
                    {[
                      { key: "pay_period", label: "Pay Period" },
                      { key: "amount", label: "Amount", type: "number" },
                      { key: "currency", label: "Currency" },
                      { key: "status", label: "Status" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`new-payroll-${key}`}>
                        <label>{label}</label>
                        <input
                          type={type || "text"}
                          value={drafts.payroll?.[key] || ""}
                          onChange={(event) => {
                            updateDraftField("payroll", key, event.target.value);
                            validateField("payroll", key, event.target.value, "new");
                          }}
                          onBlur={(event) => {
                            validateField("payroll", key, event.target.value, "new");
                          }}
                          placeholder={getRule("payroll", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("payroll", key, "new")] && (
                          <div className="error-text">
                            {errors[makeErrorKey("payroll", key, "new")]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="edit-profile-card">
                <h3>Performance</h3>
                {(profileData.performance || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No performance records yet." />
                    </div>
                  </div>
                )}
                {(profileData.performance || []).map((item, index) => (
                  <div className="edit-form-grid" key={item.id || index}>
                    {[
                      { key: "review_period", label: "Review Period" },
                      { key: "rating", label: "Rating" },
                      { key: "notes", label: "Notes", type: "textarea" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`performance-${key}-${index}`}>
                        <label>{label}</label>
                        {type === "textarea" ? (
                          <textarea
                            rows={3}
                            value={item[key] || ""}
                            readOnly={!canEditAdminFields}
                            onChange={(event) => {
                              if (!canEditAdminFields) return;
                              updateListField("performance", index, key, event.target.value);
                              validateField("performance", key, event.target.value, index);
                            }}
                            onBlur={(event) => {
                              if (!canEditAdminFields) return;
                              validateField("performance", key, event.target.value, index);
                            }}
                            placeholder={getRule("performance", key)?.placeholder_text || ""}
                          />
                        ) : (
                          <input
                            value={item[key] || ""}
                            readOnly={!canEditAdminFields}
                            onChange={(event) => {
                              if (!canEditAdminFields) return;
                              updateListField("performance", index, key, event.target.value);
                              validateField("performance", key, event.target.value, index);
                            }}
                            onBlur={(event) => {
                              if (!canEditAdminFields) return;
                              validateField("performance", key, event.target.value, index);
                            }}
                            placeholder={getRule("performance", key)?.placeholder_text || ""}
                          />
                        )}
                        {errors[makeErrorKey("performance", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("performance", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                {canEditAdminFields && (
                  <div className="edit-form-grid">
                    {[
                      { key: "review_period", label: "Review Period" },
                      { key: "rating", label: "Rating" },
                      { key: "notes", label: "Notes", type: "textarea" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`new-performance-${key}`}>
                        <label>{label}</label>
                        {type === "textarea" ? (
                          <textarea
                            rows={3}
                            value={drafts.performance?.[key] || ""}
                            onChange={(event) => {
                              updateDraftField("performance", key, event.target.value);
                              validateField("performance", key, event.target.value, "new");
                            }}
                            onBlur={(event) => {
                              validateField("performance", key, event.target.value, "new");
                            }}
                            placeholder={getRule("performance", key)?.placeholder_text || ""}
                          />
                        ) : (
                          <input
                            value={drafts.performance?.[key] || ""}
                            onChange={(event) => {
                              updateDraftField("performance", key, event.target.value);
                              validateField("performance", key, event.target.value, "new");
                            }}
                            onBlur={(event) => {
                              validateField("performance", key, event.target.value, "new");
                            }}
                            placeholder={getRule("performance", key)?.placeholder_text || ""}
                          />
                        )}
                        {errors[makeErrorKey("performance", key, "new")] && (
                          <div className="error-text">
                            {errors[makeErrorKey("performance", key, "new")]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="edit-profile-card">
                <h3>Training</h3>
                {(profileData.training || []).length === 0 && (
                  <div className="info-grid">
                    <div className="edit-form-group">
                      <label>Status</label>
                      <input readOnly value="No training records yet." />
                    </div>
                  </div>
                )}
                {(profileData.training || []).map((item, index) => (
                  <div className="edit-form-grid" key={item.id || index}>
                    {[
                      { key: "program_name", label: "Program Name" },
                      { key: "completion_status", label: "Completion Status" },
                      { key: "completed_on", label: "Completed On", type: "date" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`training-${key}-${index}`}>
                        <label>{label}</label>
                        <input
                          type={type || "text"}
                          value={item[key] || ""}
                          readOnly={!canEditAdminFields}
                          onChange={(event) => {
                            if (!canEditAdminFields) return;
                            updateListField("training", index, key, event.target.value);
                            validateField("training", key, event.target.value, index);
                          }}
                          onBlur={(event) => {
                            if (!canEditAdminFields) return;
                            validateField("training", key, event.target.value, index);
                          }}
                          placeholder={getRule("training", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("training", key, index)] && (
                          <div className="error-text">
                            {errors[makeErrorKey("training", key, index)]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                {canEditAdminFields && (
                  <div className="edit-form-grid">
                    {[
                      { key: "program_name", label: "Program Name" },
                      { key: "completion_status", label: "Completion Status" },
                      { key: "completed_on", label: "Completed On", type: "date" },
                    ].map(({ key, label, type }) => (
                      <div className="edit-form-group" key={`new-training-${key}`}>
                        <label>{label}</label>
                        <input
                          type={type || "text"}
                          value={drafts.training?.[key] || ""}
                          onChange={(event) => {
                            updateDraftField("training", key, event.target.value);
                            validateField("training", key, event.target.value, "new");
                          }}
                          onBlur={(event) => {
                            validateField("training", key, event.target.value, "new");
                          }}
                          placeholder={getRule("training", key)?.placeholder_text || ""}
                        />
                        {errors[makeErrorKey("training", key, "new")] && (
                          <div className="error-text">
                            {errors[makeErrorKey("training", key, "new")]}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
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





