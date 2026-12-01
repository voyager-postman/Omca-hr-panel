import React, { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import { getApiErrorMessage } from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner, Modal, StatusBadge } from "../../components/CommonUI";
import { formatDate, getTodayIso } from "../../utils/formatters";

const EMPTY_HOLIDAY = {
  name: "",
  holidayDate: getTodayIso(),
  type: "National",
  applicableCountries: ["India"],
  isPaid: true,
};

export default function HolidaysPage() {
  const { hasPermission } = useHrAuth();
  const canManage = hasPermission("canManageHolidays");

  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [typeFilter, setTypeFilter] = useState("All");

  const [modal, setModal] = useState({ open: false, editId: null });
  const [form, setForm] = useState(EMPTY_HOLIDAY);

  const loadHolidays = useCallback(async () => {
    setLoading(true);
    try {
      const res = await hrApi.getHolidays({
        year,
        status: "Active",
        type: typeFilter,
      });
      setHolidays(res?.data || []);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load holidays"));
    } finally {
      setLoading(false);
    }
  }, [year, typeFilter]);

  useEffect(() => {
    loadHolidays();
  }, [loadHolidays]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        applicableCountries:
          typeof form.applicableCountries === "string"
            ? form.applicableCountries
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean)
            : form.applicableCountries,
      };
      if (modal.editId) {
        await hrApi.updateHoliday(modal.editId, payload);
        toast.success("Holiday updated");
      } else {
        await hrApi.createHoliday(payload);
        toast.success("Holiday created");
      }
      setModal({ open: false, editId: null });
      loadHolidays();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save holiday"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const res = await Swal.fire({
      title: "Delete Holiday?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!res.isConfirmed) return;
    try {
      await hrApi.deleteHoliday(id);
      toast.success("Holiday deleted");
      loadHolidays();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete holiday"));
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">Holiday Management</h4>
            <p className="hr-page-subtitle">
              Manage national, regional & company holidays
            </p>
          </div>
          {canManage && (
            <button
              type="button"
              className="btn hr-btn-primary btn-sm"
              onClick={() => {
                setForm(EMPTY_HOLIDAY);
                setModal({ open: true, editId: null });
              }}
            >
              <i className="fa fa-plus mr-1" /> Add Holiday
            </button>
          )}
        </div>

        <div className="hr-card">
          <div className="row g-2 mb-3">
            <div className="col-md-3">
              <input
                type="number"
                className="form-control"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <select
                className="form-control"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All Types</option>
                <option value="National">National</option>
                <option value="Regional">Regional</option>
                <option value="Company">Company</option>
                <option value="Optional">Optional</option>
              </select>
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
                    <th>Holiday Name</th>
                    <th>Type</th>
                    <th>Countries</th>
                    <th>Paid</th>
                    {canManage && <th className="text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {holidays.length === 0 ? (
                    <tr>
                      <td
                        colSpan={canManage ? 6 : 5}
                        className="text-center text-muted py-4"
                      >
                        No holidays found for {year}.
                      </td>
                    </tr>
                  ) : (
                    holidays.map((h) => (
                      <tr key={h._id}>
                        <td>{formatDate(h.holidayDate)}</td>
                        <td>
                          <strong>{h.name}</strong>
                        </td>
                        <td>
                          <StatusBadge status={h.type} />
                        </td>
                        <td>{(h.applicableCountries || []).join(", ") || "All"}</td>
                        <td>{h.isPaid ? "Yes" : "No"}</td>
                        {canManage && (
                          <td className="text-right text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-info mr-1"
                              onClick={() => {
                                setForm({
                                  ...h,
                                  holidayDate: String(h.holidayDate).slice(0, 10),
                                  applicableCountries: (
                                    h.applicableCountries || []
                                  ).join(", "),
                                });
                                setModal({ open: true, editId: h._id });
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(h._id)}
                            >
                              Delete
                            </button>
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

      <Modal
        open={modal.open}
        onClose={() => setModal({ open: false, editId: null })}
        title={modal.editId ? "Edit Holiday" : "Add Holiday"}
        footer={
          <>
            <button
              type="button"
              className="btn btn-light"
              onClick={() => setModal({ open: false, editId: null })}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="holiday-form"
              className="btn hr-btn-primary"
              disabled={submitting}
            >
              {submitting && (
                <span className="spinner-border spinner-border-sm mr-1" />
              )}
              {submitting ? "Saving..." : "Save Holiday"}
            </button>
          </>
        }
      >
        <form id="holiday-form" onSubmit={handleSave}>
          <div className="mb-2">
            <label>Holiday Name</label>
            <input
              type="text"
              className="form-control"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="row">
            <div className="col-md-6 mb-2">
              <label>Date</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.holidayDate}
                onChange={(e) =>
                  setForm({ ...form, holidayDate: e.target.value })
                }
              />
            </div>
            <div className="col-md-6 mb-2">
              <label>Type</label>
              <select
                className="form-control"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="National">National</option>
                <option value="Regional">Regional</option>
                <option value="Company">Company</option>
                <option value="Optional">Optional</option>
              </select>
            </div>
          </div>
          <div className="mb-2">
            <label>Applicable Countries (comma-separated)</label>
            <input
              type="text"
              className="form-control"
              value={
                Array.isArray(form.applicableCountries)
                  ? form.applicableCountries.join(", ")
                  : form.applicableCountries
              }
              onChange={(e) =>
                setForm({ ...form, applicableCountries: e.target.value })
              }
            />
          </div>
          <label className="mt-1">
            <input
              type="checkbox"
              className="mr-2"
              checked={form.isPaid}
              onChange={(e) => setForm({ ...form, isPaid: e.target.checked })}
            />
            Paid Holiday
          </label>
        </form>
      </Modal>
    </div>
  );
}
