// src/layouts/AdminLayout.jsx
import React, { useEffect, useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BarChart2,
  Settings,
  CreditCard,
  LogOut,
  Menu,
  Bell,
} from "lucide-react";

import "./AdminLayout.css";

export default function AdminLayout() {
  const navigate = useNavigate();

  const [adminName, setAdminName] = useState("Admin");
  const [panelName, setPanelName] = useState("Admin");
  const [permissions, setPermissions] = useState([]);
  const [initial, setInitial] = useState("A");
  const [avatarColor, setAvatarColor] = useState("#0b2349");
  const [userData, setUserData] = useState(null);
  const [isTenantAdmin, setIsTenantAdmin] = useState(false);

  // ✅ MISSING STATE (CRITICAL FIX)
  const [isSidebarOpen, setSidebarOpen] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth >= 768 : true)
  );

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) {
      navigate("/login");
      return;
    }

    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");

    setUserData(storedUser);
    setIsTenantAdmin(!!storedUser.is_tenant_admin);

    const name =
      storedUser.username ||
      `${storedUser.first_name || ""} ${storedUser.last_name || ""}`.trim() ||
      "Admin";

    setAdminName(name);
    setPanelName(storedUser.role_name || "Admin");
    setPermissions(storedUser.permissions || []);

    const first = name.charAt(0).toUpperCase();
    setInitial(first);
    setAvatarColor(generateColor(first));
  }, [navigate]);

  const has = (p) => permissions.includes(p);

  const generateColor = (char) => {
    const colors = [
      "#0b2349",
      "#F97316",
      "#1E88E5",
      "#43A047",
      "#9C27B0",
      "#E53935",
      "#00897B",
      "#6D4C41",
    ];
    const index = (char.charCodeAt(0) - 65) % colors.length;
    return colors[index];
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${isSidebarOpen ? "open" : ""}`}>
        <h2 className="sidebar-title">{panelName} Panel</h2>

        <nav className="sidebar-nav">
          <NavLink
            to="/admin/dashboard"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>

          {has("view_manage_user") && (
            <NavLink
              to="/admin/users"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
              onClick={closeSidebar}
            >
              <Users size={18} /> Manage Users
            </NavLink>
          )}

          {isTenantAdmin && (
            <NavLink
              to="/admin/billing"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
              onClick={closeSidebar}
            >
              <CreditCard size={18} /> Plans & Billing
            </NavLink>
          )}

          {/* ✅ Notifications (FIXED) */}
          <NavLink
            to="/admin/notifications"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <Bell size={18} /> Notifications & Chat
          </NavLink>

          {has("view_reports") && (
            <NavLink
              to="/admin/reports"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
              onClick={closeSidebar}
            >
              <BarChart2 size={18} /> Reports
            </NavLink>
          )}

          {(has("view_settings") ||
            has("manage_roles") ||
            has("manage_departments")) && (
            <NavLink
              to="/admin/settings"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
              onClick={closeSidebar}
            >
              <Settings size={18} /> Settings
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="admin-main-wrapper">
        <header className="admin-header">
          <button
            className="header-menu-btn"
            onClick={toggleSidebar}
            aria-label="Toggle menu"
          >
            <Menu size={22} />
          </button>

          <span className="header-title">Welcome, {adminName}</span>

          <div
            className="profile-box"
            onClick={() => navigate("/admin/profile")}
            style={{ cursor: "pointer" }}
          >
            <div className="avatar" style={{ backgroundColor: avatarColor }}>
              {initial}
            </div>

            <span className="profile-name">{adminName}</span>

            <button
              className="logout-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleLogout();
              }}
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
