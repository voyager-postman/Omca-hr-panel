import React from "react";
import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./App.css";
import "./hrTheme.css";

import { HrAuthProvider } from "./context/HrAuthContext";
import { MainLayout, ProtectedRoute } from "./components/MainLayout";
import Login from "./pages/auth/Login";
import HrDashboard from "./pages/hr/HrDashboard";
import StaffManagement from "./pages/hr/StaffManagement";
import AttendancePage from "./pages/hr/AttendancePage";
import ShiftsPage from "./pages/hr/ShiftsPage";
import LeavesPage from "./pages/hr/LeavesPage";
import HolidaysPage from "./pages/hr/HolidaysPage";
import OvertimePage from "./pages/hr/OvertimePage";
import SalariesPage from "./pages/hr/SalariesPage";
import PayrollPage from "./pages/hr/PayrollPage";
import PayslipsPage from "./pages/hr/PayslipsPage";
import PaymentsPage from "./pages/hr/PaymentsPage";
import AdvancesPage from "./pages/hr/AdvancesPage";
import ReportsPage from "./pages/hr/ReportsPage";
import SettingsPage from "./pages/hr/SettingsPage";

export default function App() {
  return (
    <HrAuthProvider>
      <Router basename={process.env.PUBLIC_URL || ""}>
        <Routes>
          <Route path="/" element={<Login />} />

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<HrDashboard />} />
            <Route path="/staff" element={<StaffManagement />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route
              path="/shifts"
              element={
                <ProtectedRoute requiredPermissions={["canManageShifts"]}>
                  <ShiftsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/leaves" element={<LeavesPage />} />
            <Route path="/holidays" element={<HolidaysPage />} />
            <Route path="/overtime" element={<OvertimePage />} />
            <Route path="/salaries" element={<SalariesPage />} />
            <Route
              path="/payroll"
              element={
                <ProtectedRoute
                  requiredPermissions={[
                    "canProcessPayroll",
                    "canApprovePayroll",
                  ]}
                >
                  <PayrollPage />
                </ProtectedRoute>
              }
            />
            <Route path="/payslips" element={<PayslipsPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/advances" element={<AdvancesPage />} />
            <Route
              path="/reports"
              element={
                <ProtectedRoute
                  requiredPermissions={[
                    "canViewHRReports",
                    "canManageHRSettings",
                  ]}
                >
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Router>
      <ToastContainer position="top-right" autoClose={3000} />
    </HrAuthProvider>
  );
}
