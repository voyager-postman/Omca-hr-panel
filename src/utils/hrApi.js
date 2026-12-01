import { apiClient, hrClient } from "./apiClient";

const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") {
      out[k] = v;
    }
  });
  return out;
};

const geoHeaders = (location) => {
  if (
    location &&
    location.latitude !== undefined &&
    location.longitude !== undefined
  ) {
    return {
      "X-Latitude": String(location.latitude),
      "X-Longitude": String(location.longitude),
    };
  }
  return {};
};

export const hrApi = {
  // Auth
  login: (payload) => apiClient.post("/login", payload).then((r) => r.data),

  // Module 1: Dashboard, Permissions & Role Templates
  getMyPermissions: () =>
    hrClient.get("/my-permissions").then((r) => r.data),
  getDashboard: () => hrClient.get("/dashboard").then((r) => r.data),
  getRolesPermissions: () =>
    hrClient.get("/roles-permissions").then((r) => r.data),
  updateRolesPermissions: (payload) =>
    hrClient.put("/roles-permissions", payload).then((r) => r.data),

  // Module 2: Staff HR Management
  getStaffList: (params) =>
    hrClient.get("/staff", { params: cleanParams(params) }).then((r) => r.data),
  getStaffById: (userId) =>
    hrClient.get(`/staff/${userId}`).then((r) => r.data),
  updateStaffHrProfile: (userId, payload) =>
    hrClient.put(`/staff/${userId}/hr-profile`, payload).then((r) => r.data),

  // Module 3: Shift Management
  getShifts: (params) =>
    hrClient.get("/shifts", { params: cleanParams(params) }).then((r) => r.data),
  createShift: (payload) =>
    hrClient.post("/shifts", payload).then((r) => r.data),
  updateShift: (shiftId, payload) =>
    hrClient.put(`/shifts/${shiftId}`, payload).then((r) => r.data),
  assignShift: (payload) =>
    hrClient.post("/shifts/assign", payload).then((r) => r.data),
  getShiftAssignments: (params) =>
    hrClient
      .get("/shifts/assignments", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 4: Attendance Management
  checkIn: (payload = {}) =>
    hrClient
      .post("/attendance/check-in", payload, {
        headers: geoHeaders(payload.location),
      })
      .then((r) => r.data),
  checkOut: (payload = {}) =>
    hrClient
      .post("/attendance/check-out", payload, {
        headers: geoHeaders(payload.location),
      })
      .then((r) => r.data),
  biometricSync: (payload, secret) =>
    hrClient
      .post("/attendance/biometric-sync", payload, {
        headers: secret ? { "x-biometric-secret": secret } : {},
      })
      .then((r) => r.data),
  manualAttendance: (payload) =>
    hrClient.post("/attendance/manual", payload).then((r) => r.data),
  regularizeAttendance: (payload) =>
    hrClient.post("/attendance/regularize", payload).then((r) => r.data),
  approveAttendance: (id, payload) =>
    hrClient.patch(`/attendance/${id}/approve`, payload).then((r) => r.data),
  getAttendance: (params) =>
    hrClient
      .get("/attendance", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 5: Leave Management
  getLeaveTypes: (params) =>
    hrClient
      .get("/leave-types", { params: cleanParams(params) })
      .then((r) => r.data),
  createLeaveType: (payload) =>
    hrClient.post("/leave-types", payload).then((r) => r.data),
  updateLeaveType: (id, payload) =>
    hrClient.put(`/leave-types/${id}`, payload).then((r) => r.data),
  allocateLeaveBalances: (payload) =>
    hrClient.post("/leave-balances/allocate", payload).then((r) => r.data),
  getLeaveBalances: (params) =>
    hrClient
      .get("/leave-balances", { params: cleanParams(params) })
      .then((r) => r.data),
  applyLeave: (payloadOrFormData) => {
    const isFormData = payloadOrFormData instanceof FormData;
    return hrClient
      .post("/leaves/apply", payloadOrFormData, {
        headers: isFormData
          ? { "Content-Type": "multipart/form-data" }
          : { "Content-Type": "application/json" },
      })
      .then((r) => r.data);
  },
  reviewLeave: (id, payload) =>
    hrClient.patch(`/leaves/${id}/review`, payload).then((r) => r.data),
  cancelLeave: (id, payload) =>
    hrClient.patch(`/leaves/${id}/cancel`, payload).then((r) => r.data),
  getLeaves: (params) =>
    hrClient.get("/leaves", { params: cleanParams(params) }).then((r) => r.data),

  // Module 6: Holiday Management
  getHolidays: (params) =>
    hrClient
      .get("/holidays", { params: cleanParams(params) })
      .then((r) => r.data),
  createHoliday: (payload) =>
    hrClient.post("/holidays", payload).then((r) => r.data),
  updateHoliday: (id, payload) =>
    hrClient.put(`/holidays/${id}`, payload).then((r) => r.data),
  deleteHoliday: (id) =>
    hrClient.delete(`/holidays/${id}`).then((r) => r.data),

  // Module 7: Overtime Management
  requestOvertime: (payload) =>
    hrClient.post("/overtime/request", payload).then((r) => r.data),
  reviewOvertime: (id, payload) =>
    hrClient.patch(`/overtime/${id}/review`, payload).then((r) => r.data),
  getOvertime: (params) =>
    hrClient
      .get("/overtime", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 8: Salary Structure
  assignSalary: (userId, payload) =>
    hrClient.post(`/salaries/${userId}`, payload).then((r) => r.data),
  getCurrentSalary: (userId) =>
    hrClient.get(`/salaries/${userId}/current`).then((r) => r.data),
  getSalaryHistory: (userId) =>
    hrClient.get(`/salaries/${userId}/history`).then((r) => r.data),
  getSalaries: (params) =>
    hrClient
      .get("/salaries", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 9: Monthly Payroll
  generatePayroll: (payload) =>
    hrClient.post("/payroll/generate", payload).then((r) => r.data),
  getPayrollRuns: (params) =>
    hrClient
      .get("/payroll", { params: cleanParams(params) })
      .then((r) => r.data),
  getPayrollById: (payrollId) =>
    hrClient.get(`/payroll/${payrollId}`).then((r) => r.data),
  updatePayrollDetail: (detailId, payload) =>
    hrClient.put(`/payroll/detail/${detailId}`, payload).then((r) => r.data),
  approvePayroll: (payrollId) =>
    hrClient.post(`/payroll/${payrollId}/approve`).then((r) => r.data),
  adjustPayrollDetail: (detailId, payload) =>
    hrClient
      .post(`/payroll/detail/${detailId}/adjustment`, payload)
      .then((r) => r.data),

  // Module 10: Payslips
  generatePayslips: (payrollId) =>
    hrClient.post(`/payslips/generate/${payrollId}`).then((r) => r.data),
  getPayslips: (params) =>
    hrClient
      .get("/payslips", { params: cleanParams(params) })
      .then((r) => r.data),
  getPayslipById: (payslipId) =>
    hrClient.get(`/payslips/${payslipId}`).then((r) => r.data),
  downloadPayslipPdf: (payslipId) =>
    hrClient
      .get(`/payslips/${payslipId}/pdf`, { responseType: "blob" })
      .then((r) => r.data),

  // Module 11: Salary Payments
  recordPayment: (payload) =>
    hrClient.post("/payments", payload).then((r) => r.data),
  getPayments: (params) =>
    hrClient
      .get("/payments", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 12: Advance Salary
  requestAdvance: (payload) =>
    hrClient.post("/advances", payload).then((r) => r.data),
  reviewAdvance: (id, payload) =>
    hrClient.patch(`/advances/${id}/review`, payload).then((r) => r.data),
  getAdvances: (params) =>
    hrClient
      .get("/advances", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 13: Reports & Audit Logs
  getReport: (type, params, asBlob = false) =>
    hrClient
      .get(`/reports/${type}`, {
        params: cleanParams(params),
        responseType: asBlob ? "blob" : "json",
      })
      .then((r) => r.data),
  getAuditLogs: (params) =>
    hrClient
      .get("/audit-logs", { params: cleanParams(params) })
      .then((r) => r.data),

  // Module 14: HR Settings
  getSettings: () => hrClient.get("/settings").then((r) => r.data),
  updateSettings: (payload) =>
    hrClient.put("/settings", payload).then((r) => r.data),
};
