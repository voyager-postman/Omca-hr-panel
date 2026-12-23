import React from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../img/logo-web-large2.png";
import defaultUser from "../img/user.jpg";
import { useHrAuth } from "../context/HrAuthContext";

export default function Navbar() {
  const navigate = useNavigate();
  const { name, hrRole, hrDetails, logout } = useHrAuth();

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="header">
      <div className="header-left">
        <Link to="/dashboard" className="logo">
          <span className="hr-navbar-logo-wrap">
            <img src={logo} alt="OMCA HR" />
          </span>
        </Link>
      </div>
      <a id="toggle_btn" href="#toggle" onClick={(e) => e.preventDefault()}>
        <i className="fa fa-bars" />
      </a>
      <a id="mobile_btn" className="mobile_btn float-left" href="#sidebar">
        <i className="fa fa-bars" />
      </a>

      <ul className="nav user-menu float-right align-items-center">
        <li className="nav-item d-none d-md-flex align-items-center mr-3">
          <span className="text-white small fw-bold mr-2">OMCA HR Panel</span>
          <span className="hr-role-pill">
            {hrRole}
            {hrDetails?.employeeCode ? ` • ${hrDetails.employeeCode}` : ""}
          </span>
        </li>
        <li className="nav-item dropdown has-arrow">
          <a
            href="#user-menu"
            className="dropdown-toggle nav-link user-link"
            data-toggle="dropdown"
            onClick={(e) => e.preventDefault()}
          >
            <span className="user-img">
              <img
                className="rounded-circle"
                src={defaultUser}
                width="24"
                alt={name}
              />
              <span className="status online" />
            </span>
            <span>{name}</span>
          </a>
          <div className="dropdown-menu dropdown-menu-right">
            <Link className="dropdown-item" to="/dashboard">
              HR Dashboard
            </Link>
            <Link className="dropdown-item" to="/attendance">
              My Attendance
            </Link>
            <Link className="dropdown-item" to="/payslips">
              My Payslips
            </Link>
            <button
              type="button"
              className="dropdown-item text-danger"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </li>
      </ul>
    </div>
  );
}
