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
import { formatCurrency, formatDate, getTodayIso } from "../../utils/formatters";

const EMPTY_SALARY = {
  userId: "",
  salaryType: "Monthly",
  currency: "INR",
  basicSalary: 0,
  hra: 0,
  conveyance: 0,
  medicalAllowance: 0,
  specialAllowance: 0,
  pfApplicable: true,
  pfEmployeePercent: 12,
  pfEmployerPercent: 12,
  esiApplicable: false,
  professionalTax: 200,
  tdsAmount: 0,
  effectiveFrom: getTodayIso(),
  remarks: "",
};

export default function SalariesPage() {
  const { userId: myUserId, hasPermission } = useHrAuth();
  const canManage = hasPermission("canManageSalary");

  const [salaries, setSalaries] = useState([]);
  const [myCurrent, setMyCurrent] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [assignModal, setAssignModal] = useState(false);
  const [form, setForm] = useState(EMPTY_SALARY);

  const [historyModal, setHistoryModal] = useState({
    open: false,
    name: "",
    items: [],
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      if (canManage) {
        const res = await hrApi.getSalaries({ status: "Active", page, limit: 20 });
        setSalaries(res?.data || []);
        setMeta({ total: res?.total || 0, totalPages: res?.totalPages || 1 });
      } else if (myUserId) {
        const res = await hrApi.getCurrentSalary(myUserId);
        setMyCurrent(res?.data || res);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load salary data"));
    } finally {
      setLoading(false);
    }
  }, [canManage, myUserId, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (canManage) {
      hrApi
        .getStaffList({ status: 1, all: true })
        .then((res) => setStaffList(res?.data || []))
        .catch(() => {});
    }
  }, [canManage]);

  const openHistory = async (uid, name) => {
    try {
      const res = await hrApi.getSalaryHistory(uid);
      setHistoryModal({ open: true, name, items: res?.data || [] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load salary history"));
    }
  };

  const handleAssignSalary = async (e) => {
    e.preventDefault();
    if (!form.userId) {
      toast.warning("Please select a staff member");
      return;
    }
    setSubmitting(true);
    try {
      const { userId, ...body } = form;
      await hrApi.assignSalary(userId, {
        ...body,
        basicSalary: Number(body.basicSalary),
        hra: Number(body.hra),
        conveyance: Number(body.conveyance),
        medicalAllowance: Number(body.medicalAllowance),
        specialAllowance: Number(body.specialAllowance),
        pfEmployeePercent: Number(body.pfEmployeePercent),
        pfEmployerPercent: Number(body.pfEmployerPercent),
        professionalTax: Number(body.professionalTax),
        tdsAmount: Number(body.tdsAmount),
      });
      toast.success("Salary structure assigned");
      setAssignModal(false);
      loadData();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to assign salary"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Salary Structure (Versioned)</h4>
            <p className="hr-page-subtitle">
              Manage employee compensation structures & revision history without
              overwriting past records
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              className="btn hr-btn-primary btn-sm"
              onClick={() => {
                setForm(EMPTY_SALARY);
                setAssignModal(true);
              }}
            >
              <i className="fa fa-plus mr-1" /> Assign / Revise Salary
            </button>
          )}
        </div>

        <div className="hr-card">
          {loading ? (
            <LoadingSpinner />
          ) : canManage ? (
            <>
              <div className="table-responsive">
                <table className="table table-hover hr-table">
                  <thead>
                    <tr>
                      <th>Staff</th>
                      <th>Type</th>
                      <th>Basic</th>
                      <th>Gross</th>
                      <th>Effective From</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salaries.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-4">
                          No active salary structures found.
                        </td>
                      </tr>
                    ) : (
                      salaries.map((sal) => (
                        <tr key={sal._id}>
                          <td>{sal.userId?.name || "-"}</td>
                          <td>{sal.salaryType}</td>
                          <td>{formatCurrency(sal.basicSalary, sal.currency)}</td>
                          <td>
                            <strong>
                              {formatCurrency(sal.grossAmount, sal.currency)}
                            </strong>
                          </td>
                          <td>{formatDate(sal.effectiveFrom)}</td>
                          <td>
                            <StatusBadge status={sal.status || "Active"} />
                          </td>
                          <td className="text-right text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-info mr-1"
                              onClick={() =>
                                openHistory(
                                  sal.userId?._id || sal.userId,
                                  sal.userId?.name || "Staff"
                                )
                              }
                            >
                              History
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm hr-btn-primary"
                              onClick={() => {
                                setForm({
                                  ...EMPTY_SALARY,
                                  ...sal,
                                  userId: sal.userId?._id || sal.userId,
                                  effectiveFrom: getTodayIso(),
                                  remarks: "",
                                });
                                setAssignModal(true);
                              }}
                            >
                              Revise
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={page}
                totalPages={meta.totalPages}
                total={meta.total}
                onPageChange={setPage}
              />
            </>
          ) : myCurrent ? (
            <div className="row">
              <div className="col-md-6">
                <h5>My Current Salary Structure</h5>
                <p>
                  <strong>Type:</strong> {myCurrent.salaryType} (
                  {myCurrent.currency})
                </p>
                <p>
                  <strong>Basic Salary:</strong>{" "}
                  {formatCurrency(myCurrent.basicSalary, myCurrent.currency)}
                </p>
                <p>
                  <strong>HRA:</strong>{" "}
                  {formatCurrency(myCurrent.hra, myCurrent.currency)}
                </p>
                <p>
                  <strong>Gross Amount:</strong>{" "}
                  {formatCurrency(myCurrent.grossAmount, myCurrent.currency)}
                </p>
                <p>
                  <strong>Effective From:</strong>{" "}
                  {formatDate(myCurrent.effectiveFrom)}
                </p>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-info"
                  onClick={() => openHistory(myUserId, "My")}
                >
                  View Revision History
                </button>
              </div>
            </div>
          ) : (
            <p className="text-muted mb-0">
              No active salary structure assigned yet.
            </p>
          )}
        </div>
      </div>

      {/* Assign / Revise Salary Modal */}
      <Modal
        open={assignModal}
        onClose={() => setAssignModal(false)}
        title="Assign / Revise Salary Structure"
        large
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
              form="salary-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save Structure"}
            </button>
          </>
        }
      >
        <form id="salary-form" onSubmit={handleAssignSalary}>
          <div className="row">
            <div className="col-md-4 mb-2">
              <label>Staff Member</label>
              <select
                className="form-control"
                required
                value={form.userId}
                onChange={(e) => setForm({ ...form, userId: e.target.value })}
              >
                <option value="">Select Staff</option>
                {staffList.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Salary Type</label>
              <select
                className="form-control"
                value={form.salaryType}
                onChange={(e) =>
                  setForm({ ...form, salaryType: e.target.value })
                }
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Hourly">Hourly</option>
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Effective From</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.effectiveFrom}
                onChange={(e) =>
                  setForm({ ...form, effectiveFrom: e.target.value })
                }
              />
            </div>
            {[
              ["basicSalary", "Basic Salary"],
              ["hra", "HRA"],
              ["conveyance", "Conveyance"],
              ["medicalAllowance", "Medical Allowance"],
              ["specialAllowance", "Special Allowance"],
              ["professionalTax", "Professional Tax"],
              ["tdsAmount", "TDS Amount"],
            ].map(([k, label]) => (
              <div key={k} className="col-md-4 mb-2">
                <label>{label}</label>
                <input
                  type="number"
                  className="form-control"
                  value={form[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </div>
            ))}
            <div className="col-md-4 mb-2 d-flex align-items-end gap-3">
              <label className="mb-2">
                <input
                  type="checkbox"
                  className="mr-1"
                  checked={form.pfApplicable}
                  onChange={(e) =>
                    setForm({ ...form, pfApplicable: e.target.checked })
                  }
                />
                PF Applicable
              </label>
              <label className="mb-2">
                <input
                  type="checkbox"
                  className="mr-1"
                  checked={form.esiApplicable}
                  onChange={(e) =>
                    setForm({ ...form, esiApplicable: e.target.checked })
                  }
                />
                ESI
              </label>
            </div>
            <div className="col-12 mb-2">
              <label>Remarks</label>
              <input
                type="text"
                className="form-control"
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* History Modal */}
      <Modal
        open={historyModal.open}
        onClose={() => setHistoryModal({ open: false, name: "", items: [] })}
        title={`Salary History — ${historyModal.name}`}
        large
      >
        <div className="table-responsive">
          <table className="table hr-table">
            <thead>
              <tr>
                <th>Effective From</th>
                <th>Basic</th>
                <th>Gross</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {historyModal.items.map((item) => (
                <tr key={item._id}>
                  <td>{formatDate(item.effectiveFrom)}</td>
                  <td>{formatCurrency(item.basicSalary, item.currency)}</td>
                  <td>{formatCurrency(item.grossAmount, item.currency)}</td>
                  <td>
                    <StatusBadge status={item.status} />
                  </td>
                  <td>{item.remarks || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}
