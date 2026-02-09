// frontend/src/admin/EditUserPage.jsx
import React from "react";
import { useParams } from "react-router-dom";
import EditProfilePage from "../pages/EditProfile";

export default function EditUserPage() {
  const { id } = useParams();
  return <EditProfilePage adminUserId={id} isAdminRoute={true} />;
}
