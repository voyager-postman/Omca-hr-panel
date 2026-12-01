import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import {
  LoadingSpinner,
  Modal,
  StatusBadge,
} from "../../components/CommonUI";
import { formatDate, getTodayIso } from "../../utils/formatters";

const DAYS = [
  { val: 0, label: "Sun" },
  { val: 1, label: "Mon" },
  { val: 2, label: "Tue" },
  { val: 3, label: "Wed" },
  { val: 4, label: "Thu" },
  { val: 5, label: "Fri" },
  { val: 6, label: "Sat" },
];

const EMPTY_SHIFT = {
  name: "",
  code: "",
  startTime: "09:30",
  endTime: "18:30",
  isNightShift: false,
  breakDurationMinutes: 60,
  gracePeriodMinutes: 15,
  halfDayMinMinutes: 240,
  fullDayMinMinutes: 480,
  workingDays: [1, 2, 3, 4, 5, 6],
  overtimeRules: {
    enabled: true,
    minOvertimeMinutes: 30,
    maxDailyOvertimeMinutes: 240,
    multiplier: 1.5,
  },
};

export default function ShiftsPage() {
  const [tab, setTab] = useState("shifts");
  const [shifts, setShifts] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [shiftModal, setShiftModal] = useState({ open: false, editId: null });
  const [shiftForm, setShiftForm] = useState(EMPTY_SHIFT);

  const [assignModal, setAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    shiftId: "",
    userIds: [],
    effectiveFrom: getTodayIso(),
    remarks: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, aRes, stRes] = await Promise.all([
        hrApi.getShifts({ status: "Active" }),
        hrApi.getShiftAssignments({ activeOnly: true }),
        hrApi.getStaffList({ status: 1, all: true }),
      ]);
      setShifts(sRes?.data || []);
      setAssignments(aRes?.data || []);
      setStaffList(stRes?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load shifts"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setShiftForm(EMPTY_SHIFT);
    setShiftModal({ open: true, editId: null });
  };

  const openEdit = (s) => {
    setShiftForm({
      ...EMPTY_SHIFT,
      ...s,
      overtimeRules: { ...EMPTY_SHIFT.overtimeRules, ...(s.overtimeRules || {}) },
    });
    setShiftModal({ open: true, editId: s._id });
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (shiftModal.editId) {
        await hrApi.updateShift(shiftModal.editId, shiftForm);
        toast.success("Shift updated");
      } else {
        await hrApi.createShift(shiftForm);
        toast.success("Shift created");
      }
      setShiftModal({ open: false, editId: null });
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save shift"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignShift = async (e) => {
    e.preventDefault();
    if (!assignForm.shiftId || assignForm.userIds.length === 0) {
      toast.warning("Select a shift and at least one staff member");
      return;
    }
    setSubmitting(true);
    try {
      await hrApi.assignShift(assignForm);
      toast.success("Shift assigned to selected staff");
      setAssignModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to assign shift"));
    } finally {
      setSubmitting(false);
    }
  };

  const toggleDay = (dayVal) => {
    setShiftForm((prev) => {
      const exists = prev.workingDays.includes(dayVal);
      return {
        ...prev,
        workingDays: exists
          ? prev.workingDays.filter((d) => d !== dayVal)
          : [...prev.workingDays, dayVal].sort(),
      };
    });
  };

  const toggleStaffSelect = (id) => {
    setAssignForm((prev) => {
      const exists = prev.userIds.includes(id);
      return {
        ...prev,
        userIds: exists
          ? prev.userIds.filter((x) => x !== id)
          : [...prev.userIds, id],
      };
    });
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Shift Management</h4>
            <p className="hr-page-subtitle">
              Configure day/night shifts, grace periods, overtime rules & bulk
              staff assignments
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-info btn-sm"
              onClick={() => setAssignModal(true)}
            >
              <i className="fa fa-user-plus mr-1" /> Assign Shift
            </button>
            <button
              type="button"
              className="btn hr-btn-primary btn-sm"
              onClick={openCreate}
            >
              <i className="fa fa-plus mr-1" /> Create Shift
            </button>
          </div>
        </div>

        <div className="hr-tabs">
          <button
            type="button"
            className={`hr-tab-btn${tab === "shifts" ? " active" : ""}`}
            onClick={() => setTab("shifts")}
          >
            Shifts ({shifts.length})
          </button>
          <button
            type="button"
            className={`hr-tab-btn${tab === "assignments" ? " active" : ""}`}
            onClick={() => setTab("assignments")}
          >
            Active Assignments ({assignments.length})
          </button>
        </div>

        <div className="hr-card">
          {loading ? (
            <LoadingSpinner />
          ) : tab === "shifts" ? (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Shift Name</th>
                    <th>Timing</th>
                    <th>Night Shift</th>
                    <th>Grace / Break</th>
                    <th>OT Multiplier</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shifts.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <strong>{s.code}</strong>
                      </td>
                      <td>{s.name}</td>
                      <td>
                        {s.startTime} - {s.endTime}
                      </td>
                      <td>{s.isNightShift ? "Yes" : "No"}</td>
                      <td>
                        {s.gracePeriodMinutes}m / {s.breakDurationMinutes}m
                      </td>
                      <td>
                        {s.overtimeRules?.enabled
                          ? `${s.overtimeRules.multiplier}x`
                          : "Disabled"}
                      </td>
                      <td>
                        <StatusBadge status={s.status || "Active"} />
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-info"
                          onClick={() => openEdit(s)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Shift</th>
                    <th>Effective From</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a) => (
                    <tr key={a._id}>
                      <td>{a.userId?.name || "-"}</td>
                      <td>
                        {a.shiftId?.name || "-"} ({a.shiftId?.startTime} -{" "}
                        {a.shiftId?.endTime})
                      </td>
                      <td>{formatDate(a.effectiveFrom)}</td>
                      <td>{a.remarks || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Shift Modal */}
      <Modal
        open={shiftModal.open}
        onClose={() => setShiftModal({ open: false, editId: null })}
        title={shiftModal.editId ? "Edit Shift" : "Create Shift"}
        large
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setShiftModal({ open: false, editId: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="shift-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save Shift"}
            </button>
          </>
        }
      >
        <form id="shift-form" onSubmit={handleSaveShift}>
          <div className="row">
            <div className="col-md-6 mb-2">
              <label>Shift Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={shiftForm.name}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, name: e.target.value })
                }
              />
            </div>
            <div className="col-md-3 mb-2">
              <label>Code</label>
              <input
                type="text"
                className="form-control"
                required
                value={shiftForm.code}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, code: e.target.value })
                }
              />
            </div>
            <div className="col-md-3 mb-2 d-flex align-items-end">
              <label className="mb-2">
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={shiftForm.isNightShift}
                  onChange={(e) =>
                    setShiftForm({
                      ...shiftForm,
                      isNightShift: e.target.checked,
                    })
                  }
                />
                Night Shift
              </label>
            </div>
            <div className="col-md-3 mb-2">
              <label>Start Time</label>
              <input
                type="time"
                className="form-control"
                required
                value={shiftForm.startTime}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, startTime: e.target.value })
                }
              />
            </div>
            <div className="col-md-3 mb-2">
              <label>End Time</label>
              <input
                type="time"
                className="form-control"
                required
                value={shiftForm.endTime}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, endTime: e.target.value })
                }
              />
            </div>
            <div className="col-md-3 mb-2">
              <label>Break (mins)</label>
              <input
                type="number"
                className="form-control"
                value={shiftForm.breakDurationMinutes}
                onChange={(e) =>
                  setShiftForm({
                    ...shiftForm,
                    breakDurationMinutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-md-3 mb-2">
              <label>Grace (mins)</label>
              <input
                type="number"
                className="form-control"
                value={shiftForm.gracePeriodMinutes}
                onChange={(e) =>
                  setShiftForm({
                    ...shiftForm,
                    gracePeriodMinutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Half Day Min (mins)</label>
              <input
                type="number"
                className="form-control"
                value={shiftForm.halfDayMinMinutes}
                onChange={(e) =>
                  setShiftForm({
                    ...shiftForm,
                    halfDayMinMinutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Full Day Min (mins)</label>
              <input
                type="number"
                className="form-control"
                value={shiftForm.fullDayMinMinutes}
                onChange={(e) =>
                  setShiftForm({
                    ...shiftForm,
                    fullDayMinMinutes: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>OT Multiplier</label>
              <input
                type="number"
                step="0.1"
                className="form-control"
                value={shiftForm.overtimeRules.multiplier}
                onChange={(e) =>
                  setShiftForm({
                    ...shiftForm,
                    overtimeRules: {
                      ...shiftForm.overtimeRules,
                      multiplier: Number(e.target.value),
                    },
                  })
                }
              />
            </div>
            <div className="col-12 mt-2">
              <label className="d-block">Working Days</label>
              <div className="d-flex flex-wrap gap-3">
                {DAYS.map((d) => (
                  <label key={d.val} className="mr-3">
                    <input
                      type="checkbox"
                      className="mr-1"
                      checked={shiftForm.workingDays.includes(d.val)}
                      onChange={() => toggleDay(d.val)}
                    />
                    {d.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </form>
      </Modal>

      {/* Assign Shift Modal */}
      <Modal
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="Assign Shift to Staff"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setAssignModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="assign-shift-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Assigning..." : "Assign Shift"}
            </button>
          </>
        }
      >
        <form id="assign-shift-form" onSubmit={handleAssignShift}>
          <div className="mb-2">
            <label>Select Shift</label>
            <select
              className="form-control"
              required
              value={assignForm.shiftId}
              onChange={(e) =>
                setAssignForm({ ...assignForm, shiftId: e.target.value })
              }
            >
              <option value="">Choose Shift</option>
              {shifts.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>
          <div className="mb-2">
            <label>Effective From</label>
            <input
              type="date"
              className="form-control"
              required
              value={assignForm.effectiveFrom}
              onChange={(e) =>
                setAssignForm({ ...assignForm, effectiveFrom: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Remarks</label>
            <input
              type="text"
              className="form-control"
              value={assignForm.remarks}
              onChange={(e) =>
                setAssignForm({ ...assignForm, remarks: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Select Staff ({assignForm.userIds.length} selected)</label>
            <div
              className="border rounded p-2"
              style={{ maxHeight: 200, overflowY: "auto" }}
            >
              {staffList.map((st) => (
                <label key={st._id} className="d-block mb-1">
                  <input
                    type="checkbox"
                    className="mr-2"
                    checked={assignForm.userIds.includes(st._id)}
                    onChange={() => toggleStaffSelect(st._id)}
                  />
                  {st.name} ({st.hrDetails?.department || "General"})
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
