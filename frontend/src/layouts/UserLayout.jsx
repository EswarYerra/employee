// src/layouts/UserLayout.jsx
import React, { useContext, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  FiHome,
  FiUser,
  FiLogOut,
  FiCpu,
  FiPackage,
  FiMenu,
  FiBell,
  FiFileText,
} from "react-icons/fi";

import "./UserLayout.css";
import { UserContext } from "../context/UserContext";
import logo from "../assets/evolvix-logo-full.png";

export default function UserLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(UserContext);

  const [isSidebarOpen, setIsSidebarOpen] = useState(
    () => (typeof window !== "undefined" ? window.innerWidth >= 768 : true)
  );

  const storedUser = user || JSON.parse(localStorage.getItem("user") || "null");

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const toggleSidebar = () => setIsSidebarOpen((prev) => !prev);
  const closeSidebar = () => setIsSidebarOpen(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsSidebarOpen(true);
      } else {
        setIsSidebarOpen(false);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const canUseAI =
    storedUser?.subscription?.can_use_ai === true ||
    storedUser?.subscription?.features?.can_use_ai === true;

  return (
    <div className="user-layout">
      {/* BACKDROP for mobile */}
      <div
        className={`sidebar-backdrop ${isSidebarOpen ? "show" : ""}`}
        onClick={closeSidebar}
      />

      {/* LEFT SIDEBAR */}
      <aside className={`user-sidebar ${isSidebarOpen ? "open" : ""}`}>
        <h2 className="sidebar-title">User Panel</h2>

        <ul className="sidebar-menu">
          <li className={location.pathname === "/dashboard" ? "active" : ""}>
            <Link to="/dashboard" onClick={closeSidebar}>
              <FiHome className="icon" /> Dashboard
            </Link>
          </li>

          <li className={location.pathname === "/profile" ? "active" : ""}>
            <Link to="/profile" onClick={closeSidebar}>
              <FiUser className="icon" /> Profile
            </Link>
          </li>

          <li className={location.pathname === "/notifications" ? "active" : ""}>
            <NavLink to="/notifications" onClick={closeSidebar}>
              <FiBell className="icon" /> Notifications & Chat
            </NavLink>
          </li>

          <li
            className={
              location.pathname === "/account/plans" ? "active" : ""
            }
          >
            <Link to="/account/plans" onClick={closeSidebar}>
              <FiPackage className="icon" /> Plans
            </Link>
          </li>

          <li
            className={
              location.pathname === "/account/kye-docs" ? "active" : ""
            }
          >
            <Link to="/account/kye-docs" onClick={closeSidebar}>
              <FiFileText className="icon" /> My KYE Docs
            </Link>
          </li>

          {canUseAI && (
            <li className={location.pathname === "/account/ai" ? "active" : ""}>
              <Link to="/account/ai" onClick={closeSidebar}>
                <FiCpu className="icon" /> AI Chat
              </Link>
            </li>
          )}
        </ul>
      </aside>

      {/* CONTENT AREA */}
      <main className="user-content">
        <header className="user-header">
          <div className="header-left">
            <button
              className="header-menu-btn"
              onClick={toggleSidebar}
              aria-label="Toggle menu"
            >
              <FiMenu size={22} />
            </button>

            <div className="header-logo-wrap">
              <img src={logo} alt="Evolvix logo" className="header-logo" />
              <span className="header-logo-text">APTi WFM</span>
            </div>
          </div>

          <div className="header-right">
            <span className="header-user">
              Welcome, {storedUser?.username || "User"}
            </span>

            <button className="header-logout-btn" onClick={handleLogout}>
              <FiLogOut size={18} /> Logout
            </button>
          </div>
        </header>

        <div className="user-page-container">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
