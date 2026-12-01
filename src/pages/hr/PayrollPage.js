import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner, Modal, StatusBadge } from "../../components/CommonUI";
import { formatCurrency } from "../../utils/formatters";

export default function PayrollPage() {
  const { hasPermission } = useHrAuth();
  const canProcess = hasPermission("canProcessPayroll");
  const canApprove = hasPermission("canApprovePayroll");

  const now = new Date();
  const [runs, setRuns] = useState([]);
  const [selectedRun, setSelectedRun] = useState(null);
  const [details, setDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [genForm, setGenForm] = useState({
    payrollMonth: now.getMonth() + 1,
    payrollYear: now.getFullYear(),
  });

  const [editModal, setEditModal] = useState({ open: false, detail: null });
  const [editForm, setEditForm] = useState({
    bonus: 0,
    reimbursements: 0,
    otherDeductions: 0,
    remarks: "",
  });

  const [adjModal, setAdjModal] = useState({ open: false, detail: null });
  const [adjForm, setAdjForm] = useState({
    type: "Addition",
    amount: 0,
    reason: "",
  });

  const loadRuns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getPayrollRuns({
        payrollYear: genForm.payrollYear,
        status: "All",
      });
      setRuns(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load payroll runs"));
    } finally {
      setLoading(false);
    }
  }, [genForm.payrollYear]);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const inspectRun = async (payrollId) => {
    try {
      const res = await hrApi.getPayrollById(payrollId);
      const data = res?.data || res;
      setSelectedRun(data.payroll || data);
      setDetails(data.details || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load payroll details"));
    }
  };

  const handleGenerate = async () => {
    setSubmitting(true);
    try {
      const res = await hrApi.generatePayroll({
        payrollMonth: Number(genForm.payrollMonth),
        payrollYear: Number(genForm.payrollYear),
      });
      toast.success(res?.message || "Payroll preview generated");
      loadRuns();
      const createdId = res?.data?.payroll?._id || res?.data?._id;
      if (createdId) inspectRun(createdId);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Payroll generation failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (payrollId) => {
    const confirm = await Swal.fire({
      title: "Approve & Lock Payroll?",
      text: "This will lock attendance for the month, settle overtime, and apply advance EMI recoveries.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Approve & Lock",
    });
    if (!confirm.isConfirmed) return;
    try {
      await hrApi.approvePayroll(payrollId);
      toast.success("Payroll approved and locked");
      loadRuns();
      inspectRun(payrollId);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Approval failed"));
    }
  };

  const handleGeneratePayslips = async (payrollId) => {
    try {
      const res = await hrApi.generatePayslips(payrollId);
      toast.success(res?.message || "Payslips generated");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to generate payslips"));
    }
  };

  const handleSaveDetailEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.updatePayrollDetail(editModal.detail._id, {
        bonus: Number(editForm.bonus),
        reimbursements: Number(editForm.reimbursements),
        otherDeductions: Number(editForm.otherDeductions),
        remarks: editForm.remarks,
      });
      toast.success("Payroll detail updated");
      setEditModal({ open: false, detail: null });
      if (selectedRun?._id) inspectRun(selectedRun._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update detail"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdjustment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.adjustPayrollDetail(adjModal.detail._id, {
        ...adjForm,
        amount: Number(adjForm.amount),
      });
      toast.success("Post-approval adjustment recorded");
      setAdjModal({ open: false, detail: null });
      if (selectedRun?._id) inspectRun(selectedRun._id);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Adjustment failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Monthly Payroll</h4>
            <p className="hr-page-subtitle">
              Generate monthly payroll preview, edit bonuses/deductions, approve
              & lock, and generate payslips
            </p>
          </div>
          {canProcess && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              <select
                className="form-control form-control-sm"
                style={{ width: 100 }}
                value={genForm.payrollMonth}
                onChange={(e) =>
                  setGenForm({ ...genForm, payrollMonth: e.target.value })
                }
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Month {m}
                  </option>
                ))}
              </select>
              <input
                type="number"
                className="form-control form-control-sm"
                style={{ width: 90 }}
                value={genForm.payrollYear}
                onChange={(e) =>
                  setGenForm({ ...genForm, payrollYear: e.target.value })
                }
              />
              <button
                type="button"
                className="btn hr-btn-primary btn-sm"
                disabled={submitting}
                onClick={handleGenerate}
              >
                {submitting ? (
                  <span className="spinner-border spinner-border-sm mr-1" />
                ) : (
                  <i className="fa fa-calculator mr-1" />
                )}
                {submitting ? "Generating..." : "Generate Preview"}
              </button>
            </div>
          )}
        </div>

        {/* Payroll Runs */}
        <div className="hr-card">
          <div className="hr-card-header">
            <h5 className="hr-card-title">Payroll Runs ({genForm.payrollYear})</h5>
          </div>
          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Employees</th>
                    <th>Total Net Pay</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center text-muted py-4">
                        No payroll runs found.
                      </td>
                    </tr>
                  ) : (
                    runs.map((r) => (
                      <tr key={r._id}>
                        <td>
                          <strong>
                            {r.payrollMonth}/{r.payrollYear}
                          </strong>
                        </td>
                        <td>{r.totalEmployees || "-"}</td>
                        <td>{formatCurrency(r.totalNetPay)}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td className="text-right text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-info mr-1"
                            onClick={() => inspectRun(r._id)}
                          >
                            Inspect
                          </button>
                          {canApprove &&
                            (r.status === "Draft" || r.status === "Preview") && (
                              <button
                                type="button"
                                className="btn btn-sm btn-success mr-1"
                                onClick={() => handleApprove(r._id)}
                              >
                                Approve & Lock
                              </button>
                            )}
                          {canProcess && r.status === "Approved" && (
                            <button
                              type="button"
                              className="btn btn-sm hr-btn-primary"
                              onClick={() => handleGeneratePayslips(r._id)}
                            >
                              Generate Payslips
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Run Breakdown */}
        {selectedRun && (
          <div className="hr-card">
            <div className="hr-card-header">
              <h5 className="hr-card-title">
                Breakdown: {selectedRun.payrollMonth}/{selectedRun.payrollYear}{" "}
                <StatusBadge status={selectedRun.status} />
              </h5>
            </div>
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Gross</th>
                    <th>Bonus / Reimb.</th>
                    <th>Deductions</th>
                    <th>Net Pay</th>
                    <th>Payment</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {details.map((d) => (
                    <tr key={d._id}>
                      <td>{d.userId?.name || "-"}</td>
                      <td>{formatCurrency(d.grossEarnings)}</td>
                      <td>
                        +{formatCurrency((d.bonus || 0) + (d.reimbursements || 0))}
                      </td>
                      <td>-{formatCurrency(d.totalDeductions)}</td>
                      <td>
                        <strong>{formatCurrency(d.netPay)}</strong>
                      </td>
                      <td>
                        <StatusBadge status={d.paymentStatus || "Pending"} />
                      </td>
                      <td className="text-right text-nowrap">
                        {canProcess &&
                          (selectedRun.status === "Draft" ||
                            selectedRun.status === "Preview") && (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-info mr-1"
                              onClick={() => {
                                setEditForm({
                                  bonus: d.bonus || 0,
                                  reimbursements: d.reimbursements || 0,
                                  otherDeductions: d.otherDeductions || 0,
                                  remarks: d.remarks || "",
                                });
                                setEditModal({ open: true, detail: d });
                              }}
                            >
                              Edit
                            </button>
                          )}
                        {canApprove && selectedRun.status === "Approved" && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-warning"
                            onClick={() => {
                              setAdjForm({
                                type: "Addition",
                                amount: 0,
                                reason: "",
                              });
                              setAdjModal({ open: true, detail: d });
                            }}
                          >
                            Adjust
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Edit Preview Detail Modal */}
      <Modal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, detail: null })}
        title={`Edit Payroll Detail — ${editModal.detail?.userId?.name || ""}`}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setEditModal({ open: false, detail: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="edit-detail-form"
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
        <form id="edit-detail-form" onSubmit={handleSaveDetailEdit}>
          <div className="mb-2">
            <label>Bonus</label>
            <input
              type="number"
              className="form-control"
              value={editForm.bonus}
              onChange={(e) =>
                setEditForm({ ...editForm, bonus: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Reimbursements</label>
            <input
              type="number"
              className="form-control"
              value={editForm.reimbursements}
              onChange={(e) =>
                setEditForm({ ...editForm, reimbursements: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Other Deductions</label>
            <input
              type="number"
              className="form-control"
              value={editForm.otherDeductions}
              onChange={(e) =>
                setEditForm({ ...editForm, otherDeductions: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Remarks</label>
            <input
              type="text"
              className="form-control"
              value={editForm.remarks}
              onChange={(e) =>
                setEditForm({ ...editForm, remarks: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>

      {/* Post-Approval Adjustment Modal */}
      <Modal
        open={adjModal.open}
        onClose={() => setAdjModal({ open: false, detail: null })}
        title="Post-Approval Adjustment"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setAdjModal({ open: false, detail: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adj-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Applying..." : "Apply Adjustment"}
            </button>
          </>
        }
      >
        <form id="adj-form" onSubmit={handleSaveAdjustment}>
          <div className="mb-2">
            <label>Type</label>
            <select
              className="form-control"
              value={adjForm.type}
              onChange={(e) => setAdjForm({ ...adjForm, type: e.target.value })}
            >
              <option value="Addition">Addition</option>
              <option value="Deduction">Deduction</option>
            </select>
          </div>
          <div className="mb-2">
            <label>Amount</label>
            <input
              type="number"
              className="form-control"
              required
              value={adjForm.amount}
              onChange={(e) =>
                setAdjForm({ ...adjForm, amount: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Reason (Audit Trail)</label>
            <input
              type="text"
              className="form-control"
              required
              value={adjForm.reason}
              onChange={(e) =>
                setAdjForm({ ...adjForm, reason: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
