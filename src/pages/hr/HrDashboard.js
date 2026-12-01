import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CountUp from "react-countup";
import { toast } from "react-toastify";
import dashboardImg from "../../img/dashboard-doc.png";
import { useHrAuth } from "../../context/HrAuthContext";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import {
  downloadBlobFile,
  formatCurrency,
  formatDate,
  formatTime,
  getTodayIso,
} from "../../utils/formatters";
import { LoadingSpinner, StatusBadge } from "../../components/CommonUI";

export default function HrDashboard() {
  const navigate = useNavigate();
  const { name, hrRole, hrDetails } = useHrAuth();
  const [data, setData] = useState(null);
  const [todayPunch, setTodayPunch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [punchLoading, setPunchLoading] = useState(false);
  const [isWfh, setIsWfh] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const todayIso = getTodayIso();
      const [res, attRes] = await Promise.all([
        hrApi.getDashboard(),
        hrApi
          .getAttendance({ fromDate: todayIso, toDate: todayIso, limit: 1 })
          .catch(() => null),
      ]);
      setData(res?.data || res);
      setTodayPunch(attRes?.data?.[0] || null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load HR dashboard"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getBrowserLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: Math.round(pos.coords.accuracy || 0),
          }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });

  const handleQuickPunch = async (type) => {
    setPunchLoading(true);
    try {
      const location = await getBrowserLocation();
      const payload = {
        source: "Web",
        isWorkFromHome: isWfh,
        ...(location ? { location } : {}),
      };
      if (type === "in") {
        const res = await hrApi.checkIn(payload);
        toast.success(res?.message || "Checked in successfully");
      } else {
        const res = await hrApi.checkOut(payload);
        toast.success(res?.message || "Checked out successfully");
      }
      loadDashboard();
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Check-${type} failed`));
    } finally {
      setPunchLoading(false);
    }
  };

  const handleDownloadLatestPayslip = async () => {
    if (!data?.myLatestPayslip?._id) return;
    try {
      const blob = await hrApi.downloadPayslipPdf(data.myLatestPayslip._id);
      downloadBlobFile(
        blob,
        `Payslip-${data.myLatestPayslip.payslipNumber || "latest"}.pdf`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to download payslip PDF"));
    }
  };

  const today = data?.todayAttendance || {};
  const pending = data?.pendingApprovals || {};
  const totalPending =
    (pending.leaves || 0) +
    (pending.regularizations || 0) +
    (pending.overtime || 0) +
    (pending.advances || 0);

  const kpiCards = [
    {
      label: "Total Active Staff",
      value: data?.totalActiveStaff || 0,
      icon: "fa-users",
      path: "/staff",
    },
    {
      label: "Checked In Today",
      value: today.checkedIn || 0,
      icon: "fa-sign-in",
      path: "/attendance",
    },
    {
      label: "Present / WFH",
      value: (today.present || 0) + (today.wfh || 0),
      icon: "fa-check-circle",
      path: "/attendance",
    },
    {
      label: "Pending Approvals",
      value: totalPending,
      icon: "fa-hourglass-half",
      path: "/leaves",
    },
  ];

  return (
    <div className="page-wrapper hospital-dashboard-page">
      <div className="content">
        {/* Welcome Banner — matches Hospital Panel .overview */}
        <div className="row">
          <div className="col-md-12">
            <div className="overview">
              <div className="row align-items-center">
                <div className="col-md-4 d-flex justify-content-center">
                  <img src={dashboardImg} alt="OMCA HR" />
                </div>
                <div className="col-md-8">
                  <div className="main-heading">
                    <h3>Welcome, {name}</h3>
                    <p className="mb-1">
                      Role: <strong>{hrRole}</strong>
                      {hrDetails?.department
                        ? ` • ${hrDetails.department}`
                        : ""}
                      {hrDetails?.designation
                        ? ` (${hrDetails.designation})`
                        : ""}
                    </p>
                    <p className="mb-0">
                      Date: {data?.date || new Date().toISOString().slice(0, 10)}
                    </p>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
                    <button
                      type="button"
                      className="btn btn-light btn-sm fw-bold px-3"
                      disabled={punchLoading || Boolean(todayPunch?.checkIn)}
                      onClick={() => handleQuickPunch("in")}
                    >
                      <i className="fa fa-sign-in mr-1 text-success" />{" "}
                      {punchLoading
                        ? "Please wait..."
                        : todayPunch?.checkIn
                          ? `Checked In (${formatTime(todayPunch.checkIn)})`
                          : "Quick Check In"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-dark btn-sm fw-bold px-3"
                      disabled={
                        punchLoading ||
                        !todayPunch?.checkIn ||
                        Boolean(todayPunch?.checkOut)
                      }
                      onClick={() => handleQuickPunch("out")}
                    >
                      <i className="fa fa-sign-out mr-1 text-warning" />{" "}
                      {todayPunch?.checkOut
                        ? `Checked Out (${formatTime(todayPunch.checkOut)})`
                        : "Quick Check Out"}
                    </button>
                    <label className="mb-0 ml-2 d-inline-flex align-items-center text-white small">
                      <input
                        type="checkbox"
                        className="mr-1"
                        checked={isWfh}
                        disabled={Boolean(todayPunch?.checkIn)}
                        onChange={(e) => setIsWfh(e.target.checked)}
                      />
                      Work From Home
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="treat-hd mt-3 mb-3">
          <h6>HR & Attendance Overview</h6>
          <span className="line" />
        </div>

        {loading ? (
          <LoadingSpinner text="Loading dashboard metrics..." />
        ) : (
          <>
            <div className="row">
              {kpiCards.map((card) => (
                <div
                  key={card.label}
                  className="col-md-6 col-sm-6 col-lg-6 col-xl-3"
                  style={{ cursor: "pointer" }}
                  onClick={() => navigate(card.path)}
                >
                  <div className="dash-widget1">
                    <div className="dash-widget-bg">
                      <i className={`fa ${card.icon}`} aria-hidden="true" />
                    </div>
                    <div className="dash-widget-info1">
                      <h3>
                        <CountUp start={0} end={card.value} duration={1.2} />
                      </h3>
                      <span className="widget-title">{card.label}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="row mt-2">
              {/* Today's Attendance Breakdown */}
              <div className="col-lg-6">
                <div className="hr-card">
                  <div className="hr-card-header">
                    <h5 className="hr-card-title">Today's Attendance Breakdown</h5>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-info"
                      onClick={() => navigate("/attendance")}
                    >
                      View Attendance
                    </button>
                  </div>
                  <div className="row text-center">
                    {[
                      ["Present", today.present || 0, "success"],
                      ["Late", today.late || 0, "warning"],
                      ["WFH", today.wfh || 0, "info"],
                      ["Half Day", today.halfDay || 0, "warning"],
                      ["On Leave", today.onLeave || 0, "primary"],
                      ["Missed Punch", today.missedPunch || 0, "danger"],
                    ].map(([label, val, tone]) => (
                      <div key={label} className="col-4 mb-3">
                        <div className="p-2 rounded border bg-light">
                          <div className={`h4 mb-0 text-${tone}`}>{val}</div>
                          <small className="text-muted">{label}</small>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pending Approvals */}
              <div className="col-lg-6">
                <div className="hr-card">
                  <div className="hr-card-header">
                    <h5 className="hr-card-title">Pending Approvals</h5>
                  </div>
                  <div className="list-group list-group-flush">
                    {[
                      {
                        label: "Leave Requests",
                        count: pending.leaves || 0,
                        to: "/leaves",
                      },
                      {
                        label: "Attendance Regularizations",
                        count: pending.regularizations || 0,
                        to: "/attendance",
                      },
                      {
                        label: "Overtime Requests",
                        count: pending.overtime || 0,
                        to: "/overtime",
                      },
                      {
                        label: "Advance Salary Requests",
                        count: pending.advances || 0,
                        to: "/advances",
                      },
                    ].map((row) => (
                      <button
                        key={row.label}
                        type="button"
                        onClick={() => navigate(row.to)}
                        className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                      >
                        <span>{row.label}</span>
                        <span className="badge badge-pill badge-info px-3 py-1">
                          {row.count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="row">
              {/* Department Breakdown */}
              <div className="col-lg-4">
                <div className="hr-card">
                  <div className="hr-card-header">
                    <h5 className="hr-card-title">Department Breakdown</h5>
                  </div>
                  {Array.isArray(data?.departmentBreakdown) &&
                  data.departmentBreakdown.length > 0 ? (
                    <ul className="list-group list-group-flush">
                      {data.departmentBreakdown.map((dept, idx) => (
                        <li
                          key={dept.department || idx}
                          className="list-group-item d-flex justify-content-between align-items-center px-0"
                        >
                          <span>{dept.department || "Unassigned"}</span>
                          <strong>{dept.count}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted mb-0">No department data yet.</p>
                  )}
                </div>
              </div>

              {/* Upcoming Holidays */}
              <div className="col-lg-4">
                <div className="hr-card">
                  <div className="hr-card-header">
                    <h5 className="hr-card-title">Upcoming Holidays</h5>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-info"
                      onClick={() => navigate("/holidays")}
                    >
                      All
                    </button>
                  </div>
                  {Array.isArray(data?.upcomingHolidays) &&
                  data.upcomingHolidays.length > 0 ? (
                    <ul className="list-group list-group-flush">
                      {data.upcomingHolidays.map((h) => (
                        <li
                          key={h._id}
                          className="list-group-item d-flex justify-content-between align-items-center px-0"
                        >
                          <div>
                            <div className="fw-semibold">{h.name}</div>
                            <small className="text-muted">
                              {formatDate(h.holidayDate)}
                            </small>
                          </div>
                          <StatusBadge status={h.type} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted mb-0">No upcoming holidays.</p>
                  )}
                </div>
              </div>

              {/* Current Payroll & Latest Payslip */}
              <div className="col-lg-4">
                <div className="hr-card">
                  <div className="hr-card-header">
                    <h5 className="hr-card-title">Payroll & My Payslip</h5>
                  </div>
                  {data?.currentPayroll ? (
                    <div className="mb-3 p-3 rounded bg-light border">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong>
                          Payroll {data.currentPayroll.payrollMonth}/
                          {data.currentPayroll.payrollYear}
                        </strong>
                        <StatusBadge status={data.currentPayroll.status} />
                      </div>
                      <div className="h5 text-primary mb-0">
                        {formatCurrency(data.currentPayroll.totalNetPay)}
                      </div>
                    </div>
                  ) : null}

                  {data?.myLatestPayslip ? (
                    <div className="p-3 rounded border">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong>My Latest Payslip</strong>
                        <small className="text-muted">
                          {data.myLatestPayslip.payrollMonth}/
                          {data.myLatestPayslip.payrollYear}
                        </small>
                      </div>
                      <div className="mb-2">
                        Net Pay:{" "}
                        <strong>
                          {formatCurrency(data.myLatestPayslip.netPay)}
                        </strong>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm hr-btn-primary"
                        onClick={handleDownloadLatestPayslip}
                      >
                        <i className="fa fa-download mr-1" /> Download PDF
                      </button>
                    </div>
                  ) : (
                    !data?.currentPayroll && (
                      <p className="text-muted mb-0">
                        No recent payroll or payslip summary.
                      </p>
                    )
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
