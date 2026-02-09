// src/App.jsx
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// ---------- AUTH & COMMON ----------
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOtp from "./pages/VerifyOtp";
import LandingPage from "./pages/LandingPage";

// ---------- USER ----------
import Dashboard from "./pages/Dashboard";
import AddressPage from "./pages/AddressPage";
import ViewProfile from "./pages/ViewProfile";
import ChangePassword from "./pages/ChangePassword";
import EditProfilePage from "./pages/EditProfile";
import PlansPage from "./pages/PlansPage";
import AIChat from "./pages/AIChat";
import BillingPage from "./pages/BillingPage";
import NotificationsChat from "./pages/NotificationsChat";
import MyKyeDocs from "./pages/MyKyeDocs";

// ---------- ADMIN ----------
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./admin/AdminDashboard";
import ManageUsers from "./admin/ManageUsers";
import AddUserPage from "./admin/AddUserPage";
import EditUserPage from "./admin/EditUserPage";
import Reports from "./admin/Reports";
import AdminSettings from "./admin/AdminSettings";
import AdminBillingPage from "./admin/AdminBillingPage";
import AdminKYE from "./admin/AdminKYE";
import AdminDocuments from "./admin/AdminDocuments.jsx";
import AdminDocumentsList from "./admin/AdminDocumentsList";

// ---------- SUPERADMIN ----------
import SuperAdminLayout from "./layouts/SuperAdminLayout";
import SuperAdminDashboard from "./superadmin/SuperAdminDashboard";
import TenantList from "./superadmin/TenantList";
import ManageAllUsers from "./superadmin/ManageAllUsers";
import SuperAdminReports from "./superadmin/SuperAdminReports";
import TenantReportPage from "./superadmin/TenantReportPage";
import SuperAdminDatabase from "./superadmin/SuperAdminDatabase";
import SuperAdminNotifications from "./superadmin/SuperAdminNotifications";

// ---------- ROUTE GUARDS ----------
import ProtectedRoute from "./components/ProtectedRoute";
import AdminProtectedRoute from "./components/AdminProtectedRoute";
import SuperAdminProtectedRoute from "./components/SuperAdminProtectedRoute";

// ---------- LAYOUT ----------
import UserLayout from "./layouts/UserLayout";

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  // Sync user across tabs / logout
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === "user") {
        try {
          setUser(JSON.parse(e.newValue || "null"));
        } catch {
          setUser(null);
        }
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // -----------------------------------------
  // DEFAULT ROUTE BASED ON USER TYPE
  // -----------------------------------------
  const getDefaultRoute = () => {
    if (!user) return "/login";

    if (user.is_superadmin) return "/superadmin/dashboard";

    if (
      user.is_tenant_admin ||
      user.permissions?.includes("view_manage_user")
    ) {
      return "/admin/dashboard";
    }

    return "/dashboard";
  };

  return (
    <>
      <ToastContainer />

      <Routes>
        {/* ROOT */}
        <Route
          path="/"
          element={user ? <Navigate to={getDefaultRoute()} /> : <LandingPage />}
        />

        {/* PUBLIC AUTH */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />

        {/* USER ROUTES */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <UserLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<ViewProfile />} />
          <Route path="addresses" element={<AddressPage />} />
          <Route
            path="edit-profile"
            element={<EditProfilePage isAdminRoute={false} />}
          />
          <Route path="change-password" element={<ChangePassword />} />
          <Route path="account/plans" element={<PlansPage />} />
          <Route path="account/ai" element={<AIChat />} />
          <Route path="account/kye-docs" element={<MyKyeDocs />} />
          <Route path="billing" element={<BillingPage />} />
          <Route
            path="notifications"
            element={<NotificationsChat isAdmin={false} />}
          />
        </Route>

        {/* ADMIN ROUTES */}
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminLayout />
            </AdminProtectedRoute>
          }
        >
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="users/add" element={<AddUserPage />} />
          <Route path="users/edit/:id" element={<EditUserPage />} />
          <Route path="users/:userId" element={<ViewProfile />} />
          <Route path="profile" element={<ViewProfile />} />
          <Route
            path="profile/edit"
            element={<EditProfilePage isAdminRoute={true} />}
          />
          <Route path="change-password" element={<ChangePassword />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="billing" element={<AdminBillingPage />} />
          <Route
            path="notifications"
            element={<NotificationsChat isAdmin={true} />}
          />
          <Route path="kye" element={<AdminKYE />} />
          <Route path="documents" element={<AdminDocumentsList />} />
          <Route path="documents/:userId" element={<AdminDocuments />} />
        </Route>

        {/* SUPER ADMIN ROUTES */}
        <Route
          path="/superadmin"
          element={
            <SuperAdminProtectedRoute>
              <SuperAdminLayout />
            </SuperAdminProtectedRoute>
          }
        >
          <Route path="dashboard" element={<SuperAdminDashboard />} />
          <Route path="database" element={<SuperAdminDatabase />} />
          <Route path="notifications" element={<SuperAdminNotifications />} />
          <Route path="tenants" element={<TenantList />} />
          <Route path="users" element={<ManageAllUsers />} />
          <Route path="reports" element={<SuperAdminReports />} />
          <Route path="reports/:tenantId" element={<TenantReportPage />} />
        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to={getDefaultRoute()} />} />
      </Routes>
    </>
  );
}

export default App;
