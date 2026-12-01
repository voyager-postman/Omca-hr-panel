import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner, Modal, StatusBadge } from "../../components/CommonUI";
import { formatCurrency } from "../../utils/formatters";

export default function AdvancesPage() {
  const { hasPermission } = useHrAuth();
  const canManage = hasPermission("canManageAdvances");

  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");

  const [reqModal, setReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({
    amount: 10000,
    currency: "INR",
    reason: "",
    repaymentMode: "EMI",
    installmentCount: 3,
    recoveryStartMonth: new Date().getMonth() + 1,
    recoveryStartYear: new Date().getFullYear(),
  });

  const [revModal, setRevModal] = useState({ open: false, item: null });
  const [revForm, setRevForm] = useState({
    action: "Approve",
    disburseNow: true,
    reviewRemarks: "",
  });

  const loadAdvances = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getAdvances({ status: statusFilter });
      setAdvances(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load advances"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAdvances();
  }, [loadAdvances]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.requestAdvance({
        ...reqForm,
        amount: Number(reqForm.amount),
        installmentCount: Number(reqForm.installmentCount),
        recoveryStartMonth: Number(reqForm.recoveryStartMonth),
        recoveryStartYear: Number(reqForm.recoveryStartYear),
      });
      toast.success("Advance salary request submitted");
      setReqModal(false);
      loadAdvances();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to request advance"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!revModal.item?._id) return;
    setSubmitting(true);
    try {
      await hrApi.reviewAdvance(revModal.item._id, revForm);
      toast.success(`Advance ${revForm.action.toLowerCase()}d`);
      setRevModal({ open: false, item: null });
      loadAdvances();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Review failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Advance Salary Management</h4>
            <p className="hr-page-subtitle">
              Request salary advances, configure EMI recovery & approve
              disbursements
            </p>
          </div>
          <button
            type="button"
            className="btn hr-btn-primary btn-sm"
            onClick={() => setReqModal(true)}
          >
            <i className="fa fa-plus mr-1" /> Request Advance
          </button>
        </div>

        <div className="hr-card">
          <div className="mb-3">
            <select
              className="form-control"
              style={{ maxWidth: 220 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Disbursed">Disbursed</option>
              <option value="Recovering">Recovering</option>
              <option value="Settled">Settled</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Staff</th>
                    <th>Amount</th>
                    <th>Mode / EMIs</th>
                    <th>Recovery Start</th>
                    <th>Reason</th>
                    <th>Status</th>
                    {canManage && <th className="text-right">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {advances.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 7 : 6}
                        className="text-center text-muted py-4"
                      >
                        No advance salary records found.
                      </td>
                    </tr>
                  ) : (
                    advances.map((a) => (
                      <tr key={a._id}>
                        <td>{a.userId?.name || "Me"}</td>
                        <td>
                          <strong>{formatCurrency(a.amount, a.currency)}</strong>
                        </td>
                        <td>
                          {a.repaymentMode} ({a.installmentCount || 1}x)
                        </td>
                        <td>
                          {a.recoveryStartMonth}/{a.recoveryStartYear}
                        </td>
                        <td>{a.reason || "-"}</td>
                        <td>
                          <StatusBadge status={a.status} />
                        </td>
                        {canManage && (
                          <td className="text-right">
                            {a.status === "Pending" && (
                              <button
                                type="button"
                                className="btn btn-sm hr-btn-primary"
                                onClick={() => {
                                  setRevForm({
                                    action: "Approve",
                                    disburseNow: true,
                                    reviewRemarks: "",
                                  });
                                  setRevModal({ open: true, item: a });
                                }}
                              >
                                Review
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Request Advance Modal */}
      <Modal
        open={reqModal}
        onClose={() => setReqModal(false)}
        title="Request Advance Salary"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setReqModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adv-req-form"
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
        <form id="adv-req-form" onSubmit={handleRequest}>
          <div className="row">
            <div className="col-6 mb-2">
              <label>Amount</label>
              <input
                type="number"
                className="form-control"
                required
                value={reqForm.amount}
                onChange={(e) =>
                  setReqForm({ ...reqForm, amount: e.target.value })
                }
              />
            </div>
            <div className="col-6 mb-2">
              <label>Repayment Mode</label>
              <select
                className="form-control"
                value={reqForm.repaymentMode}
                onChange={(e) =>
                  setReqForm({ ...reqForm, repaymentMode: e.target.value })
                }
              >
                <option value="EMI">EMI</option>
                <option value="OneTime">OneTime</option>
              </select>
            </div>
            <div className="col-4 mb-2">
              <label>Installments</label>
              <input
                type="number"
                className="form-control"
                min="1"
                value={reqForm.installmentCount}
                onChange={(e) =>
                  setReqForm({ ...reqForm, installmentCount: e.target.value })
                }
              />
            </div>
            <div className="col-4 mb-2">
              <label>Start Month</label>
              <input
                type="number"
                className="form-control"
                min="1"
                max="12"
                value={reqForm.recoveryStartMonth}
                onChange={(e) =>
                  setReqForm({ ...reqForm, recoveryStartMonth: e.target.value })
                }
              />
            </div>
            <div className="col-4 mb-2">
              <label>Start Year</label>
              <input
                type="number"
                className="form-control"
                value={reqForm.recoveryStartYear}
                onChange={(e) =>
                  setReqForm({ ...reqForm, recoveryStartYear: e.target.value })
                }
              />
            </div>
            <div className="col-12 mb-2">
              <label>Reason</label>
              <textarea
                className="form-control"
                rows="3"
                required
                value={reqForm.reason}
                onChange={(e) =>
                  setReqForm({ ...reqForm, reason: e.target.value })
                }
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Review Advance Modal */}
      <Modal
        open={revModal.open}
        onClose={() => setRevModal({ open: false, item: null })}
        title="Review Advance Salary"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setRevModal({ open: false, item: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="adv-rev-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Submitting..." : "Submit"}
            </button>
          </>
        }
      >
        <form id="adv-rev-form" onSubmit={handleReview}>
          <div className="mb-2">
            <label>Action</label>
            <select
              className="form-control"
              value={revForm.action}
              onChange={(e) =>
                setRevForm({ ...revForm, action: e.target.value })
              }
            >
              <option value="Approve">Approve</option>
              <option value="Reject">Reject</option>
            </select>
          </div>
          {revForm.action === "Approve" && (
            <label className="d-block mb-2">
              <input
                type="checkbox"
                className="mr-2"
                checked={revForm.disburseNow}
                onChange={(e) =>
                  setRevForm({ ...revForm, disburseNow: e.target.checked })
                }
              />
              Disburse Now
            </label>
          )}
          <div className="mb-2">
            <label>Remarks</label>
            <input
              type="text"
              className="form-control"
              value={revForm.reviewRemarks}
              onChange={(e) =>
                setRevForm({ ...revForm, reviewRemarks: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
