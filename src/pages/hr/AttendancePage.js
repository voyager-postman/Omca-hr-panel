import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import {
  LoadingSpinner,
  Modal,
  Pagination,
  StatusBadge,
} from "../../components/CommonUI";
import {
  formatDate,
  formatMinutes,
  formatTime,
  getTodayIso,
} from "../../utils/formatters";

export default function AttendancePage() {
  const { userId: myUserId, hasPermission, hasAnyPermission } = useHrAuth();
  const canManage = hasPermission("canManageAttendance");
  const canApprove = hasAnyPermission([
    "canApproveAttendance",
    "canManageAttendance",
  ]);

  const [records, setRecords] = useState([]);
  const [todayRecord, setTodayRecord] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [punchLoading, setPunchLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [isWfh, setIsWfh] = useState(false);
  const [breakMins, setBreakMins] = useState(60);
  const [punchRemarks, setPunchRemarks] = useState("");

  const [filters, setFilters] = useState({
    userId: "",
    fromDate: "",
    toDate: "",
    status: "All",
    geoFenceStatus: "All",
    regularizationStatus: "",
    page: 1,
    limit: 20,
  });
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [regModal, setRegModal] = useState(false);
  const [regForm, setRegForm] = useState({
    attendanceDate: getTodayIso(),
    requestedCheckIn: "",
    requestedCheckOut: "",
    requestedStatus: "Present",
    reason: "",
  });

  const [manualModal, setManualModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    userId: "",
    attendanceDate: getTodayIso(),
    checkIn: "",
    checkOut: "",
    status: "Present",
    remarks: "",
  });

  const [bioModal, setBioModal] = useState(false);
  const [bioJson, setBioJson] = useState(
    JSON.stringify(
      [
        {
          biometricDeviceId: "BIO-1001",
          timestamp: new Date().toISOString(),
          type: "in",
          deviceId: "GATE-01",
          biometricLogId: `ZK-${Date.now()}`,
        },
      ],
      null,
      2
    )
  );

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const todayIso = getTodayIso();
      const [res, todayRes] = await Promise.all([
        hrApi.getAttendance(filters),
        hrApi
          .getAttendance({
            ...(myUserId ? { userId: myUserId } : {}),
            fromDate: todayIso,
            toDate: todayIso,
            limit: 1,
          })
          .catch(() => null),
      ]);
      setRecords(res?.data || []);
      setMeta({ total: res?.total || 0, totalPages: res?.totalPages || 1 });
      setTodayRecord(todayRes?.data?.[0] || null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load attendance records"));
    } finally {
      setLoading(false);
    }
  }, [filters, myUserId]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    if (canManage || canApprove) {
      hrApi
        .getStaffList({ status: 1, all: true })
        .then((res) => setStaffList(res?.data || []))
        .catch(() => {});
    }
  }, [canManage, canApprove]);

  const getGeo = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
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

  const handlePunch = async (type) => {
    setPunchLoading(true);
    try {
      const location = await getGeo();
      if (type === "in") {
        const res = await hrApi.checkIn({
          source: "Web",
          isWorkFromHome: isWfh,
          remarks: punchRemarks,
          ...(location ? { location } : {}),
        });
        toast.success(res?.message || "Checked in successfully");
      } else {
        const res = await hrApi.checkOut({
          attendanceDate: getTodayIso(),
          source: "Web",
          breakDurationMinutes: Number(breakMins || 0),
          remarks: punchRemarks,
          ...(location ? { location } : {}),
        });
        toast.success(res?.message || "Checked out successfully");
      }
      setPunchRemarks("");
      loadAttendance();
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Check-${type} failed`));
    } finally {
      setPunchLoading(false);
    }
  };

  const handleRegularize = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...regForm,
        requestedCheckIn: regForm.requestedCheckIn
          ? new Date(regForm.requestedCheckIn).toISOString()
          : undefined,
        requestedCheckOut: regForm.requestedCheckOut
          ? new Date(regForm.requestedCheckOut).toISOString()
          : undefined,
      };
      await hrApi.regularizeAttendance(payload);
      toast.success("Regularization request submitted");
      setRegModal(false);
      loadAttendance();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Regularization failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.manualAttendance({
        ...manualForm,
        checkIn: manualForm.checkIn
          ? new Date(manualForm.checkIn).toISOString()
          : undefined,
        checkOut: manualForm.checkOut
          ? new Date(manualForm.checkOut).toISOString()
          : undefined,
      });
      toast.success("Manual attendance saved");
      setManualModal(false);
      loadAttendance();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save manual attendance"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBiometricSync = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const punches = JSON.parse(bioJson);
      const res = await hrApi.biometricSync({ punches });
      toast.success(res?.message || "Biometric punches synced");
      setBioModal(false);
      loadAttendance();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Biometric sync failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveReg = async (id, action) => {
    try {
      await hrApi.approveAttendance(id, {
        action,
        reviewRemarks: `${action}d via HR Panel`,
      });
      toast.success(`Regularization ${action.toLowerCase()}d`);
      loadAttendance();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Action failed"));
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Attendance Management</h4>
            <p className="hr-page-subtitle">
              Web/Geo-Fence check-in & out, regularizations, manual marking &
              biometric sync
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              onClick={() => setRegModal(true)}
            >
              <i className="fa fa-edit mr-1" /> Request Regularization
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn hr-btn-primary btn-sm"
                  onClick={() => setManualModal(true)}
                >
                  <i className="fa fa-plus mr-1" /> Manual Mark
                </button>
                <button
                  type="button"
                  className="btn hr-btn-secondary btn-sm"
                  onClick={() => setBioModal(true)}
                >
                  <i className="fa fa-fingerprint mr-1" /> Biometric Sync
                </button>
              </>
            )}
          </div>
        </div>

        {/* Punch Card */}
        <div className="hr-punch-card">
          <div className="row align-items-center">
            <div className="col-md-5 mb-2 mb-md-0">
              <h4 className="mb-1">Daily Punch</h4>
              <p className="mb-0 small">
                Today: {getTodayIso()} • Location is automatically captured if
                permitted.
              </p>
            </div>
            <div className="col-md-7">
              <div className="row g-2 align-items-center">
                <div className="col-sm-4 mb-2 mb-sm-0">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Remarks (optional)"
                    value={punchRemarks}
                    onChange={(e) => setPunchRemarks(e.target.value)}
                  />
                </div>
                <div className="col-sm-3 mb-2 mb-sm-0">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="Break mins"
                    value={breakMins}
                    onChange={(e) => setBreakMins(e.target.value)}
                    title="Break duration (minutes) for check-out"
                  />
                </div>
                <div className="col-sm-5 d-flex flex-wrap align-items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-light btn-sm fw-bold"
                    disabled={punchLoading || Boolean(todayRecord?.checkIn)}
                    onClick={() => handlePunch("in")}
                  >
                    <i className="fa fa-sign-in text-success mr-1" />{" "}
                    {todayRecord?.checkIn
                      ? `In (${formatTime(todayRecord.checkIn)})`
                      : "Check In"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark btn-sm fw-bold"
                    disabled={
                      punchLoading ||
                      !todayRecord?.checkIn ||
                      Boolean(todayRecord?.checkOut)
                    }
                    onClick={() => handlePunch("out")}
                  >
                    <i className="fa fa-sign-out text-warning mr-1" />{" "}
                    {todayRecord?.checkOut
                      ? `Out (${formatTime(todayRecord.checkOut)})`
                      : "Check Out"}
                  </button>
                  <label className="mb-0 small text-white d-inline-flex align-items-center">
                    <input
                      type="checkbox"
                      className="mr-1"
                      checked={isWfh}
                      disabled={Boolean(todayRecord?.checkIn)}
                      onChange={(e) => setIsWfh(e.target.checked)}
                    />
                    WFH
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="hr-card">
          <div className="row g-2">
            {(canManage || canApprove) && (
              <div className="col-md-3 mb-2">
                <select
                  className="form-control"
                  value={filters.userId}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, userId: e.target.value, page: 1 }))
                  }
                >
                  <option value="">All Staff</option>
                  {staffList.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-md-2 mb-2">
              <input
                type="date"
                className="form-control"
                value={filters.fromDate}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    fromDate: e.target.value,
                    page: 1,
                  }))
                }
              />
            </div>
            <div className="col-md-2 mb-2">
              <input
                type="date"
                className="form-control"
                value={filters.toDate}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, toDate: e.target.value, page: 1 }))
                }
              />
            </div>
            <div className="col-md-2 mb-2">
              <select
                className="form-control"
                value={filters.status}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
                }
              >
                <option value="All">All Status</option>
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="WFH">WFH</option>
                <option value="Half Day">Half Day</option>
                <option value="OnLeave">On Leave</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
            <div className="col-md-3 mb-2">
              <select
                className="form-control"
                value={filters.regularizationStatus}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    regularizationStatus: e.target.value,
                    page: 1,
                  }))
                }
              >
                <option value="">All Regularizations</option>
                <option value="Pending">Pending Regularization</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="hr-card">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover hr-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Staff</th>
                      <th>Check In</th>
                      <th>Check Out</th>
                      <th>Working / OT</th>
                      <th>Geo-Fence</th>
                      <th>Status</th>
                      <th>Regularization</th>
                      {canApprove && <th className="text-right">Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {records.length === 0 ? (
                      <tr>
                        <td
                          colSpan={canApprove ? 9 : 8}
                          className="text-center text-muted py-4"
                        >
                          No attendance records found.
                        </td>
                      </tr>
                    ) : (
                      records.map((r) => {
                        const regStatus =
                          r.regularization?.status || r.regularizationStatus;
                        return (
                          <tr key={r._id}>
                            <td>{formatDate(r.attendanceDate)}</td>
                            <td>
                              <div className="fw-semibold">
                                {r.userId?.name || "Me"}
                              </div>
                              <small className="text-muted">
                                {r.checkInMeta?.source || "-"}
                              </small>
                            </td>
                            <td>
                              {formatTime(r.checkIn)}
                              {r.lateMinutes > 0 && (
                                <small className="d-block text-danger">
                                  Late: {r.lateMinutes}m
                                </small>
                              )}
                            </td>
                            <td>{formatTime(r.checkOut)}</td>
                            <td>
                              <div>{formatMinutes(r.workingMinutes)}</div>
                              {r.overtimeMinutes > 0 && (
                                <small className="text-info">
                                  OT: {formatMinutes(r.overtimeMinutes)}
                                </small>
                              )}
                            </td>
                            <td>
                              <StatusBadge
                                status={r.checkInMeta?.geoFenceStatus || "N/A"}
                              />
                            </td>
                            <td>
                              <StatusBadge status={r.status} />
                            </td>
                            <td>
                              {regStatus && regStatus !== "None" ? (
                                <StatusBadge status={regStatus} />
                              ) : (
                                "-"
                              )}
                            </td>
                            {canApprove && (
                              <td className="text-right text-nowrap">
                                {regStatus === "Pending" && (
                                  <>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-success mr-1"
                                      onClick={() =>
                                        handleApproveReg(r._id, "Approve")
                                      }
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-sm btn-danger"
                                      onClick={() =>
                                        handleApproveReg(r._id, "Reject")
                                      }
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={filters.page}
                totalPages={meta.totalPages}
                total={meta.total}
                onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
              />
            </>
          )}
        </div>
      </div>

      {/* Regularize Modal */}
      <Modal
        open={regModal}
        onClose={() => setRegModal(false)}
        title="Submit Attendance Regularization"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setRegModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="reg-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </>
        }
      >
        <form id="reg-form" onSubmit={handleRegularize}>
          <div className="row">
            <div className="col-md-6 mb-2">
              <label>Attendance Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={regForm.attendanceDate}
                onChange={(e) =>
                  setRegForm({ ...regForm, attendanceDate: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Requested Status</label>
              <select
                className="form-control"
                value={regForm.requestedStatus}
                onChange={(e) =>
                  setRegForm({ ...regForm, requestedStatus: e.target.value })
                }
              >
                <option value="Present">Present</option>
                <option value="WFH">WFH</option>
                <option value="HalfDay">HalfDay</option>
              </select>
            </div>
            <div className="col-md-6 mb-2">
              <label>Requested Check In</label>
              <input
                type="datetime-local"
                className="form-control"
                value={regForm.requestedCheckIn}
                onChange={(e) =>
                  setRegForm({ ...regForm, requestedCheckIn: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Requested Check Out</label>
              <input
                type="datetime-local"
                className="form-control"
                value={regForm.requestedCheckOut}
                onChange={(e) =>
                  setRegForm({ ...regForm, requestedCheckOut: e.target.value })
                }
              />
            </div>
            <div className="col-12 mb-2">
              <label>Reason</label>
              <textarea
                className="form-control"
                rows="3"
                required
                value={regForm.reason}
                onChange={(e) =>
                  setRegForm({ ...regForm, reason: e.target.value })
                }
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Manual Mark Modal */}
      <Modal
        open={manualModal}
        onClose={() => setManualModal(false)}
        title="Manual Attendance Mark"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setManualModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="manual-att-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save Attendance"}
            </button>
          </>
        }
      >
        <form id="manual-att-form" onSubmit={handleManualSubmit}>
          <div className="row">
            <div className="col-md-6 mb-2">
              <label>Staff Member</label>
              <select
                className="form-control"
                required
                value={manualForm.userId}
                onChange={(e) =>
                  setManualForm({ ...manualForm, userId: e.target.value })
                }
              >
                <option value="">Select Staff</option>
                {staffList.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6 mb-2">
              <label>Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={manualForm.attendanceDate}
                onChange={(e) =>
                  setManualForm({
                    ...manualForm,
                    attendanceDate: e.target.value,
                  })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Check In</label>
              <input
                type="datetime-local"
                className="form-control"
                value={manualForm.checkIn}
                onChange={(e) =>
                  setManualForm({ ...manualForm, checkIn: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Check Out</label>
              <input
                type="datetime-local"
                className="form-control"
                value={manualForm.checkOut}
                onChange={(e) =>
                  setManualForm({ ...manualForm, checkOut: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Status</label>
              <select
                className="form-control"
                value={manualForm.status}
                onChange={(e) =>
                  setManualForm({ ...manualForm, status: e.target.value })
                }
              >
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="WFH">WFH</option>
                <option value="HalfDay">HalfDay</option>
                <option value="Absent">Absent</option>
              </select>
            </div>
            <div className="col-md-6 mb-2">
              <label>Remarks</label>
              <input
                type="text"
                className="form-control"
                value={manualForm.remarks}
                onChange={(e) =>
                  setManualForm({ ...manualForm, remarks: e.target.value })
                }
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Biometric Sync Modal */}
      <Modal
        open={bioModal}
        onClose={() => setBioModal(false)}
        title="Biometric Device Punch Sync"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setBioModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="bio-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Syncing..." : "Sync Punches"}
            </button>
          </>
        }
      >
        <form id="bio-form" onSubmit={handleBiometricSync}>
          <label>Punches JSON Array</label>
          <textarea
            className="form-control font-monospace"
            rows="10"
            value={bioJson}
            onChange={(e) => setBioJson(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
