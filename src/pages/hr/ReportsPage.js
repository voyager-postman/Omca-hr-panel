import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner, Pagination } from "../../components/CommonUI";
import {
  downloadBlobFile,
  formatDateTime,
  getTodayIso,
} from "../../utils/formatters";

export default function ReportsPage() {
  const { hasPermission } = useHrAuth();
  const canReports = hasPermission("canViewHRReports");

  const now = new Date();
  const [tab, setTab] = useState("reports");
  const [reportType, setReportType] = useState("attendance");
  const [fromDate, setFromDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
  );
  const [toDate, setToDate] = useState(getTodayIso());
  const [payrollMonth, setPayrollMonth] = useState(now.getMonth() + 1);
  const [payrollYear, setPayrollYear] = useState(now.getFullYear());
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Audit logs
  const [logs, setLogs] = useState([]);
  const [logModule, setLogModule] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logMeta, setLogMeta] = useState({ total: 0, totalPages: 1 });

  const fetchReport = async (exportXlsx = false) => {
    setLoading(true);
    try {
      const params =
        reportType === "payroll"
          ? {
              payrollMonth,
              payrollYear,
              ...(exportXlsx ? { export: "xlsx" } : {}),
            }
          : { fromDate, toDate, ...(exportXlsx ? { export: "xlsx" } : {}) };

      const res = await hrApi.getReport(reportType, params, exportXlsx);
      if (exportXlsx) {
        downloadBlobFile(res, `hr-${reportType}-report.xlsx`);
        toast.success("Excel report downloaded");
      } else {
        setReportData(res?.data || res);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to fetch report"));
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getAuditLogs({
        module: logModule,
        page: logPage,
        limit: 20,
      });
      setLogs(res?.data || []);
      setLogMeta({ total: res?.total || 0, totalPages: res?.totalPages || 1 });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load audit logs"));
    } finally {
      setLoading(false);
    }
  }, [logModule, logPage]);

  useEffect(() => {
    if (tab === "audit") {
      loadAuditLogs();
    }
  }, [tab, loadAuditLogs]);

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">HR Reports & Audit Logs</h4>
            <p className="hr-page-subtitle">
              Generate attendance, leave, overtime, payroll & bank transfer
              reports (.xlsx) and inspect HR audit trails
            </p>
          </div>
        </div>

        <div className="hr-tabs">
          {canReports && (
            <button
              type="button"
              className={`hr-tab-btn${tab === "reports" ? " active" : ""}`}
              onClick={() => setTab("reports")}
            >
              Reports & Excel Exports
            </button>
          )}
          <button
            type="button"
            className={`hr-tab-btn${tab === "audit" ? " active" : ""}`}
            onClick={() => setTab("audit")}
          >
            HR Audit Logs
          </button>
        </div>

        {tab === "reports" && canReports ? (
          <div className="hr-card">
            <div className="row g-2 align-items-end mb-3">
              <div className="col-md-3">
                <label>Report Type</label>
                <select
                  className="form-control"
                  value={reportType}
                  onChange={(e) => {
                    setReportType(e.target.value);
                    setReportData(null);
                  }}
                >
                  <option value="attendance">Attendance Report</option>
                  <option value="leaves">Leave Report</option>
                  <option value="overtime">Overtime Report</option>
                  <option value="payroll">Payroll & Bank Sheet</option>
                </select>
              </div>
              {reportType === "payroll" ? (
                <>
                  <div className="col-md-2">
                    <label>Month</label>
                    <input
                      type="number"
                      className="form-control"
                      min="1"
                      max="12"
                      value={payrollMonth}
                      onChange={(e) => setPayrollMonth(e.target.value)}
                    />
                  </div>
                  <div className="col-md-2">
                    <label>Year</label>
                    <input
                      type="number"
                      className="form-control"
                      value={payrollYear}
                      onChange={(e) => setPayrollYear(e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="col-md-3">
                    <label>From Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                    />
                  </div>
                  <div className="col-md-3">
                    <label>To Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                    />
                  </div>
                </>
              )}
              <div className="col-md-3 d-flex gap-2">
                <button
                  type="button"
                  className="btn hr-btn-primary btn-sm"
                  onClick={() => fetchReport(false)}
                >
                  Preview JSON
                </button>
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => fetchReport(true)}
                >
                  <i className="fa fa-file-excel-o mr-1" /> Export XLSX
                </button>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner />
            ) : reportData ? (
              <pre
                className="bg-light p-3 rounded border"
                style={{ maxHeight: 420, overflow: "auto", fontSize: 12 }}
              >
                {JSON.stringify(reportData, null, 2)}
              </pre>
            ) : (
              <p className="text-muted mb-0">
                Select filters and click "Preview JSON" or "Export XLSX".
              </p>
            )}
          </div>
        ) : (
          <div className="hr-card">
            <div className="mb-3">
              <input
                type="text"
                className="form-control"
                style={{ maxWidth: 260 }}
                placeholder="Filter by module (e.g. salary, payroll)"
                value={logModule}
                onChange={(e) => {
                  setLogModule(e.target.value);
                  setLogPage(1);
                }}
              />
            </div>
            {loading ? (
              <LoadingSpinner />
            ) : (
              <>
                <div className="table-responsive">
                  <table className="table table-hover hr-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Module</th>
                        <th>Action</th>
                        <th>Actor</th>
                        <th>Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-4">
                            No audit logs found.
                          </td>
                        </tr>
                      ) : (
                        logs.map((l) => (
                          <tr key={l._id}>
                            <td>{formatDateTime(l.createdAt)}</td>
                            <td>
                              <span className="hr-badge hr-badge-info">
                                {l.module}
                              </span>
                            </td>
                            <td>{l.action}</td>
                            <td>{l.performedBy?.name || "-"}</td>
                            <td>{l.targetUserId?.name || "-"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <Pagination
                  page={logPage}
                  totalPages={logMeta.totalPages}
                  total={logMeta.total}
                  onPageChange={setLogPage}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
