import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner, Modal, StatusBadge } from "../../components/CommonUI";
import { formatCurrency, formatDate, getTodayIso } from "../../utils/formatters";

export default function PaymentsPage() {
  const { hasPermission } = useHrAuth();
  const canManage = hasPermission("canManagePayments");

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    payrollDetailId: "",
    amount: "",
    paymentMode: "NEFT",
    transactionRef: "",
    paymentDate: getTodayIso(),
    remarks: "",
  });

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getPayments({});
      setPayments(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load salary payments"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await hrApi.recordPayment({
        ...form,
        amount: Number(form.amount),
      });
      toast.success("Salary payment recorded");
      setModal(false);
      loadPayments();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to record payment"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Salary Payments</h4>
            <p className="hr-page-subtitle">
              Track salary disbursements & bank transfer UTR references
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              className="btn hr-btn-primary btn-sm"
              onClick={() => setModal(true)}
            >
              <i className="fa fa-plus mr-1" /> Record Payment
            </button>
          )}
        </div>

        <div className="hr-card">
          {loading ? (
            <LoadingSpinner />
          ) : (
            <div className="table-responsive">
              <table className="table table-hover hr-table">
                <thead>
                  <tr>
                    <th>Payment Date</th>
                    <th>Staff</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Transaction Ref</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="text-center text-muted py-4">
                        No salary payments recorded.
                      </td>
                    </tr>
                  ) : (
                    payments.map((pay) => (
                      <tr key={pay._id}>
                        <td>{formatDate(pay.paymentDate)}</td>
                        <td>{pay.userId?.name || "Me"}</td>
                        <td>
                          <strong>{formatCurrency(pay.amount)}</strong>
                        </td>
                        <td>{pay.paymentMode}</td>
                        <td>{pay.transactionRef || "-"}</td>
                        <td>
                          <StatusBadge status={pay.status || "Paid"} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Record Salary Payment"
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="payment-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save Payment"}
            </button>
          </>
        }
      >
        <form id="payment-form" onSubmit={handleRecordPayment}>
          <div className="mb-2">
            <label>Payroll Detail ID</label>
            <input
              type="text"
              className="form-control"
              required
              placeholder="Paste payrollDetailId"
              value={form.payrollDetailId}
              onChange={(e) =>
                setForm({ ...form, payrollDetailId: e.target.value })
              }
            />
          </div>
          <div className="row">
            <div className="col-6 mb-2">
              <label>Amount</label>
              <input
                type="number"
                className="form-control"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="col-6 mb-2">
              <label>Payment Mode</label>
              <select
                className="form-control"
                value={form.paymentMode}
                onChange={(e) =>
                  setForm({ ...form, paymentMode: e.target.value })
                }
              >
                <option value="NEFT">NEFT</option>
                <option value="IMPS">IMPS</option>
                <option value="RTGS">RTGS</option>
                <option value="UPI">UPI</option>
                <option value="BankTransfer">BankTransfer</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
            <div className="col-6 mb-2">
              <label>Transaction Ref / UTR</label>
              <input
                type="text"
                className="form-control"
                value={form.transactionRef}
                onChange={(e) =>
                  setForm({ ...form, transactionRef: e.target.value })
                }
              />
            </div>
            <div className="col-6 mb-2">
              <label>Payment Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.paymentDate}
                onChange={(e) =>
                  setForm({ ...form, paymentDate: e.target.value })
                }
              />
            </div>
          </div>
          <div className="mb-2">
            <label>Remarks</label>
            <input
              type="text"
              className="form-control"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
