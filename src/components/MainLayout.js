import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { useHrAuth } from "../context/HrAuthContext";
import { LoadingSpinner } from "./CommonUI";

export function MainLayout() {
  return (
    <div className="main-wrapper">
      <Navbar />
      <Sidebar />
      <Outlet />
    </div>
  );
}

export function ProtectedRoute({ children, requiredPermissions = [] }) {
  const { isAuthenticated, loading, hasAnyPermission } = useHrAuth();

  if (loading) {
    return (
      <div className="p-5">
        <LoadingSpinner text="Loading HR workspace..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (requiredPermissions.length > 0 && !hasAnyPermission(requiredPermissions)) {
    return (
      <div className="page-wrapper">
        <div className="content">
          <div className="hr-card text-center py-5">
            <i className="fa fa-lock fa-3x text-warning mb-3" />
            <h4>Access Restricted</h4>
            <p className="text-muted mb-0">
              You do not have the required HR permission to view this module.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
