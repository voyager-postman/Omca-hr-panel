import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { hrApi } from "../utils/hrApi";
import { PERMS_KEY, TOKEN_KEY, USER_KEY, getStoredToken } from "../utils/apiClient";

const HrAuthContext = createContext(null);

export function HrAuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [profile, setProfile] = useState(() => {
    try {
      const raw = localStorage.getItem(PERMS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const refreshPermissions = useCallback(async () => {
    const activeToken = getStoredToken();
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      const res = await hrApi.getMyPermissions();
      const data = res?.data || res;
      setProfile(data);
      localStorage.setItem(PERMS_KEY, JSON.stringify(data));
      return data;
    } catch (err) {
      console.error("Failed to load HR permissions:", err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshPermissions();
    } else {
      setLoading(false);
    }
  }, [token, refreshPermissions]);

  const login = async (credentials) => {
    const res = await hrApi.login(credentials);
    const jwt = res?.token || res?.data?.token;
    if (!jwt) {
      throw new Error(res?.message || "Invalid login response (no token)");
    }
    const userObj = res?.details || res?.data || res?.user || {};
    localStorage.setItem(TOKEN_KEY, jwt);
    localStorage.setItem("token", jwt);
    localStorage.setItem(USER_KEY, JSON.stringify(userObj));
    setToken(jwt);

    const permRes = await hrApi.getMyPermissions();
    const permData = permRes?.data || permRes;
    setProfile(permData);
    localStorage.setItem(PERMS_KEY, JSON.stringify(permData));
    return permData;
  };

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("token");
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(PERMS_KEY);
    setToken(null);
    setProfile(null);
  }, []);

  const hrRole = profile?.hrRole || "Employee";
  const permissions = useMemo(() => profile?.permissions || {}, [profile]);
  const isAdmin = hrRole === "Admin";
  const isHR = hrRole === "HR";
  const isManager = hrRole === "Manager";

  const hasPermission = useCallback(
    (key) => {
      if (!key) return true;
      if (isAdmin) return true;
      return Boolean(permissions?.[key]);
    },
    [isAdmin, permissions]
  );

  const hasAnyPermission = useCallback(
    (keys = []) => {
      if (!keys.length) return true;
      if (isAdmin) return true;
      return keys.some((k) => Boolean(permissions?.[k]));
    },
    [isAdmin, permissions]
  );

  const value = {
    token,
    isAuthenticated: Boolean(token),
    loading,
    profile,
    userId: profile?.userId || profile?._id,
    name: profile?.name || "Staff",
    email: profile?.email || "",
    crmRole: profile?.crmRole || "",
    hrRole,
    hrDetails: profile?.hrDetails || {},
    permissions,
    availablePermissionKeys: profile?.availablePermissionKeys || [],
    isAdmin,
    isHR,
    isManager,
    hasPermission,
    hasAnyPermission,
    login,
    logout,
    refreshPermissions,
  };

  return (
    <HrAuthContext.Provider value={value}>{children}</HrAuthContext.Provider>
  );
}

export function useHrAuth() {
  const ctx = useContext(HrAuthContext);
  if (!ctx) throw new Error("useHrAuth must be used inside HrAuthProvider");
  return ctx;
}
