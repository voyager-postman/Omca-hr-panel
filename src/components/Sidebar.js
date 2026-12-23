import React from "react";
import { NavLink } from "react-router-dom";
import { useHrAuth } from "../context/HrAuthContext";

export default function Sidebar() {
  // eslint-disable-next-line no-unused-vars
  const { isAdmin, isHR, isManager, hasPermission, hasAnyPermission } =
    useHrAuth();

  const menuItems = [
    {
      path: "/dashboard",
      icon: "fa-dashboard",
      label: "HR Dashboard",
      visible: true,
    },
    {
      path: "/staff",
      icon: "fa-users",
      label: "Staff HR Management",
      visible:
        isAdmin || isHR || isManager || hasPermission("canManageStaffHR"),
    },
    {
      path: "/attendance",
      icon: "fa-clock-o",
      label: "Attendance",
      visible: true,
    },
    {
      path: "/shifts",
      icon: "fa-calendar-check-o",
      label: "Shifts",
      visible: hasPermission("canManageShifts"),
    },
    {
      path: "/holidays",
      icon: "fa-sun-o",
      label: "Holidays",
      visible: true,
    },
    /* Temporarily hidden — uncomment later when needed
    {
      path: "/leaves",
      icon: "fa-calendar-minus-o",
      label: "Leaves",
      visible: true,
    },
    {
      path: "/overtime",
      icon: "fa-hourglass-half",
      label: "Overtime",
      visible: true,
    },
    {
      path: "/salaries",
      icon: "fa-money",
      label: "Salary Structure",
      visible: true,
    },
    {
      path: "/payroll",
      icon: "fa-calculator",
      label: "Payroll",
      visible: hasAnyPermission(["canProcessPayroll", "canApprovePayroll"]),
    },
    {
      path: "/payslips",
      icon: "fa-file-pdf-o",
      label: "Payslips",
      visible: true,
    },
    {
      path: "/payments",
      icon: "fa-credit-card",
      label: "Salary Payments",
      visible: true,
    },
    {
      path: "/advances",
      icon: "fa-hand-holding-usd",
      label: "Advance Salary",
      visible: true,
    },
    {
      path: "/reports",
      icon: "fa-bar-chart",
      label: "HR Reports & Audit",
      visible: hasAnyPermission(["canViewHRReports", "canManageHRSettings"]),
    },
    {
      path: "/settings",
      icon: "fa-cog",
      label: "HR Settings & Roles",
      visible: isAdmin || isHR || hasPermission("canManageHRSettings"),
    },
    */
  ];

  return (
    <div className="sidebar" id="sidebar">
      <div className="sidebar-inner slimscroll">
        <div id="sidebar-menu" className="sidebar-menu">
          <ul>
            {menuItems
              .filter((item) => item.visible)
              .map((item) => (
                <li key={item.path}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) => (isActive ? "active" : "")}
                  >
                    <i className={`fa ${item.icon}`} />
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
