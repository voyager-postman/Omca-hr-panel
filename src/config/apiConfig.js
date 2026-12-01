export const baseurl = "https://mobappssolutiondevelopment.com/omca_crm/api/";
export const IMAGE_BASE_URL = "https://mobappssolutiondevelopment.com/omca_crm/";

const rawBase =
  process.env.REACT_APP_API_BASE_URL || baseurl;

export const API_BASE_URL = rawBase.replace(/\/+$/, "");
export const HR_BASE_URL = `${API_BASE_URL}/hr`;

export const AVAILABLE_PERMISSION_KEYS = [
  "canViewHR",
  "canManageStaffHR",
  "canManageShifts",
  "canManageAttendance",
  "canApproveAttendance",
  "canManageLeaves",
  "canApproveLeaves",
  "canManageHolidays",
  "canManageOvertime",
  "canManageSalary",
  "canProcessPayroll",
  "canApprovePayroll",
  "canManagePayments",
  "canManageAdvances",
  "canViewHRReports",
  "canManageHRSettings",
];

export const getApiErrorMessage = (error, fallback = "Something went wrong") => {
  if (!error) return fallback;
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    fallback
  );
};
