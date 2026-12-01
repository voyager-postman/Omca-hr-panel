import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { hrApi } from "../../utils/hrApi";
import {
  AVAILABLE_PERMISSION_KEYS,
  getApiErrorMessage,
} from "../../config/apiConfig";
import { useHrAuth } from "../../context/HrAuthContext";
import { LoadingSpinner } from "../../components/CommonUI";

export default function SettingsPage() {
  const { isAdmin, hasPermission } = useHrAuth();
  const canSettings = hasPermission("canManageHRSettings");

  const [tab, setTab] = useState(canSettings ? "settings" : "roles");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingRole, setSavingRole] = useState(null);

  const [settings, setSettings] = useState({
    companyName: "OMCA Healthcare",
    companyTimezone: "Asia/Kolkata",
    defaultCurrency: "INR",
    prorationMethod: "CalendarDays",
    lateGraceMinutes: 15,
    latePenaltyRule: { enabled: true, latesPerHalfDay: 3 },
    leaveApprovalFlow: "ManagerThenHR",
    overtimeRequiresApproval: true,
    defaultOvertimeMultiplier: 1.5,
    standardMonthlyHours: 208,
    enforceGeoFence: false,
    enforceIpWhitelist: false,
    allowWfhGeoBypass: true,
    officeLocations: [],
    biometricSyncEnabled: false,
    biometricSyncSecret: "",
  });

  const [roleTemplates, setRoleTemplates] = useState([]);
  const [permKeys, setPermKeys] = useState(AVAILABLE_PERMISSION_KEYS);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const promises = [hrApi.getRolesPermissions()];
      if (canSettings) promises.push(hrApi.getSettings());
      const [rolesRes, settingsRes] = await Promise.all(promises);
      setRoleTemplates(rolesRes?.data || []);
      if (rolesRes?.availablePermissionKeys?.length) {
        setPermKeys(rolesRes.availablePermissionKeys);
      }
      if (settingsRes?.data) {
        setSettings((prev) => ({ ...prev, ...settingsRes.data }));
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to load settings"));
    } finally {
      setLoading(false);
    }
  }, [canSettings]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await hrApi.updateSettings(settings);
      toast.success("HR settings updated");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save settings"));
    } finally {
      setSaving(false);
    }
  };

  const addOfficeLocation = () => {
    setSettings((prev) => ({
      ...prev,
      officeLocations: [
        ...(prev.officeLocations || []),
        {
          name: "New Office",
          address: "",
          latitude: 28.6139,
          longitude: 77.209,
          radiusMeters: 200,
          allowedIps: [],
          isActive: true,
        },
      ],
    }));
  };

  const updateOfficeLoc = (idx, field, val) => {
    setSettings((prev) => {
      const next = [...(prev.officeLocations || [])];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, officeLocations: next };
    });
  };

  const toggleRolePerm = (roleIdx, key) => {
    setRoleTemplates((prev) => {
      const next = [...prev];
      const item = { ...next[roleIdx] };
      item.permissions = {
        ...(item.permissions || {}),
        [key]: !item.permissions?.[key],
      };
      next[roleIdx] = item;
      return next;
    });
  };

  const saveRoleTemplate = async (template) => {
    setSavingRole(template.hrRole);
    try {
      await hrApi.updateRolesPermissions({
        hrRole: template.hrRole,
        permissions: template.permissions,
      });
      toast.success(`Updated ${template.hrRole} permissions`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update role template"));
    } finally {
      setSavingRole(null);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="content">
        <div className="hr-page-header">
          <div>
            <h4 className="hr-page-title">HR Settings & Role Permissions</h4>
            <p className="hr-page-subtitle">
              Configure geo-fence, IP whitelist, payroll & leave policies, and
              HR role permission matrices
            </p>
          </div>
        </div>

        <div className="hr-tabs">
          {canSettings && (
            <button
              type="button"
              className={`hr-tab-btn${tab === "settings" ? " active" : ""}`}
              onClick={() => setTab("settings")}
            >
              HR Policies & Geo-Fence
            </button>
          )}
          <button
            type="button"
            className={`hr-tab-btn${tab === "roles" ? " active" : ""}`}
            onClick={() => setTab("roles")}
          >
            Role Permission Matrix
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : tab === "settings" && canSettings ? (
          <form onSubmit={handleSaveSettings} className="hr-card">
            <div className="row">
              <div className="col-md-4 mb-2">
                <label>Company Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.companyName || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, companyName: e.target.value })
                  }
                />
              </div>
              <div className="col-md-4 mb-2">
                <label>Timezone</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.companyTimezone || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      companyTimezone: e.target.value,
                    })
                  }
                />
              </div>
              <div className="col-md-4 mb-2">
                <label>Default Currency</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.defaultCurrency || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      defaultCurrency: e.target.value,
                    })
                  }
                />
              </div>
              <div className="col-md-4 mb-2">
                <label>Leave Approval Flow</label>
                <select
                  className="form-control"
                  value={settings.leaveApprovalFlow || "ManagerThenHR"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      leaveApprovalFlow: e.target.value,
                    })
                  }
                >
                  <option value="ManagerThenHR">ManagerThenHR</option>
                  <option value="ManagerOnly">ManagerOnly</option>
                  <option value="HROnly">HROnly</option>
                </select>
              </div>
              <div className="col-md-4 mb-2">
                <label>Proration Method</label>
                <select
                  className="form-control"
                  value={settings.prorationMethod || "CalendarDays"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      prorationMethod: e.target.value,
                    })
                  }
                >
                  <option value="CalendarDays">CalendarDays</option>
                  <option value="WorkingDays">WorkingDays</option>
                </select>
              </div>
              <div className="col-md-4 mb-2">
                <label>Late Grace (mins)</label>
                <input
                  type="number"
                  className="form-control"
                  value={settings.lateGraceMinutes || 0}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      lateGraceMinutes: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            <div className="d-flex flex-wrap gap-4 my-3">
              <label>
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={Boolean(settings.enforceGeoFence)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      enforceGeoFence: e.target.checked,
                    })
                  }
                />
                Enforce Geo-Fence
              </label>
              <label>
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={Boolean(settings.enforceIpWhitelist)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      enforceIpWhitelist: e.target.checked,
                    })
                  }
                />
                Enforce IP Whitelist
              </label>
              <label>
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={Boolean(settings.allowWfhGeoBypass)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      allowWfhGeoBypass: e.target.checked,
                    })
                  }
                />
                Allow WFH Geo-Bypass
              </label>
              <label>
                <input
                  type="checkbox"
                  className="mr-2"
                  checked={Boolean(settings.biometricSyncEnabled)}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      biometricSyncEnabled: e.target.checked,
                    })
                  }
                />
                Biometric Sync Enabled
              </label>
            </div>

            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="text-primary mb-0">Office Locations</h6>
              <button
                type="button"
                className="btn btn-sm btn-outline-info"
                onClick={addOfficeLocation}
              >
                + Add Location
              </button>
            </div>
            {(settings.officeLocations || []).map((loc, idx) => (
              <div key={idx} className="row g-2 border rounded p-2 mb-2 bg-light">
                <div className="col-md-3">
                  <input
                    type="text"
                    className="form-control form-control-sm"
                    placeholder="Name"
                    value={loc.name || ""}
                    onChange={(e) => updateOfficeLoc(idx, "name", e.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <input
                    type="number"
                    step="any"
                    className="form-control form-control-sm"
                    placeholder="Latitude"
                    value={loc.latitude || ""}
                    onChange={(e) =>
                      updateOfficeLoc(idx, "latitude", Number(e.target.value))
                    }
                  />
                </div>
                <div className="col-md-3">
                  <input
                    type="number"
                    step="any"
                    className="form-control form-control-sm"
                    placeholder="Longitude"
                    value={loc.longitude || ""}
                    onChange={(e) =>
                      updateOfficeLoc(idx, "longitude", Number(e.target.value))
                    }
                  />
                </div>
                <div className="col-md-3">
                  <input
                    type="number"
                    className="form-control form-control-sm"
                    placeholder="Radius (m)"
                    value={loc.radiusMeters || 200}
                    onChange={(e) =>
                      updateOfficeLoc(
                        idx,
                        "radiusMeters",
                        Number(e.target.value)
                      )
                    }
                  />
                </div>
              </div>
            ))}

            <div className="mt-3 text-right">
              <button
                type="submit"
                className="btn hr-btn-primary"
                disabled={saving}
              >
                {saving && (
                  <span className="spinner-border spinner-border-sm mr-1" />
                )}
                {saving ? "Saving..." : "Save HR Settings"}
              </button>
            </div>
          </form>
        ) : (
          <div className="hr-card">
            <div className="table-responsive">
              <table className="table table-bordered hr-table">
                <thead>
                  <tr>
                    <th>Permission Key</th>
                    {roleTemplates.map((rt) => (
                      <th key={rt.hrRole} className="text-center">
                        {rt.hrRole}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {permKeys.map((key) => (
                    <tr key={key}>
                      <td>
                        <code>{key}</code>
                      </td>
                      {roleTemplates.map((rt, rIdx) => (
                        <td key={rt.hrRole} className="text-center">
                          <input
                            type="checkbox"
                            disabled={!isAdmin || rt.hrRole === "Admin"}
                            checked={Boolean(rt.permissions?.[key])}
                            onChange={() => toggleRolePerm(rIdx, key)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {isAdmin && (
              <div className="d-flex flex-wrap gap-2 mt-3 justify-content-end">
                {roleTemplates
                  .filter((rt) => rt.hrRole !== "Admin")
                  .map((rt) => (
                    <button
                      key={rt.hrRole}
                      type="button"
                      className="btn btn-sm hr-btn-primary"
                      disabled={savingRole === rt.hrRole}
                      onClick={() => saveRoleTemplate(rt)}
                    >
                      {savingRole === rt.hrRole && (
                        <span className="spinner-border spinner-border-sm mr-1" />
                      )}
                      {savingRole === rt.hrRole
                        ? "Saving..."
                        : `Save ${rt.hrRole} Template`}
                    </button>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
