import NotificationsChat from "../pages/NotificationsChat";

export default function SuperAdminNotifications() {
  return <NotificationsChat isAdmin={true} isSuperAdmin={true} />;
}
