import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getMeApi, loginApi, registerApi } from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem("stockflow_token")));

  const logout = useCallback(() => {
    sessionStorage.removeItem("stockflow_token");
    setUser(null);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("stockflow_token");
    if (!token) return;
    getMeApi()
      .then((res) => setUser(res.data))
      .catch(() => {
        sessionStorage.removeItem("stockflow_token");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("stockflow:unauthorized", onUnauthorized);
    return () => window.removeEventListener("stockflow:unauthorized", onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await loginApi({ email, password });
    sessionStorage.setItem("stockflow_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await registerApi(payload);
    sessionStorage.setItem("stockflow_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const refreshUser = async () => {
    const res = await getMeApi();
    setUser(res.data);
    return res.data;
  };

  const isAdmin = user?.role === "ADMIN";

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
