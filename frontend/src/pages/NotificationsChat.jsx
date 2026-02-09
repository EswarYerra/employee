import { useEffect, useMemo, useState } from "react";
import { Bell, MessageCircle, Plus, ThumbsUp, MessageSquare, Pin, MoreHorizontal, Link2 } from "lucide-react";
import axios from "../api/axios";
import "./NotificationsChat.css";

export default function NotificationsChat({ isAdmin, isSuperAdmin = false }) {
  const [feed, setFeed] = useState([]);
  const [message, setMessage] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [sendScope, setSendScope] = useState("all");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [previewData, setPreviewData] = useState(null);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [scheduledList, setScheduledList] = useState([]);
  const [commentsOpen, setCommentsOpen] = useState({});
  const [commentsById, setCommentsById] = useState({});
  const [commentInput, setCommentInput] = useState({});
  const [systemEvents, setSystemEvents] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [customEvents, setCustomEvents] = useState([]);
  const [newTemplate, setNewTemplate] = useState({ name: "", subject: "", body: "" });
  const [newReminder, setNewReminder] = useState({
    name: "",
    event_type: "birthday",
    offset_days: 0,
    notify_employee: true,
    notify_manager: false,
    notify_tenant_admin: false,
    template_id: "",
  });
  const [newCustomEvent, setNewCustomEvent] = useState({
    user_id: "",
    name: "",
    event_date: "",
  });
  const [chatUsers, setChatUsers] = useState([]);
  const [chatUsersLoading, setChatUsersLoading] = useState(false);
  const [chatUnread, setChatUnread] = useState({});
  const [activeChatUserId, setActiveChatUserId] = useState("");
  const [activeChatGroupId, setActiveChatGroupId] = useState("");
  const [activeChatType, setActiveChatType] = useState("dm");
  const [chatGroups, setChatGroups] = useState([]);
  const [chatGroupsLoading, setChatGroupsLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);
  const [groupError, setGroupError] = useState("");
  const [showGroupMembers, setShowGroupMembers] = useState(false);
  const [chatFilter, setChatFilter] = useState("all");
  const [activeTab, setActiveTab] = useState(
    () => localStorage.getItem("notif_active_tab") || "notifications"
  );
  const [showHistoryCount, setShowHistoryCount] = useState(5);
  const [notifSubTab, setNotifSubTab] = useState(
    () => localStorage.getItem("notif_sub_tab") || "notifications"
  );
  const [success, setSuccess] = useState("");
  const [confirmState, setConfirmState] = useState({
    open: false,
    id: null,
    name: "",
    kind: "",
    message: "",
  });
  const [editState, setEditState] = useState({
    open: false,
    id: null,
    title: "",
    message: "",
    attachment_url: "",
  });
  const [feedMenuOpen, setFeedMenuOpen] = useState(null);

  const currentUserId = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.id || null;
    } catch {
      return null;
    }
  }, []);

  const toIsoWithOffset = (localDateTime) => {
    if (!localDateTime) return null;
    const dt = new Date(localDateTime);
    if (Number.isNaN(dt.getTime())) return null;
    const pad = (n) => String(n).padStart(2, "0");
    const offsetMin = -dt.getTimezoneOffset();
    const sign = offsetMin >= 0 ? "+" : "-";
    const hh = pad(Math.floor(Math.abs(offsetMin) / 60));
    const mm = pad(Math.abs(offsetMin) % 60);
    const yyyy = dt.getFullYear();
    const MM = pad(dt.getMonth() + 1);
    const dd = pad(dt.getDate());
    const HH = pad(dt.getHours());
    const min = pad(dt.getMinutes());
    const ss = pad(dt.getSeconds());
    return `${yyyy}-${MM}-${dd}T${HH}:${min}:${ss}${sign}${hh}:${mm}`;
  };

  const formatDateTime = (value) => {
    if (!value) return "";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString();
  };

  const normalizeFeed = (items) => {
    const result = [];
    const seen = new Set();
    (items || []).forEach((n) => {
      if (!n || seen.has(n.id)) return;
      seen.add(n.id);
      result.push(n);
    });
    return result;
  };

  // -----------------------------------
  // LOAD NOTIFICATION FEED
  // -----------------------------------
  const loadFeed = async () => {
    try {
      const res = await axios.get("/api/notifications/feed/");
      setFeed(normalizeFeed(res.data || []));
    } catch (err) {
      console.error("Failed to load notifications:", err);
      setError("Failed to load notifications");
    }
  };

  useEffect(() => {
    loadFeed();
  }, []);

  useEffect(() => {
    if (activeTab !== "notifications") return;
    const id = setInterval(() => {
      loadFeed();
    }, 15000);
    return () => clearInterval(id);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== "chat") return;
    const id = setInterval(() => {
      loadChatUsers();
      loadChatUnread();
      loadChatGroups();
      if (activeChatType === "dm" && activeChatUserId) {
        loadChatMessages(activeChatUserId);
      }
      if (activeChatType === "group" && activeChatGroupId) {
        loadGroupMessages(activeChatGroupId);
      }
    }, 10000);
    return () => clearInterval(id);
  }, [activeTab, activeChatType, activeChatUserId, activeChatGroupId]);

  // -----------------------------------
  // LOAD CHAT USERS
  // -----------------------------------
  const loadChatUsers = async () => {
    setChatUsersLoading(true);
    try {
      const res = await axios.get("/api/notifications/chat-users/");
      setChatUsers(res.data || []);
    } catch (err) {
      console.error("Failed to load chat users:", err);
      setChatError("Failed to load chat users");
    } finally {
      setChatUsersLoading(false);
    }
  };

  const loadChatUnread = async () => {
    try {
      const res = await axios.get("/api/notifications/chat-unread/");
      const unreadMap = {};
      (res.data || []).forEach((row) => {
        unreadMap[row.sender_id] = row.unread;
      });
      setChatUnread(unreadMap);
    } catch (err) {
      console.error("Failed to load unread:", err);
    }
  };

  const loadChatGroups = async () => {
    setChatGroupsLoading(true);
    try {
      const res = await axios.get("/api/notifications/chat-groups/");
      setChatGroups(res.data || []);
    } catch (err) {
      console.error("Failed to load chat groups:", err);
      setChatError("Failed to load chat groups");
    } finally {
      setChatGroupsLoading(false);
    }
  };

  useEffect(() => {
    loadChatUsers();
    loadChatUnread();
    loadChatGroups();
  }, []);

  const loadChatMessages = async (userId) => {
    if (!userId) return;
    setChatLoading(true);
    setChatError("");
    try {
      const res = await axios.get(`/api/notifications/chat/${userId}/`);
      setChatMessages(res.data || []);
      await loadChatUnread();
    } catch (err) {
      console.error("Failed to load chat messages:", err);
      setChatError("Failed to load chat messages");
    } finally {
      setChatLoading(false);
    }
  };

  // -----------------------------------
  // LOAD USERS (ADMIN)
  // -----------------------------------
  const loadUsers = async () => {
    if (!isAdmin) return;
    setUsersLoading(true);
    try {
      const res = await axios.get("/api/auth/admin/users/");
      setUsers(res.data || []);
    } catch (err) {
      console.error("Failed to load users:", err);
      setError("Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [isAdmin]);

  const loadDepartments = async () => {
    if (!isAdmin) return;
    try {
      const res = await axios.get("/api/auth/departments/");
      setDepartments(res.data || []);
    } catch (err) {
      console.error("Failed to load departments:", err);
    }
  };

  const loadRoles = async () => {
    if (!isAdmin) return;
    try {
      const res = await axios.get("/api/auth/roles/");
      setRoles(res.data || []);
    } catch (err) {
      console.error("Failed to load roles:", err);
    }
  };

  const loadTemplates = async () => {
    try {
      const res = await axios.get("/api/notifications/templates/");
      setTemplates(res.data || []);
    } catch (err) {
      console.error("Failed to load templates:", err);
    }
  };

  const loadScheduled = async () => {
    try {
      const res = await axios.get("/api/notifications/scheduled/");
      setScheduledList(res.data || []);
    } catch (err) {
      console.error("Failed to load scheduled:", err);
    }
  };

  const loadSystemEvents = async () => {
    try {
      const res = await axios.get("/api/notifications/system-events/");
      setSystemEvents(res.data || []);
    } catch (err) {
      console.error("Failed to load system events:", err);
    }
  };

  const loadReminders = async () => {
    try {
      const res = await axios.get("/api/notifications/reminders/");
      setReminders(res.data || []);
    } catch (err) {
      console.error("Failed to load reminders:", err);
    }
  };

  const loadCustomEvents = async () => {
    try {
      const res = await axios.get("/api/notifications/custom-events/");
      setCustomEvents(res.data || []);
    } catch (err) {
      console.error("Failed to load custom events:", err);
    }
  };

  useEffect(() => {
    loadDepartments();
    loadRoles();
    loadTemplates();
    loadScheduled();
    loadSystemEvents();
    loadReminders();
    loadCustomEvents();
  }, [isAdmin]);

  // -----------------------------------
  // SEND NOTIFICATION (ADMIN)
  // -----------------------------------
  const resolveScope = (scope) =>
    scope === "tenant_admin_single" ? "single" : scope;

  const buildPayload = (extra = {}) => ({
    title,
    message,
    notif_type: "feed",
    scope: resolveScope(sendScope),
    recipients:
      sendScope === "single" || sendScope === "tenant_admin_single"
        ? [Number(selectedUserId)]
        : [],
    department_id: sendScope === "department" ? Number(selectedDepartmentId) : null,
    role_id: sendScope === "role" ? Number(selectedRoleId) : null,
    template_id: selectedTemplateId ? Number(selectedTemplateId) : null,
    scheduled_at: scheduledAt ? toIsoWithOffset(scheduledAt) : null,
    attachment_url: attachmentUrl || null,
    ...extra,
  });

  const validateSend = () => {
    if (!selectedTemplateId && (!title.trim() || !message.trim())) {
      setError("Title and message are required");
      return false;
    }
    if (
      (sendScope === "single" || sendScope === "tenant_admin_single") &&
      !selectedUserId
    ) {
      setError("Please select a user");
      return false;
    }
    if (sendScope === "department" && !selectedDepartmentId) {
      setError("Please select a department");
      return false;
    }
    if (sendScope === "role" && !selectedRoleId) {
      setError("Please select a role");
      return false;
    }
    return true;
  };

  const handlePreview = async () => {
    if (!validateSend()) return;
    setLoading(true);
    setError("");
    try {
      const res = await axios.post("/api/notifications/send/", buildPayload({ mode: "preview" }));
      setPreviewData(res.data || null);
    } catch (err) {
      console.error("Preview failed:", err);
      setError("Failed to preview notification");
    } finally {
      setLoading(false);
    }
  };

  const handleTestEmail = async () => {
    if (!validateSend()) return;
    setLoading(true);
    setError("");
    try {
      await axios.post("/api/notifications/send/", buildPayload({ mode: "test", notif_type: "email" }));
    } catch (err) {
      console.error("Test email failed:", err);
      setError("Failed to send test email");
    } finally {
      setLoading(false);
    }
  };

  const handleSendNow = async () => {
    if (!validateSend()) return;
    setLoading(true);
    setError("");
    try {
      await axios.post("/api/notifications/send/", buildPayload({ scheduled_at: null }));
      setTitle("");
      setMessage("");
      setSelectedUserId("");
      setSelectedDepartmentId("");
      setSelectedRoleId("");
      setSelectedTemplateId("");
      setSendScope("all");
      setScheduledAt("");
      setAttachmentUrl("");
      setPreviewData(null);
      loadFeed();
    } catch (err) {
      console.error("Send notification failed:", err);
      setError("Failed to send notification");
    } finally {
      setLoading(false);
    }
  };

  const handleSchedule = async () => {
    if (!validateSend()) return;
    if (!scheduledAt) {
      setError("Please select schedule time");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await axios.post("/api/notifications/send/", buildPayload());
      setScheduledAt("");
      setAttachmentUrl("");
      loadScheduled();
    } catch (err) {
      console.error("Schedule failed:", err);
      setError("Failed to schedule notification");
    } finally {
      setLoading(false);
    }
  };

  // -----------------------------------
  // SEND CHAT MESSAGE
  // -----------------------------------
  const sendChatMessage = async () => {
    if (!chatMessage.trim()) return;
    if (activeChatType === "group" && !activeChatGroupId) return;
    if (activeChatType === "dm" && !activeChatUserId) return;
    setChatLoading(true);
    setChatError("");
    try {
      if (activeChatType === "group") {
        await axios.post(`/api/notifications/chat-groups/${activeChatGroupId}/messages/`, {
          message: chatMessage,
        });
        setChatMessage("");
        await loadGroupMessages(activeChatGroupId);
      } else {
        await axios.post(`/api/notifications/chat/${activeChatUserId}/`, {
          message: chatMessage,
        });
        setChatMessage("");
        await loadChatMessages(activeChatUserId);
      }
    } catch (err) {
      console.error("Send chat message failed:", err);
      setChatError("Failed to send message");
    } finally {
      setChatLoading(false);
    }
  };

  const handleSelectChatUser = (userId) => {
    setActiveChatType("dm");
    setActiveChatGroupId("");
    setActiveChatUserId(userId);
    setChatMessages([]);
    loadChatMessages(userId);
  };

  const handleSelectChatGroup = (groupId) => {
    setActiveChatType("group");
    setActiveChatUserId("");
    setActiveChatGroupId(groupId);
    setChatMessages([]);
    setShowGroupMembers(false);
    loadGroupMessages(groupId);
  };

  const toggleGroupMember = (id) => {
    setGroupMembers((prev) => {
      if (prev.includes(id)) {
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const createChatGroup = async () => {
    const name = groupName.trim();
    if (!name) {
      setGroupError("Group name is required");
      return;
    }
    if (!groupMembers.length) {
      setGroupError("Select at least one member");
      return;
    }
    setGroupError("");
    try {
      const res = await axios.post("/api/notifications/chat-groups/", {
        name,
        members: groupMembers,
      });
      setShowGroupModal(false);
      setGroupName("");
      setGroupMembers([]);
      await loadChatGroups();
      if (res.data?.id) {
        handleSelectChatGroup(res.data.id);
      }
    } catch (err) {
      console.error("Create group failed:", err);
      setGroupError("Failed to create group");
    }
  };

  const toggleLike = async (notifId) => {
    try {
      const res = await axios.post(`/api/notifications/like/${notifId}/`);
      const liked = res.data?.liked;
      setFeed((prev) =>
        prev.map((n) =>
          n.id === notifId
            ? {
                ...n,
                user_liked: liked,
                likes_count: (n.likes_count || 0) + (liked ? 1 : -1),
              }
            : n
        )
      );
    } catch (err) {
      console.error("Like failed:", err);
    }
  };

  const toggleComments = async (notifId) => {
    setCommentsOpen((prev) => ({ ...prev, [notifId]: !prev[notifId] }));
    if (!commentsById[notifId]) {
      try {
        const res = await axios.get(`/api/notifications/comment/${notifId}/`);
        setCommentsById((prev) => ({ ...prev, [notifId]: res.data || [] }));
      } catch (err) {
        console.error("Load comments failed:", err);
      }
    }
  };

  const addComment = async (notifId) => {
    const msg = (commentInput[notifId] || "").trim();
    if (!msg) return;
    try {
      const res = await axios.post(`/api/notifications/comment/${notifId}/`, {
        message: msg,
      });
      setCommentsById((prev) => ({
        ...prev,
        [notifId]: [res.data, ...(prev[notifId] || [])],
      }));
      setCommentInput((prev) => ({ ...prev, [notifId]: "" }));
      setFeed((prev) =>
        prev.map((n) =>
          n.id === notifId ? { ...n, comments_count: (n.comments_count || 0) + 1 } : n
        )
      );
    } catch (err) {
      console.error("Add comment failed:", err);
    }
  };

  const togglePin = async (notifId) => {
    try {
      const res = await axios.post(`/api/notifications/pin/${notifId}/`);
      const pinned = res.data?.pinned;
      setFeed((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, pinned } : n))
      );
    } catch (err) {
      console.error("Pin failed:", err);
    }
  };

  const createTemplate = async () => {
    if (!newTemplate.name || !newTemplate.subject || !newTemplate.body) {
      setError("Template name, subject, and body are required");
      return;
    }
    try {
      await axios.post("/api/notifications/templates/", newTemplate);
      setNewTemplate({ name: "", subject: "", body: "" });
      loadTemplates();
      setSuccess("Template created");
    } catch (err) {
      console.error("Create template failed:", err);
      setError("Failed to create template");
    }
  };

  const deleteFeedNotification = async (notifId) => {
    try {
      await axios.delete(`/api/notifications/delete/${notifId}/`);
      setFeed((prev) => prev.filter((n) => n.id !== notifId));
      setSuccess("Notification deleted");
    } catch (err) {
      console.error("Delete notification failed:", err);
      setError("Failed to delete notification");
    }
  };

  const markAllRead = async () => {
    try {
      await axios.post("/api/notifications/read-all/");
      setFeed((prev) => prev.map((n) => ({ ...n, unread: false })));
    } catch (err) {
      console.error("Mark all read failed:", err);
    }
  };

  const markRead = async (notifId) => {
    try {
      await axios.post(`/api/notifications/read/${notifId}/`);
      setFeed((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, unread: false } : n))
      );
    } catch (err) {
      console.error("Mark read failed:", err);
    }
  };

  const toggleReaction = async (notifId, emoji) => {
    try {
      const res = await axios.post(`/api/notifications/react/${notifId}/`, { emoji });
      const counts = res.data?.counts || {};
      const userReactions = res.data?.user_reactions || [];
      setFeed((prev) =>
        prev.map((n) =>
          n.id === notifId ? { ...n, reactions: counts, user_reactions: userReactions } : n
        )
      );
    } catch (err) {
      console.error("Reaction failed:", err);
    }
  };

  const copyLink = async (notifId) => {
    try {
      const url = `${window.location.origin}/notifications?notif=${notifId}`;
      await navigator.clipboard.writeText(url);
      setSuccess("Link copied");
    } catch (err) {
      console.error("Copy link failed:", err);
      setError("Failed to copy link");
    }
  };

  const openEditNotification = (n) => {
    setEditState({
      open: true,
      id: n.id,
      title: n.title || "",
      message: n.message || "",
      attachment_url: n.attachment_url || "",
    });
  };

  const saveEditNotification = async () => {
    if (!editState.id) return;
    try {
      await axios.put(`/api/notifications/edit/${editState.id}/`, {
        title: editState.title,
        message: editState.message,
        attachment_url: editState.attachment_url,
      });
      setFeed((prev) =>
        prev.map((n) =>
          n.id === editState.id
            ? {
                ...n,
                title: editState.title,
                message: editState.message,
                attachment_url: editState.attachment_url,
              }
            : n
        )
      );
      setEditState({ open: false, id: null, title: "", message: "", attachment_url: "" });
      setSuccess("Notification updated");
    } catch (err) {
      console.error("Edit notification failed:", err);
      setError("Failed to update notification");
    }
  };

  const loadGroupMessages = async (groupId) => {
    if (!groupId) return;
    setChatLoading(true);
    setChatError("");
    try {
      const res = await axios.get(`/api/notifications/chat-groups/${groupId}/messages/`);
      setChatMessages(res.data || []);
    } catch (err) {
      console.error("Failed to load group messages:", err);
      setChatError("Failed to load group messages");
    } finally {
      setChatLoading(false);
    }
  };

  const createTemplateVersion = async () => {
    if (!selectedTemplateId) {
      setError("Select a template to update");
      return;
    }
    const subject = title.trim() || newTemplate.subject.trim();
    const body = message.trim() || newTemplate.body.trim();
    if (!subject || !body) {
      setError("Title/Message or Template Subject/Body required");
      return;
    }
    try {
      await axios.post(`/api/notifications/templates/${selectedTemplateId}/version/`, {
        subject,
        body,
      });
      loadTemplates();
      setSuccess("Template updated");
    } catch (err) {
      console.error("Create template version failed:", err);
      setError("Failed to update template");
    }
  };

  const approveTemplate = async (id) => {
    try {
      await axios.post(`/api/notifications/templates/${id}/approve/`);
      loadTemplates();
      setSuccess("Template approved");
    } catch (err) {
      console.error("Approve template failed:", err);
    }
  };

  const deleteTemplate = async (id) => {
    try {
      await axios.delete(`/api/notifications/templates/${id}/`);
      loadTemplates();
      setSuccess("Template deleted");
    } catch (err) {
      console.error("Delete template failed:", err);
      setError("Failed to delete template");
    }
  };

  const deleteReminder = async (id) => {
    try {
      await axios.delete(`/api/notifications/reminders/${id}/`);
      loadReminders();
      setSuccess("Reminder deleted");
    } catch (err) {
      console.error("Delete reminder failed:", err);
      setError("Failed to delete reminder");
    }
  };

  const deleteCustomEvent = async (id) => {
    try {
      await axios.delete(`/api/notifications/custom-events/${id}/`);
      loadCustomEvents();
      setSuccess("Event deleted");
    } catch (err) {
      console.error("Delete event failed:", err);
      setError("Failed to delete event");
    }
  };

  const sendCustomEvent = async (id) => {
    try {
      await axios.post(`/api/notifications/custom-events/${id}/send/`);
      loadFeed();
      setSuccess("Event sent");
    } catch (err) {
      console.error("Send event failed:", err);
      setError("Failed to send event");
    }
  };

  const handleConfirmDelete = async () => {
    const { id, kind } = confirmState;
    if (!id || !kind) return;
    if (kind === "template") {
      await deleteTemplate(id);
    } else if (kind === "reminder") {
      await deleteReminder(id);
    } else if (kind === "event") {
      await deleteCustomEvent(id);
    } else if (kind === "notification") {
      await deleteFeedNotification(id);
    }
    setConfirmState({ open: false, id: null, name: "", kind: "" });
  };

  const createReminder = async () => {
    if (!newReminder.name) return;
    try {
      await axios.post("/api/notifications/reminders/", newReminder);
      setNewReminder({
        name: "",
        event_type: "birthday",
        offset_days: 0,
        notify_employee: true,
        notify_manager: false,
        notify_tenant_admin: false,
        template_id: "",
      });
      loadReminders();
    } catch (err) {
      console.error("Create reminder failed:", err);
    }
  };

  const createCustomEvent = async () => {
    if (!newCustomEvent.user_id || !newCustomEvent.name || !newCustomEvent.event_date) return;
    try {
      await axios.post("/api/notifications/custom-events/", newCustomEvent);
      setNewCustomEvent({ user_id: "", name: "", event_date: "" });
      loadCustomEvents();
    } catch (err) {
      console.error("Create custom event failed:", err);
    }
  };

  const toggleSystemEvent = async (eventId) => {
    try {
      await axios.post(`/api/notifications/system-events/${eventId}/toggle/`);
      loadSystemEvents();
    } catch (err) {
      console.error("Toggle event failed:", err);
    }
  };

  const broadcastSystemEvent = async (eventId) => {
    try {
      await axios.post(`/api/notifications/system-events/${eventId}/broadcast/`);
      loadFeed();
    } catch (err) {
      console.error("Broadcast event failed:", err);
    }
  };

  const unreadTotal = useMemo(
    () => Object.values(chatUnread).reduce((sum, n) => sum + n, 0),
    [chatUnread]
  );
  const unreadFeedCount = useMemo(
    () => (feed || []).filter((n) => n.unread).length,
    [feed]
  );

  const tenantAdminUsers = useMemo(
    () => (users || []).filter((u) => u.is_tenant_admin),
    [users]
  );
  const visibleChatUsers = useMemo(() => {
    if (!isSuperAdmin || chatFilter === "all") return chatUsers;
    return (chatUsers || []).filter((u) => u.is_tenant_admin);
  }, [chatUsers, chatFilter, isSuperAdmin]);

  const activeGroup = useMemo(
    () => chatGroups.find((g) => String(g.id) === String(activeChatGroupId)),
    [chatGroups, activeChatGroupId]
  );
  const activeUser = useMemo(
    () => chatUsers.find((u) => String(u.id) === String(activeChatUserId)),
    [chatUsers, activeChatUserId]
  );

  useEffect(() => {
    localStorage.setItem("notif_active_tab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    localStorage.setItem("notif_sub_tab", notifSubTab);
  }, [notifSubTab]);

  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    const adminTabs = ["notifications", "send", "reminders", "events", "templates", "scheduled"];
    const userTabs = ["notifications"];
    const allowed = isAdmin ? adminTabs : userTabs;
    if (!allowed.includes(notifSubTab)) {
      setNotifSubTab("notifications");
    }
  }, [isAdmin, notifSubTab]);

  useEffect(() => {
    setSelectedUserId("");
  }, [sendScope]);

  useEffect(() => {
    if (!selectedTemplateId) return;
    const tpl = templates.find((t) => String(t.id) === String(selectedTemplateId));
    if (tpl) {
      setTitle(tpl.subject || "");
      setMessage(tpl.body || "");
    }
  }, [selectedTemplateId, templates]);

  return (
    <div className="notif-chat-container">
      <div className="notif-chat-header">
        <div className="notif-title">
          <div className="notif-title-icon">
            <Bell size={20} />
          </div>
          <div>
            <h2>Notifications</h2>
            <p>Send updates and chat with your users</p>
          </div>
        </div>

        <div className="notif-tabs">
          <button
            className={`notif-tab ${
              activeTab === "notifications" ? "active" : ""
            }`}
            onClick={() => setActiveTab("notifications")}
          >
            <Bell size={16} />
            Notifications
            {unreadFeedCount > 0 && <span className="tab-badge">{unreadFeedCount}</span>}
          </button>

          <button
            className={`notif-tab ${activeTab === "chat" ? "active" : ""}`}
            onClick={() => setActiveTab("chat")}
          >
            <MessageCircle size={16} />
            Chat
            {unreadTotal > 0 && (
              <span className="tab-badge danger">{unreadTotal}</span>
            )}
          </button>
        </div>
      </div>
      {/* ---------------- NOTIFICATIONS PANEL ---------------- */}
      {activeTab === "notifications" && (
        <div className="notif-panel">
          <div className="panel-title">
            <h3>Notifications</h3>
          </div>

          {error && <div className="notif-error">{error}</div>}
          {success && <div className="notif-success">{success}</div>}

          <div className="subtabs">
            <button
              className={`subtab ${notifSubTab === "notifications" ? "active" : ""}`}
              onClick={() => setNotifSubTab("notifications")}
            >
              Notifications
            </button>
            {isAdmin && (
              <>
                <button
                  className={`subtab ${notifSubTab === "send" ? "active" : ""}`}
                  onClick={() => setNotifSubTab("send")}
                >
                  Send
                </button>
                <button
                  className={`subtab ${notifSubTab === "reminders" ? "active" : ""}`}
                  onClick={() => setNotifSubTab("reminders")}
                >
                  Reminders
                </button>
                <button
                  className={`subtab ${notifSubTab === "events" ? "active" : ""}`}
                  onClick={() => setNotifSubTab("events")}
                >
                  Events
                </button>
                <button
                  className={`subtab ${notifSubTab === "templates" ? "active" : ""}`}
                  onClick={() => setNotifSubTab("templates")}
                >
                  Templates
                </button>
                <button
                  className={`subtab ${notifSubTab === "scheduled" ? "active" : ""}`}
                  onClick={() => setNotifSubTab("scheduled")}
                >
                  Scheduled
                </button>
              </>
            )}
          </div>

          {/* ADMIN SEND FORM */}
          {isAdmin && notifSubTab === "send" && (
            <div className="notif-form">
              <div className="section-title">Send Notifications</div>
            <div className="notif-scope">
              <select
                value={sendScope}
                onChange={(e) => setSendScope(e.target.value)}
              >
                <option value="all">All Users</option>
                {isSuperAdmin && (
                  <option value="tenant_admins">All Tenant Admins</option>
                )}
                <option value="department">By Department</option>
                <option value="role">By Role</option>
                <option value="single">Single User</option>
                {isSuperAdmin && (
                  <option value="tenant_admin_single">Single Tenant Admin</option>
                )}
              </select>

              {(sendScope === "single" || sendScope === "tenant_admin_single") && (
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  disabled={usersLoading}
                >
                  <option value="">
                    {usersLoading
                      ? "Loading users..."
                      : sendScope === "tenant_admin_single"
                      ? "Select tenant admin"
                      : "Select user"}
                  </option>
                  {(sendScope === "tenant_admin_single"
                    ? tenantAdminUsers
                    : users
                  ).map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username}
                    </option>
                  ))}
                </select>
              )}

              {sendScope === "department" && (
                <select
                  value={selectedDepartmentId}
                  onChange={(e) => setSelectedDepartmentId(e.target.value)}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.department_name}
                    </option>
                  ))}
                </select>
              )}

              {sendScope === "role" && (
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                >
                  <option value="">Select role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.role_name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="notif-scope">
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
              >
                <option value="">Template (optional)</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} v{t.version}
                  </option>
                ))}
              </select>

              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
              />
            </div>

            <input
              placeholder="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <textarea
              placeholder="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />

            <input
              placeholder="Attachment URL (optional)"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
            />

            <div className="notif-actions">
              <button className="btn btn-primary" onClick={handleSendNow} disabled={loading}>
                {loading ? "Sending..." : "Send Now"}
              </button>
              <button className="btn btn-ghost" onClick={handleSchedule} disabled={loading}>
                Schedule
              </button>
              <button className="btn btn-ghost" onClick={handlePreview} disabled={loading}>
                Preview
              </button>
              <button className="btn btn-ghost" onClick={handleTestEmail} disabled={loading}>
                Test Email
              </button>
            </div>

            {previewData && (
              <div className="notif-preview">
                <strong>Preview</strong>
                <div className="preview-title">{previewData.title}</div>
                <div className="preview-body">{previewData.message}</div>
              </div>
            )}
          </div>
        )}

          {/* FEED: RECENT */}
          {notifSubTab === "notifications" && (
          <>
          <div className="feed-toolbar">
            <button className="btn btn-ghost" onClick={markAllRead}>
              Mark all read
            </button>
          </div>
          <div className="section-card">
            <div className="section-title">Recent Notifications</div>
            <div className="feed">
              {feed.length === 0 && (
                <div className="empty-feed">No notifications yet</div>
              )}

              {feed.slice(0, 5).map((n) => (
                <div
                  key={n.id}
                  className={`feed-item ${n.unread ? "unread" : ""}`}
                  onClick={() => markRead(n.id)}
                >
                  <div className="feed-header">
                    <div className="feed-title">
                      {n.unread && <span className="unread-dot" />}
                      <b>{n.title}</b>
                      {n.pinned && <span className="pill">Pinned</span>}
                    </div>
                    <div className="feed-meta">
                      {n.created_at && (
                        <span className="feed-time">{formatDateTime(n.created_at)}</span>
                      )}
                      {isAdmin && (
                        <div className="feed-menu">
                          <button
                            className="icon-btn"
                            onClick={() =>
                              setFeedMenuOpen((prev) => (prev === n.id ? null : n.id))
                            }
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          {feedMenuOpen === n.id && (
                            <div className="feed-menu-dropdown">
                              <button
                                className="menu-item"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  openEditNotification(n);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                className="menu-item"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  copyLink(n.id);
                                }}
                              >
                                Copy link
                              </button>
                              <button
                                className="menu-item danger"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  setConfirmState({
                                    open: true,
                                    id: n.id,
                                    name: n.title,
                                    kind: "notification",
                                    message: n.message,
                                  });
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <p>{n.message}</p>
                  {n.attachment_url && (
                    <a className="attachment-link" href={n.attachment_url} target="_blank" rel="noreferrer">
                      <Link2 size={14} /> Attachment
                    </a>
                  )}
                  <div className="feed-actions">
                    <button
                      className={`action-btn ${n.user_liked ? "active" : ""}`}
                      onClick={() => toggleLike(n.id)}
                    >
                      <ThumbsUp size={14} />
                      Like {n.likes_count || 0}
                    </button>
                    <button className="action-btn" onClick={() => toggleComments(n.id)}>
                      <MessageSquare size={14} />
                      Comment {n.comments_count || 0}
                    </button>
                    {isAdmin && (
                      <button className="action-btn" onClick={() => togglePin(n.id)}>
                        <Pin size={14} />
                        {n.pinned ? "Unpin" : "Pin"}
                      </button>
                    )}
                  </div>
                  <div className="reaction-bar">
                    {["👍", "🎉", "❤️"].map((emoji) => (
                      <button
                        key={`${n.id}-${emoji}`}
                        className={`reaction-btn ${
                          (n.user_reactions || []).includes(emoji) ? "active" : ""
                        }`}
                        onClick={() => toggleReaction(n.id, emoji)}
                      >
                        <span>{emoji}</span>
                        <span>{(n.reactions && n.reactions[emoji]) || 0}</span>
                      </button>
                    ))}
                  </div>

                  {commentsOpen[n.id] && (
                    <div className="feed-comments">
                      <div className="comment-input">
                        <input
                          placeholder="Write a comment..."
                          value={commentInput[n.id] || ""}
                          onChange={(e) =>
                            setCommentInput((prev) => ({
                              ...prev,
                              [n.id]: e.target.value,
                            }))
                          }
                        />
                        <button className="btn btn-primary" onClick={() => addComment(n.id)}>Post</button>
                      </div>
                      <div className="comment-list">
                        {(commentsById[n.id] || []).length === 0 && (
                          <div className="chat-muted">No comments</div>
                        )}
                        {(commentsById[n.id] || []).map((c) => (
                          <div key={c.id} className="comment-item">
                            <span className="comment-user">{c.user_name}</span>
                            <span className="comment-text">{c.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* FEED: HISTORY */}
          <div className="section-card">
            <div className="section-title">History</div>
            <div className="feed">
              {feed.slice(5, 5 + showHistoryCount).map((n) => (
                <div
                  key={n.id}
                  className={`feed-item ${n.unread ? "unread" : ""}`}
                  onClick={() => markRead(n.id)}
                >
                  <div className="feed-header">
                    <div className="feed-title">
                      {n.unread && <span className="unread-dot" />}
                      <b>{n.title}</b>
                      {n.pinned && <span className="pill">Pinned</span>}
                    </div>
                    <div className="feed-meta">
                      {n.created_at && (
                        <span className="feed-time">{formatDateTime(n.created_at)}</span>
                      )}
                      {isAdmin && (
                        <div className="feed-menu">
                          <button
                            className="icon-btn"
                            onClick={() =>
                              setFeedMenuOpen((prev) => (prev === n.id ? null : n.id))
                            }
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          {feedMenuOpen === n.id && (
                            <div className="feed-menu-dropdown">
                              <button
                                className="menu-item"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  openEditNotification(n);
                                }}
                              >
                                Edit
                              </button>
                              <button
                                className="menu-item"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  copyLink(n.id);
                                }}
                              >
                                Copy link
                              </button>
                              <button
                                className="menu-item danger"
                                onClick={() => {
                                  setFeedMenuOpen(null);
                                  setConfirmState({
                                    open: true,
                                    id: n.id,
                                    name: n.title,
                                    kind: "notification",
                                    message: n.message,
                                  });
                                }}
                              >
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <p>{n.message}</p>
                  {n.attachment_url && (
                    <a className="attachment-link" href={n.attachment_url} target="_blank" rel="noreferrer">
                      <Link2 size={14} /> Attachment
                    </a>
                  )}
                </div>
              ))}
              {feed.length > 5 + showHistoryCount && (
                <button
                  className="action-btn"
                  onClick={() => setShowHistoryCount((v) => v + 5)}
                >
                  Show more
                </button>
              )}
            </div>
          </div>
          </>
          )}

          {isAdmin && notifSubTab === "templates" && (
            <div className="section-card">
              <h4>Templates</h4>
              <div className="grid-2">
                <input
                  placeholder="Template name"
                  value={newTemplate.name}
                  onChange={(e) =>
                    setNewTemplate((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                <input
                  placeholder="Subject"
                  value={newTemplate.subject}
                  onChange={(e) =>
                    setNewTemplate((prev) => ({ ...prev, subject: e.target.value }))
                  }
                />
              </div>
              <textarea
                placeholder="Template body (use {{name}}, {{date}})"
                value={newTemplate.body}
                onChange={(e) =>
                  setNewTemplate((prev) => ({ ...prev, body: e.target.value }))
                }
              />
              <div className="notif-actions">
                <button className="btn btn-primary" onClick={createTemplate}>Create Template</button>
                <button className="btn btn-ghost" onClick={createTemplateVersion}>
                  Save New Version (uses Title/Message)
                </button>
              </div>

              <div className="list">
                {templates.map((t) => (
                  <div key={t.id} className="list-item">
                    <div>
                      <strong>{t.name}</strong> v{t.version}
                      {!t.is_approved && <span className="pill">Pending</span>}
                    </div>
                    <div className="list-actions">
                      {!t.is_approved && (
                        <button className="btn btn-ghost" onClick={() => approveTemplate(t.id)}>Approve</button>
                      )}
                      <button
                        className="btn btn-danger"
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            id: t.id,
                            name: t.name,
                            kind: "template",
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isAdmin && notifSubTab === "reminders" && (
            <div className="section-card">
              <h4>Reminders & Alerts</h4>
              <div className="grid-2">
                <input
                  placeholder="Reminder name"
                  value={newReminder.name}
                  onChange={(e) =>
                    setNewReminder((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                <select
                  value={newReminder.event_type}
                  onChange={(e) =>
                    setNewReminder((prev) => ({ ...prev, event_type: e.target.value }))
                  }
                >
                  <option value="birthday">Birthday</option>
                  <option value="anniversary">Work Anniversary</option>
                  <option value="custom">Custom Event</option>
                </select>
                <input
                  type="number"
                  placeholder="Offset days"
                  value={newReminder.offset_days}
                  onChange={(e) =>
                    setNewReminder((prev) => ({
                      ...prev,
                      offset_days: Number(e.target.value),
                    }))
                  }
                />
                <select
                  value={newReminder.template_id}
                  onChange={(e) =>
                    setNewReminder((prev) => ({ ...prev, template_id: e.target.value }))
                  }
                >
                  <option value="">Template (optional)</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} v{t.version}
                    </option>
                  ))}
                </select>
              </div>

              <div className="checks">
                <label>
                  <input
                    type="checkbox"
                    checked={newReminder.notify_employee}
                    onChange={(e) =>
                      setNewReminder((prev) => ({
                        ...prev,
                        notify_employee: e.target.checked,
                      }))
                    }
                  />
                  Employee
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={newReminder.notify_manager}
                    onChange={(e) =>
                      setNewReminder((prev) => ({
                        ...prev,
                        notify_manager: e.target.checked,
                      }))
                    }
                  />
                  Manager
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={newReminder.notify_tenant_admin}
                    onChange={(e) =>
                      setNewReminder((prev) => ({
                        ...prev,
                        notify_tenant_admin: e.target.checked,
                      }))
                    }
                  />
                  Tenant Admin
                </label>
              </div>
              <button className="btn btn-primary" onClick={createReminder}>Create Reminder</button>

              <div className="list">
                {reminders.map((r) => (
                  <div key={r.id} className="list-item">
                    <div>
                      <strong>{r.name}</strong> — {r.event_type}
                    </div>
                    <div className="list-actions">
                      <button
                        className="btn btn-danger"
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            id: r.id,
                            name: r.name,
                            kind: "reminder",
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isAdmin && notifSubTab === "events" && (
            <div className="section-card">
              <h4>Custom Events</h4>
              <div className="grid-2">
                <select
                  value={newCustomEvent.user_id}
                  onChange={(e) =>
                    setNewCustomEvent((prev) => ({ ...prev, user_id: e.target.value }))
                  }
                >
                  <option value="">Select user</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Event name"
                  value={newCustomEvent.name}
                  onChange={(e) =>
                    setNewCustomEvent((prev) => ({ ...prev, name: e.target.value }))
                  }
                />
                <input
                  type="date"
                  value={newCustomEvent.event_date}
                  onChange={(e) =>
                    setNewCustomEvent((prev) => ({ ...prev, event_date: e.target.value }))
                  }
                />
              </div>
              <button className="btn btn-primary" onClick={createCustomEvent}>Create Event</button>
              <div className="list">
                {customEvents.map((e) => (
                  <div key={e.id} className="list-item">
                    <div>
                      <strong>{e.name}</strong> — {e.event_date}
                    </div>
                    <div className="list-actions">
                      <button className="btn btn-ghost" onClick={() => sendCustomEvent(e.id)}>Send</button>
                      <button
                        className="btn btn-danger"
                        onClick={() =>
                          setConfirmState({
                            open: true,
                            id: e.id,
                            name: e.name,
                            kind: "event",
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isAdmin && notifSubTab === "events" && (
            <div className="section-card">
              <h4>System Events</h4>
              <div className="list">
                {systemEvents.slice(0, 20).map((e) => (
                  <div key={e.id} className="list-item">
                    <div>{e.name}</div>
                    <div className="list-actions">
                      <button className="btn btn-ghost" onClick={() => broadcastSystemEvent(e.id)}>
                        Send
                      </button>
                      <button className="btn btn-ghost" onClick={() => toggleSystemEvent(e.id)}>
                        {e.is_enabled ? "Disable" : "Enable"}
                      </button>
                    </div>
                  </div>
                ))}
                {systemEvents.length > 20 && (
                  <div className="chat-muted">
                    Showing 20 of {systemEvents.length} system events
                  </div>
                )}
              </div>
            </div>
          )}

          {isAdmin && notifSubTab === "scheduled" && (
            <div className="section-card">
              <h4>Scheduled Notifications</h4>
              <div className="list">
                {scheduledList.length === 0 && (
                  <div className="chat-muted">No scheduled notifications</div>
                )}
                {scheduledList.map((s) => (
                  <div key={s.id} className="list-item">
                    <div>
                      <strong>{s.title}</strong> — {s.status}
                    </div>
                    <div className="chat-muted">{formatDateTime(s.scheduled_at)}</div>
                    <div className="list-actions">
                      {s.status === "pending" && (
                        <>
                          <button
                            className="btn btn-ghost"
                            onClick={() =>
                              axios.post(`/api/notifications/scheduled/${s.id}/action/`, {
                                action: "send_now",
                              }).then(loadScheduled)
                            }
                          >
                            Send now
                          </button>
                          <button
                            className="btn btn-danger"
                            onClick={() =>
                              axios.post(`/api/notifications/scheduled/${s.id}/action/`, {
                                action: "cancel",
                              }).then(loadScheduled)
                            }
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- CHAT PANEL ---------------- */}
      {activeTab === "chat" && (
        <div className="chat-panel">
        <div className="chat-header">
          <h3>Chat</h3>
          <div className="chat-header-actions">
            <button
              className="chat-create"
              onClick={() => {
                setShowGroupModal(true);
                setGroupError("");
                setGroupName("");
                setGroupMembers([]);
              }}
            >
              <Plus size={14} /> New Group
            </button>
          </div>
        </div>

        {chatError && <div className="notif-error">{chatError}</div>}

        <div className="chat-layout">
          <div className="chat-users">
            {isSuperAdmin && (
              <div className="chat-filter">
                <select
                  className="chat-filter-select"
                  value={chatFilter}
                  onChange={(e) => setChatFilter(e.target.value)}
                >
                  <option value="all">All Users</option>
                  <option value="tenant_admins">Tenant Admins</option>
                </select>
              </div>
            )}
            <div className="chat-section-title">Groups</div>
            {chatGroupsLoading && <div className="chat-muted">Loading groups...</div>}
            {!chatGroupsLoading && chatGroups.length === 0 && (
              <div className="chat-muted">No groups yet</div>
            )}
            {chatGroups.map((g) => {
              const isActive = activeChatType === "group" && String(activeChatGroupId) === String(g.id);
              return (
                <button
                  key={`group-${g.id}`}
                  className={`chat-user chat-group ${isActive ? "active" : ""}`}
                  onClick={() => handleSelectChatGroup(g.id)}
                >
                  <div className="chat-user-meta">
                    <span className="chat-user-name">{g.name}</span>
                    <span className="chat-group-meta">Created by {g.created_by_name || "—"}</span>
                  </div>
                  <span className="chat-group-count">{(g.members || []).length}</span>
                </button>
              );
            })}

            <div className="chat-section-title">People</div>
            {chatUsersLoading && <div className="chat-muted">Loading users...</div>}
            {!chatUsersLoading && visibleChatUsers.length === 0 && (
              <div className="chat-muted">No users found</div>
            )}
            {visibleChatUsers.map((u) => {
              const unread = chatUnread[u.id] || 0;
              const isActive =
                activeChatType === "dm" && String(activeChatUserId) === String(u.id);
              const displayName = u.username;
              return (
                <button
                  key={u.id}
                  className={`chat-user ${isActive ? "active" : ""}`}
                  onClick={() => handleSelectChatUser(u.id)}
                >
                  <span className="chat-user-name">{displayName}</span>
                  {unread > 0 && <span className="chat-badge">{unread}</span>}
                </button>
              );
            })}
          </div>

          <div className="chat-thread">
            {!activeChatUserId && !activeChatGroupId && (
              <div className="chat-muted">Select a user or group to start chatting</div>
            )}

            {(activeChatUserId || activeChatGroupId) && (
              <>
                <div className="chat-thread-header">
                  {activeChatType === "group" && activeGroup && (
                    <div className="chat-thread-info">
                      <div className="chat-thread-title">{activeGroup.name}</div>
                      <div className="chat-thread-sub">
                        Created by {activeGroup.created_by_name || "—"}
                      </div>
                    </div>
                  )}
                  {activeChatType === "dm" && activeUser && (
                    <div className="chat-thread-info">
                      <div className="chat-thread-title">{activeUser.username}</div>
                      <div className="chat-thread-sub">Direct message</div>
                    </div>
                  )}
                  {activeChatType === "group" && activeGroup && (
                    <div className="chat-thread-meta">
                      <button
                        className="chat-members-btn"
                        onClick={() => setShowGroupMembers((v) => !v)}
                      >
                        Members ({(activeGroup.members || []).length})
                      </button>
                    </div>
                  )}
                </div>

                {activeChatType === "group" && activeGroup && showGroupMembers && (
                  <div className="group-members-panel">
                    <div className="group-members-title">Group members</div>
                    <div className="group-members-grid">
                      {(activeGroup.members || []).map((m) => (
                        <div key={m.id} className="group-member-chip">
                          <span className="group-member-name">{m.username}</span>
                        </div>
                      ))}
                      {(activeGroup.members || []).length === 0 && (
                        <div className="chat-muted">No members</div>
                      )}
                    </div>
                  </div>
                )}

                <div className="chat-box">
                  {chatMessages.length === 0 && (
                    <div className="chat-muted">No messages yet</div>
                  )}
                  {chatMessages.map((m) => {
                    const isMine = String(m.sender) === String(currentUserId);
                    return (
                      <div
                        key={m.id}
                        className={`msg ${isMine ? "admin" : "user"}`}
                      >
                        {activeChatType === "group" && (
                          <span className="msg-sender">
                            {isMine ? "You" : m.sender_name || "User"}
                          </span>
                        )}
                        <span className="msg-text">{m.message}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="chat-input-row">
                  <input
                    placeholder={
                      activeChatType === "group"
                        ? "Message the group..."
                        : "Type message..."
                    }
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") sendChatMessage();
                    }}
                    disabled={chatLoading}
                  />
                  <button className="btn btn-primary" onClick={sendChatMessage} disabled={chatLoading}>
                    Send
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      )}

      {confirmState.open && (
        <div className="confirm-overlay">
          <div className="confirm-modal">
            <h4>
              {confirmState.kind === "reminder"
                ? "Delete Reminder"
                : confirmState.kind === "event"
                ? "Delete Event"
                : confirmState.kind === "notification"
                ? "Delete Notification"
                : "Delete Template"}
            </h4>
            <p>
              Are you sure you want to delete{" "}
              <strong>
                {confirmState.name ||
                  (confirmState.kind === "reminder"
                    ? "this reminder"
                    : confirmState.kind === "event"
                    ? "this event"
                    : "this template")}
              </strong>
              ?
            </p>
            {confirmState.kind === "notification" && confirmState.message && (
              <div className="confirm-preview">
                <div className="confirm-preview-title">{confirmState.name}</div>
                <div className="confirm-preview-body">{confirmState.message}</div>
              </div>
            )}
            <div className="confirm-actions">
              <button
                className="btn btn-ghost"
                onClick={() =>
                  setConfirmState({ open: false, id: null, name: "", kind: "", message: "" })
                }
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleConfirmDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {editState.open && (
        <div className="confirm-overlay">
          <div className="confirm-modal">
            <h4>Edit Notification</h4>
            <label>
              Title
              <input
                value={editState.title}
                onChange={(e) =>
                  setEditState((prev) => ({ ...prev, title: e.target.value }))
                }
              />
            </label>
            <label>
              Message
              <textarea
                value={editState.message}
                onChange={(e) =>
                  setEditState((prev) => ({ ...prev, message: e.target.value }))
                }
              />
            </label>
            <label>
              Attachment URL (optional)
              <input
                value={editState.attachment_url}
                onChange={(e) =>
                  setEditState((prev) => ({ ...prev, attachment_url: e.target.value }))
                }
              />
            </label>
            <div className="confirm-actions">
              <button
                className="btn btn-ghost"
                onClick={() =>
                  setEditState({ open: false, id: null, title: "", message: "", attachment_url: "" })
                }
              >
                Cancel
              </button>
              <button className="btn btn-primary" onClick={saveEditNotification}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showGroupModal && (
        <div className="group-modal">
          <div className="group-modal-inner">
            <h4>Create Group</h4>
            {groupError && <div className="notif-error">{groupError}</div>}
            <div className="group-form">
              <label>
                Group name
                <input
                  placeholder="e.g. HR Team"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
              </label>
              <div className="group-members">
                <div className="group-members-title">Select members</div>
                <div className="group-members-list">
                  {chatUsers.map((u) => (
                    <label key={u.id} className="group-member">
                      <input
                        type="checkbox"
                        checked={groupMembers.includes(u.id)}
                        onChange={() => toggleGroupMember(u.id)}
                      />
                      <span>{u.username}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="group-actions">
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setShowGroupModal(false);
                  setGroupError("");
                }}
              >
                Cancel
              </button>
              <button className="btn btn-primary" onClick={createChatGroup}>
                Create Group
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

