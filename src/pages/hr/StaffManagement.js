import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import {
  AVAILABLE_PERMISSION_KEYS,
  IMAGE_BASE_URL,
  getApiErrorMessage,
} from "../../config/apiConfig";
import defaultUser from "../../img/user.jpg";
import { useHrAuth } from "../../context/HrAuthContext";
import {
  LoadingSpinner,
  Modal,
  Pagination,
  StatusBadge,
} from "../../components/CommonUI";
import { formatCurrency, formatDate } from "../../utils/formatters";

const EMPTY_HR_FORM = {
  hrRole: "Employee",
  hrDetails: {
    employeeCode: "",
    joiningDate: "",
    employmentType: "Full-Time",
    department: "",
    designation: "",
    reportingManager: "",
    workLocation: "",
    salaryType: "Monthly",
    biometricDeviceId: "",
    geoFenceRequired: false,
    workTimezone: "Asia/Kolkata",
    bankDetails: {
      accountHolderName: "",
      bankName: "",
      accountNumber: "",
      ifscOrSwiftCode: "",
      panOrTaxId: "",
    },
  },
  hrPermissions: {},
};

export default function StaffManagement() {
  const { hasPermission } = useHrAuth();
  const canEdit = hasPermission("canManageStaffHR");

  const [staffList, setStaffList] = useState([]);
  const [managersList, setManagersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: "",
    status: "1",
    hrRole: "",
    department: "",
    salaryType: "",
    page: 1,
    limit: 20,
  });
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });

  const [viewModal, setViewModal] = useState({ open: false, data: null });
  const [editModal, setEditModal] = useState({ open: false, user: null });
  const [form, setForm] = useState(EMPTY_HR_FORM);
  const [saving, setSaving] = useState(false);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getStaffList(filters);
      setStaffList(res?.data || []);
      setMeta({
        total: res?.total || 0,
        totalPages: res?.totalPages || 1,
      });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load staff directory"));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    hrApi
      .getStaffList({ status: 1, all: true })
      .then((res) => setManagersList(res?.data || []))
      .catch(() => {});
  }, []);

  const openViewModal = async (userId) => {
    try {
      const res = await hrApi.getStaffById(userId);
      setViewModal({ open: true, data: res?.data || res });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load staff profile"));
    }
  };

  const openEditModal = async (staff) => {
    try {
      const res = await hrApi.getStaffById(staff._id);
      const detail = res?.data?.staff || staff;
      const hd = detail.hrDetails || {};
      const bd = hd.bankDetails || {};
      setForm({
        hrRole:
          detail.hrRole ||
          detail.effectiveHrRole ||
          staff.effectiveHrRole ||
          staff.hrRole ||
          "Employee",
        hrDetails: {
          employeeCode: hd.employeeCode || "",
          joiningDate: hd.joiningDate ? String(hd.joiningDate).slice(0, 10) : "",
          employmentType: hd.employmentType || "Full-Time",
          department: hd.department || "",
          designation: hd.designation || "",
          reportingManager:
            typeof hd.reportingManager === "object"
              ? hd.reportingManager?._id || ""
              : hd.reportingManager || "",
          workLocation: hd.workLocation || "",
          salaryType: hd.salaryType || "Monthly",
          biometricDeviceId: hd.biometricDeviceId || "",
          geoFenceRequired: Boolean(hd.geoFenceRequired),
          workTimezone: hd.workTimezone || "Asia/Kolkata",
          bankDetails: {
            accountHolderName: bd.accountHolderName || "",
            bankName: bd.bankName || "",
            accountNumber: bd.accountNumber || "",
            ifscOrSwiftCode: bd.ifscOrSwiftCode || "",
            panOrTaxId: bd.panOrTaxId || "",
          },
        },
        hrPermissions: detail.hrPermissions || {},
      });
      setEditModal({ open: true, user: detail });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load staff details"));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editModal.user?._id) return;
    setSaving(true);
    try {
      const payload = {
        hrRole: form.hrRole,
        hrDetails: {
          ...form.hrDetails,
          reportingManager: form.hrDetails.reportingManager || null,
        },
        hrPermissions: form.hrPermissions,
      };
      await hrApi.updateStaffHrProfile(editModal.user._id, payload);
      toast.success("Staff HR profile updated");
      setEditModal({ open: false, user: null });
      loadStaff();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update HR profile"));
    } finally {
      setSaving(false);
    }
  };

  const setPermissionValue = (key, mode) => {
    const val = mode === "inherit" ? null : mode === "allow";
    setForm((prev) => ({
      ...prev,
      hrPermissions: { ...prev.hrPermissions, [key]: val },
    }));
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Staff HR Management</h4>
            <p className="hr-page-subtitle">
              Manage HR profiles, reporting managers, biometric IDs, bank
              details & per-user permission overrides
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="hr-card">
          <div className="row g-2">
            <div className="col-md-3 mb-2">
              <input
                type="text"
                className="form-control"
                placeholder="Search name, email, emp code..."
                value={filters.search}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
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
                <option value="1">Active Staff</option>
                <option value="0">Inactive Staff</option>
                <option value="all">All Status</option>
              </select>
            </div>
            <div className="col-md-2 mb-2">
              <select
                className="form-control"
                value={filters.hrRole}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, hrRole: e.target.value, page: 1 }))
                }
              >
                <option value="">All HR Roles</option>
                <option value="Admin">Admin</option>
                <option value="HR">HR</option>
                <option value="Manager">Manager</option>
                <option value="Employee">Employee</option>
              </select>
            </div>
            <div className="col-md-2 mb-2">
              <input
                type="text"
                className="form-control"
                placeholder="Department"
                value={filters.department}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    department: e.target.value,
                    page: 1,
                  }))
                }
              />
            </div>
            <div className="col-md-3 mb-2">
              <select
                className="form-control"
                value={filters.salaryType}
                onChange={(e) =>
                  setFilters((p) => ({
                    ...p,
                    salaryType: e.target.value,
                    page: 1,
                  }))
                }
              >
                <option value="">All Salary Types</option>
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Hourly">Hourly</option>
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
                      <th>Staff</th>
                      <th>Phone & Country</th>
                      <th>CRM / HR Role</th>
                      <th>HR Info</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-4">
                          No staff records found.
                        </td>
                      </tr>
                    ) : (
                      staffList.map((s) => {
                        const imgSrc = s.profileImage
                          ? s.profileImage.startsWith("http")
                            ? s.profileImage
                            : `${IMAGE_BASE_URL}${s.profileImage}`
                          : defaultUser;
                        const hrRoleLabel =
                          s.hrRole || s.effectiveHrRole || "Employee";
                        return (
                          <tr key={s._id}>
                            <td>
                              <div className="d-flex align-items-center">
                                <img
                                  src={imgSrc}
                                  alt={s.name}
                                  className="rounded-circle mr-2"
                                  width="34"
                                  height="34"
                                  style={{ objectFit: "cover" }}
                                  onError={(e) => {
                                    e.currentTarget.src = defaultUser;
                                  }}
                                />
                                <div>
                                  <div className="fw-semibold">{s.name}</div>
                                  <small className="text-muted">
                                    {s.email}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div>
                                {s.phoneCode ? `${s.phoneCode} ` : ""}
                                {s.phone_no || "-"}
                              </div>
                              <small className="text-muted">
                                {s.country || "-"}
                                {s.gender ? ` • ${s.gender}` : ""}
                              </small>
                            </td>
                            <td>
                              <span className="hr-badge hr-badge-info mr-1">
                                {hrRoleLabel}
                              </span>
                              <small className="text-muted d-block">
                                CRM: {s.role || "-"}
                              </small>
                            </td>
                            <td>
                              {s.hrDetails?.employeeCode && (
                                <div className="fw-semibold">
                                  {s.hrDetails.employeeCode}
                                </div>
                              )}
                              {s.hrDetails?.department ||
                              s.hrDetails?.designation ? (
                                <small className="d-block">
                                  {s.hrDetails?.department || "-"}{" "}
                                  {s.hrDetails?.designation
                                    ? `(${s.hrDetails.designation})`
                                    : ""}
                                </small>
                              ) : null}
                              <small className="text-muted">
                                {s.hrDetails?.salaryType || "Not set"}
                                {s.hrDetails?.workTimezone
                                  ? ` • ${s.hrDetails.workTimezone}`
                                  : ""}
                              </small>
                            </td>
                            <td>
                              <StatusBadge
                                status={s.status === 1 ? "Active" : "Inactive"}
                              />
                            </td>
                            <td className="text-right text-nowrap">
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-info mr-1"
                                onClick={() => openViewModal(s._id)}
                              >
                                <i className="fa fa-eye" /> View
                              </button>
                              {canEdit && (
                                <button
                                  type="button"
                                  className="btn btn-sm hr-btn-primary"
                                  onClick={() => openEditModal(s)}
                                >
                                  <i className="fa fa-edit" /> HR Profile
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
          )}
        </div>
      </div>

      {/* View Modal */}
      <Modal
        open={viewModal.open}
        onClose={() => setViewModal({ open: false, data: null })}
        title="Staff HR Profile Details"
        large
      >
        {viewModal.data && (() => {
          const st = viewModal.data.staff || {};
          const hd = st.hrDetails || {};
          const imgSrc = st.profileImage
            ? st.profileImage.startsWith("http")
              ? st.profileImage
              : `${IMAGE_BASE_URL}${st.profileImage}`
            : defaultUser;
          return (
            <div className="row">
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-center mb-3">
                  <img
                    src={imgSrc}
                    alt={st.name}
                    className="rounded-circle mr-3"
                    width="52"
                    height="52"
                    style={{ objectFit: "cover" }}
                    onError={(e) => {
                      e.currentTarget.src = defaultUser;
                    }}
                  />
                  <div>
                    <h6 className="mb-0 fw-bold">{st.name}</h6>
                    <small className="text-muted">{st.email}</small>
                  </div>
                </div>
                <p className="mb-1">
                  <strong>Phone:</strong>{" "}
                  {st.phoneCode ? `${st.phoneCode} ` : ""}
                  {st.phone_no || "-"}
                </p>
                <p className="mb-1">
                  <strong>Country / Gender:</strong> {st.country || "-"}
                  {st.gender ? ` • ${st.gender}` : ""}
                </p>
                <p className="mb-1">
                  <strong>CRM Role:</strong> {st.role || "-"}
                </p>
                <p className="mb-1">
                  <strong>HR Role:</strong>{" "}
                  {st.hrRole || st.effectiveHrRole || "Employee"}
                </p>
                <p className="mb-1">
                  <strong>Employee Code:</strong> {hd.employeeCode || "-"}
                </p>
                <p className="mb-1">
                  <strong>Department / Designation:</strong>{" "}
                  {hd.department || "-"}
                  {hd.designation ? ` (${hd.designation})` : ""}
                </p>
                <p className="mb-1">
                  <strong>Salary Type / Timezone:</strong>{" "}
                  {hd.salaryType || "-"} • {hd.workTimezone || "Asia/Kolkata"}
                </p>
                <p className="mb-1">
                  <strong>Geo-Fence Required:</strong>{" "}
                  {hd.geoFenceRequired ? "Yes" : "No"}
                </p>
                <p className="mb-1">
                  <strong>Joining Date:</strong> {formatDate(hd.joiningDate)}
                </p>
                <p className="mb-1">
                  <strong>Biometric ID:</strong> {hd.biometricDeviceId || "-"}
                </p>
              </div>
              <div className="col-md-6 mb-3">
                <h6 className="text-primary">Current Shift & Salary</h6>
                <div className="p-2 rounded bg-light border mb-2">
                  <strong>Current Shift:</strong>{" "}
                  {viewModal.data.currentShift?.shiftId?.name ||
                    viewModal.data.currentShift?.name ||
                    "Not Assigned"}
                </div>
                <div className="p-2 rounded bg-light border">
                  <strong>Current Salary:</strong>{" "}
                  {viewModal.data.currentSalary
                    ? `${formatCurrency(
                        viewModal.data.currentSalary.grossAmount,
                        viewModal.data.currentSalary.currency
                      )} (${viewModal.data.currentSalary.salaryType})`
                    : "Not visible / Not configured"}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Edit HR Profile Modal */}
      <Modal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, user: null })}
        title={`Update HR Profile — ${editModal.user?.name || ""}`}
        large
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setEditModal({ open: false, user: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="hr-profile-form"
              className="btn hr-btn-primary"
              disabled={saving}
            >
              {saving && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {saving ? "Saving..." : "Save HR Profile"}
            </button>
          </>
        }
      >
        <form id="hr-profile-form" onSubmit={handleSaveProfile}>
          <div className="row">
            <div className="col-md-4 mb-2">
              <label>HR Role</label>
              <select
                className="form-control"
                value={form.hrRole}
                onChange={(e) => setForm({ ...form, hrRole: e.target.value })}
              >
                <option value="Employee">Employee</option>
                <option value="Manager">Manager</option>
                <option value="HR">HR</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Employee Code</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.employeeCode}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, employeeCode: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Joining Date</label>
              <input
                type="date"
                className="form-control"
                value={form.hrDetails.joiningDate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, joiningDate: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Department</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.department}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, department: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Designation</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.designation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, designation: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Reporting Manager</label>
              <select
                className="form-control"
                value={form.hrDetails.reportingManager}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: {
                      ...form.hrDetails,
                      reportingManager: e.target.value,
                    },
                  })
                }
              >
                <option value="">None</option>
                {managersList.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.hrRole || m.effectiveHrRole || "Employee"})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Employment Type</label>
              <select
                className="form-control"
                value={form.hrDetails.employmentType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: {
                      ...form.hrDetails,
                      employmentType: e.target.value,
                    },
                  })
                }
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Part-Time">Part-Time</option>
                <option value="Contract">Contract</option>
                <option value="Intern">Intern</option>
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Salary Type</label>
              <select
                className="form-control"
                value={form.hrDetails.salaryType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, salaryType: e.target.value },
                  })
                }
              >
                <option value="Monthly">Monthly</option>
                <option value="Daily">Daily</option>
                <option value="Hourly">Hourly</option>
              </select>
            </div>
            <div className="col-md-4 mb-2">
              <label>Biometric Device ID</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.biometricDeviceId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: {
                      ...form.hrDetails,
                      biometricDeviceId: e.target.value,
                    },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Work Location</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.workLocation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, workLocation: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2">
              <label>Work Timezone</label>
              <input
                type="text"
                className="form-control"
                value={form.hrDetails.workTimezone}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hrDetails: { ...form.hrDetails, workTimezone: e.target.value },
                  })
                }
              />
            </div>
            <div className="col-md-4 mb-2 d-flex align-items-end">
              <label className="mb-2">
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={form.hrDetails.geoFenceRequired}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      hrDetails: {
                        ...form.hrDetails,
                        geoFenceRequired: e.target.checked,
                      },
                    })
                  }
                />
                Geo-Fence Required
              </label>
            </div>
          </div>

          <hr />
          <h6 className="text-primary mb-2">Bank Details</h6>
          <div className="row">
            {[
              ["accountHolderName", "Account Holder Name"],
              ["bankName", "Bank Name"],
              ["accountNumber", "Account Number"],
              ["ifscOrSwiftCode", "IFSC / SWIFT Code"],
              ["panOrTaxId", "PAN / Tax ID"],
            ].map(([field, label]) => (
              <div key={field} className="col-md-4 mb-2">
                <label>{label}</label>
                <input
                  type="text"
                  className="form-control"
                  value={form.hrDetails.bankDetails[field]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      hrDetails: {
                        ...form.hrDetails,
                        bankDetails: {
                          ...form.hrDetails.bankDetails,
                          [field]: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <hr />
          <h6 className="text-primary mb-2">
            Per-User Permission Overrides (Inherit / Allow / Deny)
          </h6>
          <div className="row">
            {AVAILABLE_PERMISSION_KEYS.map((key) => {
              const cur = form.hrPermissions?.[key];
              const mode =
                cur === true ? "allow" : cur === false ? "deny" : "inherit";
              return (
                <div
                  key={key}
                  className="col-md-6 mb-2 d-flex justify-content-between align-items-center border-bottom pb-1"
                >
                  <small className="fw-semibold">{key}</small>
                  <select
                    className="form-control form-control-sm"
                    style={{ width: 120 }}
                    value={mode}
                    onChange={(e) => setPermissionValue(key, e.target.value)}
                  >
                    <option value="inherit">Inherit</option>
                    <option value="allow">Allow</option>
                    <option value="deny">Deny</option>
                  </select>
                </div>
              );
            })}
          </div>
        </form>
      </Modal>
    </div>
  );
}
