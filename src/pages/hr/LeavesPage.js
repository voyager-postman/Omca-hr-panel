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
import { formatDate, getTodayIso } from "../../utils/formatters";

export default function LeavesPage() {
  const { hasPermission, hasAnyPermission } = useHrAuth();
  const canManage = hasPermission("canManageLeaves");
  const canApprove = hasAnyPermission(["canApproveLeaves", "canManageLeaves"]);

  const [tab, setTab] = useState("requests");
  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [filters, setFilters] = useState({ status: "", page: 1, limit: 20 });
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [year, setYear] = useState(new Date().getFullYear());

  // Apply Leave Modal
  const [applyModal, setApplyModal] = useState(false);
  const [applyForm, setApplyForm] = useState({
    leaveTypeId: "",
    fromDate: getTodayIso(),
    toDate: getTodayIso(),
    isHalfDay: false,
    reason: "",
    files: [],
  });

  // Leave Type Modal
  const [typeModal, setTypeModal] = useState({ open: false, editId: null });
  const [typeForm, setTypeForm] = useState({
    name: "",
    code: "",
    isPaid: true,
    annualQuota: 12,
    carryForwardAllowed: false,
    requiresDocument: false,
    maxConsecutiveDays: 5,
    applicableGender: "All",
  });

  // Allocate Balance Modal
  const [allocModal, setAllocModal] = useState(false);
  const [allocForm, setAllocForm] = useState({
    year: new Date().getFullYear(),
    leaveTypeId: "",
    allocated: 12,
    carriedForward: 0,
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, bRes, tRes] = await Promise.all([
        hrApi.getLeaves(filters),
        hrApi.getLeaveBalances({ year }),
        hrApi.getLeaveTypes({ status: "Active" }),
      ]);
      setLeaves(lRes?.data || []);
      setMeta({ total: lRes?.total || 0, totalPages: lRes?.totalPages || 1 });
      setBalances(bRes?.data || []);
      setLeaveTypes(tRes?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load leave data"));
    } finally {
      setLoading(false);
    }
  }, [filters, year]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (canManage) {
      hrApi
        .getStaffList({ status: 1, all: true })
        .then((res) => setStaffList(res?.data || []))
        .catch(() => {});
    }
  }, [canManage]);

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (applyForm.files.length > 0) {
        const fd = new FormData();
        fd.append("leaveTypeId", applyForm.leaveTypeId);
        fd.append("fromDate", applyForm.fromDate);
        fd.append("toDate", applyForm.toDate);
        fd.append("isHalfDay", String(applyForm.isHalfDay));
        fd.append("reason", applyForm.reason);
        applyForm.files.slice(0, 5).forEach((f) => fd.append("attachments", f));
        await hrApi.applyLeave(fd);
      } else {
        await hrApi.applyLeave({
          leaveTypeId: applyForm.leaveTypeId,
          fromDate: applyForm.fromDate,
          toDate: applyForm.toDate,
          isHalfDay: applyForm.isHalfDay,
          reason: applyForm.reason,
        });
      }
      toast.success("Leave application submitted");
      setApplyModal(false);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to apply leave"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (id, action) => {
    try {
      await hrApi.reviewLeave(id, { action, remarks: `${action}d via HR Panel` });
      toast.success(`Leave ${action.toLowerCase()}d`);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Review failed"));
    }
  };

  const handleCancel = async (id) => {
    try {
      await hrApi.cancelLeave(id, { reason: "Cancelled by user" });
      toast.success("Leave cancelled");
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Cancel failed"));
    }
  };

  const handleSaveLeaveType = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (typeModal.editId) {
        await hrApi.updateLeaveType(typeModal.editId, typeForm);
        toast.success("Leave type updated");
      } else {
        await hrApi.createLeaveType(typeForm);
        toast.success("Leave type created");
      }
      setTypeModal({ open: false, editId: null });
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save leave type"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        year: Number(allocForm.year),
        ...(allocForm.leaveTypeId ? { leaveTypeId: allocForm.leaveTypeId } : {}),
        allocated: Number(allocForm.allocated),
        carriedForward: Number(allocForm.carriedForward),
      };
      await hrApi.allocateLeaveBalances(payload);
      toast.success("Leave balances allocated");
      setAllocModal(false);
      loadAll();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Allocation failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Leave Management</h4>
            <p className="hr-page-subtitle">
              Apply for leave, track balances, configure leave types & approve
              team requests
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="btn hr-btn-primary btn-sm"
              onClick={() => setApplyModal(true)}
            >
              <i className="fa fa-plus mr-1" /> Apply Leave
            </button>
            {canManage && (
              <>
                <button
                  type="button"
                  className="btn btn-outline-info btn-sm"
                  onClick={() => setAllocModal(true)}
                >
                  Allocate Balances
                </button>
                <button
                  type="button"
                  className="btn hr-btn-secondary btn-sm"
                  onClick={() => {
                    setTypeForm({
                      name: "",
                      code: "",
                      isPaid: true,
                      annualQuota: 12,
                      carryForwardAllowed: false,
                      requiresDocument: false,
                      maxConsecutiveDays: 5,
                      applicableGender: "All",
                    });
                    setTypeModal({ open: true, editId: null });
                  }}
                >
                  + Leave Type
                </button>
              </>
            )}
          </div>
        </div>

        <div className="hr-tabs">
          <button
            type="button"
            className={`hr-tab-btn${tab === "requests" ? " active" : ""}`}
            onClick={() => setTab("requests")}
          >
            Leave Requests
          </button>
          <button
            type="button"
            className={`hr-tab-btn${tab === "balances" ? " active" : ""}`}
            onClick={() => setTab("balances")}
          >
            Leave Balances
          </button>
          {canManage && (
            <button
              type="button"
              className={`hr-tab-btn${tab === "types" ? " active" : ""}`}
              onClick={() => setTab("types")}
            >
              Leave Types ({leaveTypes.length})
            </button>
          )}
        </div>

        <div className="hr-card">
          {loading ? (
            <LoadingSpinner />
          ) : tab === "requests" ? (
            <>
              <div className="mb-3 d-flex gap-2">
                <select
                  className="form-control"
                  style={{ maxWidth: 220 }}
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
                  }
                >
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div className="table-responsive">
                <table className="table table-hover hr-table">
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Leave Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-4">
                          No leave requests found.
                        </td>
                      </tr>
                    ) : (
                      leaves.map((lv) => {
                        const statusVal = lv.finalStatus || lv.status;
                        return (
                          <tr key={lv._id}>
                            <td>{lv.userId?.name || "Me"}</td>
                            <td>{lv.leaveTypeId?.name || "-"}</td>
                            <td>
                              {formatDate(lv.fromDate)} - {formatDate(lv.toDate)}
                            </td>
                            <td>{lv.totalDays || (lv.isHalfDay ? 0.5 : 1)}</td>
                            <td>{lv.reason}</td>
                            <td>
                              <StatusBadge status={statusVal} />
                            </td>
                            <td className="text-right text-nowrap">
                              {canApprove && statusVal === "Pending" && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-success mr-1"
                                    onClick={() => handleReview(lv._id, "Approve")}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-danger mr-1"
                                    onClick={() => handleReview(lv._id, "Reject")}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {statusVal === "Pending" && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-secondary"
                                  onClick={() => handleCancel(lv._id)}
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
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
          ) : tab === "balances" ? (
            <>
              <div className="mb-3">
                <input
                  type="number"
                  className="form-control"
                  style={{ maxWidth: 150 }}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                />
              </div>
              <div className="table-responsive">
                <table className="table table-hover hr-table">
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Leave Type</th>
                      <th>Allocated</th>
                      <th>Carried Forward</th>
                      <th>Used</th>
                      <th>Pending</th>
                      <th>Available</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances.map((b) => (
                      <tr key={b._id}>
                        <td>{b.userId?.name || "Me"}</td>
                        <td>{b.leaveTypeId?.name || "-"}</td>
                        <td>{b.allocated}</td>
                        <td>{b.carriedForward || 0}</td>
                        <td>{b.used || 0}</td>
                        <td>{b.pending || 0}</td>
                        <td>
                          <strong>{b.available}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Annual Quota</th>
                    <th>Paid</th>
                    <th>Max Consecutive</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {leaveTypes.map((t) => (
                    <tr key={t._id}>
                      <td>
                        <strong>{t.code}</strong>
                      </td>
                      <td>{t.name}</td>
                      <td>{t.annualQuota}</td>
                      <td>{t.isPaid ? "Yes" : "No"}</td>
                      <td>{t.maxConsecutiveDays}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-info"
                          onClick={() => {
                            setTypeForm(t);
                            setTypeModal({ open: true, editId: t._id });
                          }}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Apply Leave Modal */}
      <Modal
        open={applyModal}
        onClose={() => setApplyModal(false)}
        title="Apply for Leave"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setApplyModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="apply-leave-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Submitting..." : "Submit Leave"}
            </button>
          </>
        }
      >
        <form id="apply-leave-form" onSubmit={handleApplyLeave}>
          <div className="row">
            <div className="col-12 mb-2">
              <label>Leave Type</label>
              <select
                className="form-control"
                required
                value={applyForm.leaveTypeId}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, leaveTypeId: e.target.value })
                }
              >
                <option value="">Select Leave Type</option>
                {leaveTypes.map((lt) => (
                  <option key={lt._id} value={lt._id}>
                    {lt.name} ({lt.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6 mb-2">
              <label>From Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={applyForm.fromDate}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, fromDate: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>To Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={applyForm.toDate}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, toDate: e.target.value })
                }
              />
            </div>
            <div className="col-12 mb-2">
              <label>
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={applyForm.isHalfDay}
                  onChange={(e) =>
                    setApplyForm({ ...applyForm, isHalfDay: e.target.checked })
                  }
                />
                Half Day Leave
              </label>
            </div>
            <div className="col-12 mb-2">
              <label>Reason</label>
              <textarea
                className="form-control"
                rows="3"
                required
                value={applyForm.reason}
                onChange={(e) =>
                  setApplyForm({ ...applyForm, reason: e.target.value })
                }
              />
            </div>
            <div className="col-12 mb-2">
              <label>Attachments (up to 5 files, optional)</label>
              <input
                type="file"
                multiple
                className="form-control"
                onChange={(e) =>
                  setApplyForm({
                    ...applyForm,
                    files: Array.from(e.target.files || []),
                  })
                }
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Leave Type Modal */}
      <Modal
        open={typeModal.open}
        onClose={() => setTypeModal({ open: false, editId: null })}
        title={typeModal.editId ? "Edit Leave Type" : "Create Leave Type"}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setTypeModal({ open: false, editId: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="leave-type-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <form id="leave-type-form" onSubmit={handleSaveLeaveType}>
          <div className="row">
            <div className="col-md-6 mb-2">
              <label>Name</label>
              <input
                type="text"
                className="form-control"
                required
                value={typeForm.name}
                onChange={(e) =>
                  setTypeForm({ ...typeForm, name: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Code</label>
              <input
                type="text"
                className="form-control"
                required
                value={typeForm.code}
                onChange={(e) =>
                  setTypeForm({ ...typeForm, code: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Annual Quota</label>
              <input
                type="number"
                className="form-control"
                value={typeForm.annualQuota}
                onChange={(e) =>
                  setTypeForm({
                    ...typeForm,
                    annualQuota: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Max Consecutive Days</label>
              <input
                type="number"
                className="form-control"
                value={typeForm.maxConsecutiveDays}
                onChange={(e) =>
                  setTypeForm({
                    ...typeForm,
                    maxConsecutiveDays: Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="col-12 mt-2 d-flex gap-3">
              <label>
                <input
                  type="checkbox"
                  className="mr-1"
                  checked={typeForm.isPaid}
                  onChange={(e) =>
                    setTypeForm({ ...typeForm, isPaid: e.target.checked })
                  }
                />
                Paid Leave
              </label>
              <label>
                <input
                  type="checkbox"
                  className="mr-1"
                  checked={typeForm.carryForwardAllowed}
                  onChange={(e) =>
                    setTypeForm({
                      ...typeForm,
                      carryForwardAllowed: e.target.checked,
                    })
                  }
                />
                Carry Forward Allowed
              </label>
            </div>
          </div>
        </form>
      </Modal>

      {/* Allocate Balance Modal */}
      <Modal
        open={allocModal}
        onClose={() => setAllocModal(false)}
        title="Allocate Annual Leave Balances"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setAllocModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="alloc-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Allocating..." : "Allocate"}
            </button>
          </>
        }
      >
        <form id="alloc-form" onSubmit={handleAllocate}>
          <div className="mb-2">
            <label>Year</label>
            <input
              type="number"
              className="form-control"
              required
              value={allocForm.year}
              onChange={(e) =>
                setAllocForm({ ...allocForm, year: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Leave Type (optional — leave blank for all active types)</label>
            <select
              className="form-control"
              value={allocForm.leaveTypeId}
              onChange={(e) =>
                setAllocForm({ ...allocForm, leaveTypeId: e.target.value })
              }
            >
              <option value="">All Active Leave Types (Default Quota)</option>
              {leaveTypes.map((lt) => (
                <option key={lt._id} value={lt._id}>
                  {lt.name}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <div className="col-6 mb-2">
              <label>Allocated Days</label>
              <input
                type="number"
                className="form-control"
                value={allocForm.allocated}
                onChange={(e) =>
                  setAllocForm({ ...allocForm, allocated: e.target.value })
                }
              />
            </div>
            <div className="col-6 mb-2">
              <label>Carried Forward</label>
              <input
                type="number"
                className="form-control"
                value={allocForm.carriedForward}
                onChange={(e) =>
                  setAllocForm({ ...allocForm, carriedForward: e.target.value })
                }
              />
            </div>
          </div>
          <small className="text-muted">
            Allocates to all {staffList.length} active staff members.
          </small>
        </form>
      </Modal>
    </div>
  );
}
