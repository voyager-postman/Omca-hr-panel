import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { LoadingSpinner, Modal, StatusBadge } from "../../components/CommonUI";
import { downloadBlobFile, formatCurrency } from "../../utils/formatters";

export default function PayslipsPage() {
  const now = new Date();
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    payrollMonth: "",
    payrollYear: now.getFullYear(),
  });
  const [viewItem, setViewItem] = useState(null);

  const loadPayslips = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getPayslips(filters);
      setPayslips(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load payslips"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPayslips();
  }, [loadPayslips]);

  const handleDownloadPdf = async (p) => {
    try {
      const blob = await hrApi.downloadPayslipPdf(p._id);
      downloadBlobFile(blob, `${p.payslipNumber || "payslip"}.pdf`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to download PDF"));
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Payslips</h4>
            <p className="hr-page-subtitle">
              View monthly salary slips and download official PDF statements
            </p>
          </div>
        </div>

        <div className="hr-card">
          <div className="row g-2 mb-3">
            <div className="col-md-3">
              <select
                className="form-control"
                value={filters.payrollMonth}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, payrollMonth: e.target.value }))
                }
              >
                <option value="">All Months</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Month {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <input
                type="number"
                className="form-control"
                value={filters.payrollYear}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, payrollYear: e.target.value }))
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
                    <th>Payslip #</th>
                    <th>Staff</th>
                    <th>Period</th>
                    <th>Gross</th>
                    <th>Net Pay</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payslips.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center text-muted py-4">
                        No payslips found.
                      </td>
                    </tr>
                  ) : (
                    payslips.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <strong>{p.payslipNumber || "-"}</strong>
                        </td>
                        <td>{p.userId?.name || "Me"}</td>
                        <td>
                          {p.payrollMonth}/{p.payrollYear}
                        </td>
                        <td>{formatCurrency(p.grossEarnings)}</td>
                        <td>
                          <strong>{formatCurrency(p.netPay)}</strong>
                        </td>
                        <td>
                          <StatusBadge status={p.status || "Generated"} />
                        </td>
                        <td className="text-right text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-info mr-1"
                            onClick={() => setViewItem(p)}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm hr-btn-primary"
                            onClick={() => handleDownloadPdf(p)}
                          >
                            <i className="fa fa-file-pdf-o mr-1" /> PDF
                          </button>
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
        open={Boolean(viewItem)}
        onClose={() => setViewItem(null)}
        title={`Payslip ${viewItem?.payslipNumber || ""}`}
      >
        {viewItem && (
          <div>
            <p>
              <strong>Employee:</strong> {viewItem.userId?.name || "Me"}
            </p>
            <p>
              <strong>Period:</strong> {viewItem.payrollMonth}/
              {viewItem.payrollYear}
            </p>
            <p>
              <strong>Gross Earnings:</strong>{" "}
              {formatCurrency(viewItem.grossEarnings)}
            </p>
            <p>
              <strong>Total Deductions:</strong>{" "}
              {formatCurrency(viewItem.totalDeductions)}
            </p>
            <p className="h5 text-primary">
              <strong>Net Pay:</strong> {formatCurrency(viewItem.netPay)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
