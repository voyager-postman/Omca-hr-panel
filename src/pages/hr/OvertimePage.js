import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import {
  LoadingSpinner,
  Modal,
  StatusBadge,
} from "../../components/CommonUI";
import {
  formatCurrency,
  formatDate,
  formatMinutes,
  getTodayIso,
} from "../../utils/formatters";

export default function OvertimePage() {
  const { hasPermission } = useHrAuth();
  const canManage = hasPermission("canManageOvertime");

  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [filters, setFilters] = useState({
    status: "",
    fromDate: "",
    toDate: "",
  });

  const [reqModal, setReqModal] = useState(false);
  const [reqForm, setReqForm] = useState({
    overtimeDate: getTodayIso(),
    requestedMinutes: 60,
    reason: "",
  });

  const [reviewModal, setReviewModal] = useState({ open: false, item: null });
  const [reviewForm, setReviewForm] = useState({
    action: "Approve",
    approvedMinutes: 60,
    rateMultiplier: 1.5,
    reviewRemarks: "",
  });

  const loadOvertime = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getOvertime(filters);
      setList(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load overtime"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadOvertime();
  }, [loadOvertime]);

  const handleRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.requestOvertime({
        ...reqForm,
        requestedMinutes: Number(reqForm.requestedMinutes),
      });
      toast.success("Overtime request submitted");
      setReqModal(false);
      loadOvertime();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to request overtime"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!reviewModal.item?._id) return;
    setSubmitting(true);
    try {
      await hrApi.reviewOvertime(reviewModal.item._id, {
        ...reviewForm,
        approvedMinutes: Number(reviewForm.approvedMinutes),
        rateMultiplier: Number(reviewForm.rateMultiplier),
      });
      toast.success(`Overtime ${reviewForm.action.toLowerCase()}d`);
      setReviewModal({ open: false, item: null });
      loadOvertime();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to review overtime"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Overtime Management</h4>
            <p className="hr-page-subtitle">
              Request extra hours, review auto-detected check-out overtime &
              calculate pay
            </p>
          </div>
          <button
            type="button"
            className="btn hr-btn-primary btn-sm"
            onClick={() => setReqModal(true)}
          >
            <i className="fa fa-plus mr-1" /> Request Overtime
          </button>
        </div>

        <div className="hr-card">
          <div className="row g-2 mb-3">
            <div className="col-md-3">
              <select
                className="form-control"
                value={filters.status}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, status: e.target.value }))
                }
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Settled">Settled</option>
              </select>
            </div>
            <div className="col-md-3">
              <input
                type="date"
                className="form-control"
                value={filters.fromDate}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, fromDate: e.target.value }))
                }
              />
            </div>
            <div className="col-md-3">
              <input
                type="date"
                className="form-control"
                value={filters.toDate}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, toDate: e.target.value }))
                }
              />
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Staff</th>
                    <th>Requested</th>
                    <th>Approved</th>
                    <th>Amount</th>
                    <th>Reason</th>
                    <th>Status</th>
                    {canManage && <th className="text-right">Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {list.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 8 : 7}
                        className="text-center text-muted py-4"
                      >
                        No overtime records found.
                      </td>
                    </tr>
                  ) : (
                    list.map((ot) => (
                      <tr key={ot._id}>
                        <td>{formatDate(ot.overtimeDate)}</td>
                        <td>{ot.userId?.name || "Me"}</td>
                        <td>{formatMinutes(ot.requestedMinutes)}</td>
                        <td>
                          {ot.approvedMinutes
                            ? formatMinutes(ot.approvedMinutes)
                            : "-"}
                        </td>
                        <td>
                          {ot.calculatedAmount
                            ? formatCurrency(ot.calculatedAmount)
                            : "-"}
                        </td>
                        <td>{ot.reason || "-"}</td>
                        <td>
                          <StatusBadge status={ot.status} />
                        </td>
                        {canManage && (
                          <td className="text-right">
                            {ot.status === "Pending" && (
                              <button
                                type="button"
                                className="btn btn-sm hr-btn-primary"
                                onClick={() => {
                                  setReviewForm({
                                    action: "Approve",
                                    approvedMinutes: ot.requestedMinutes || 60,
                                    rateMultiplier: ot.rateMultiplier || 1.5,
                                    reviewRemarks: "",
                                  });
                                  setReviewModal({ open: true, item: ot });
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

      {/* Request OT Modal */}
      <Modal
        open={reqModal}
        onClose={() => setReqModal(false)}
        title="Request Overtime"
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
              form="ot-req-form"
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
        <form id="ot-req-form" onSubmit={handleRequest}>
          <div className="mb-2">
            <label>Overtime Date</label>
            <input
              type="date"
              className="form-control"
              required
              value={reqForm.overtimeDate}
              onChange={(e) =>
                setReqForm({ ...reqForm, overtimeDate: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
            <label>Requested Minutes</label>
            <input
              type="number"
              className="form-control"
              required
              min="15"
              value={reqForm.requestedMinutes}
              onChange={(e) =>
                setReqForm({ ...reqForm, requestedMinutes: e.target.value })
              }
            />
          </div>
          <div className="mb-2">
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
        </form>
      </Modal>

      {/* Review OT Modal */}
      <Modal
        open={reviewModal.open}
        onClose={() => setReviewModal({ open: false, item: null })}
        title="Review Overtime Request"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setReviewModal({ open: false, item: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="ot-review-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </>
        }
      >
        <form id="ot-review-form" onSubmit={handleReview}>
          <div className="mb-2">
            <label>Action</label>
            <select
              className="form-control"
              value={reviewForm.action}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, action: e.target.value })
              }
            >
              <option value="Approve">Approve</option>
              <option value="Reject">Reject</option>
            </select>
          </div>
          <div className="row">
            <div className="col-6 mb-2">
              <label>Approved Minutes</label>
              <input
                type="number"
                className="form-control"
                value={reviewForm.approvedMinutes}
                onChange={(e) =>
                  setReviewForm({
                    ...reviewForm,
                    approvedMinutes: e.target.value,
                  })
                }
              />
            </div>
            <div className="col-6 mb-2">
              <label>Rate Multiplier</label>
              <input
                type="number"
                step="0.1"
                className="form-control"
                value={reviewForm.rateMultiplier}
                onChange={(e) =>
                  setReviewForm({
                    ...reviewForm,
                    rateMultiplier: e.target.value,
                  })
                }
              />
            </div>
          </div>
          <div className="mb-2">
            <label>Remarks</label>
            <input
              type="text"
              className="form-control"
              value={reviewForm.reviewRemarks}
              onChange={(e) =>
                setReviewForm({ ...reviewForm, reviewRemarks: e.target.value })
              }
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
