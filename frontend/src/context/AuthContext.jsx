import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../lib/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const u = localStorage.getItem("aca_user");
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("aca_token"));
  const [loading, setLoading] = useState(false);

  const persist = (t, u) => {
    if (t) localStorage.setItem("aca_token", t);
    if (u) localStorage.setItem("aca_user", JSON.stringify(u));
    setToken(t);
    setUser(u);
  };

  const signup = async (name, email, password) => {
    const { data } = await api.post("/auth/signup", { name, email, password });
    persist(data.token, data.user);
    return data.user;
  };
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    persist(data.token, data.user);
    return data.user;
  };
  const logout = () => {
    localStorage.removeItem("aca_token");
    localStorage.removeItem("aca_user");
    setToken(null);
    setUser(null);
  };
  const refreshProfile = async () => {
    try {
      const { data } = await api.get("/profile");
      persist(token, data);
      return data;
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (token) refreshProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, setLoading, signup, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
