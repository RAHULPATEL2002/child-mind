import React, { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const persistUser = (userData) => {
    setUser(userData);
    try {
      if (userData) {
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        localStorage.removeItem('user');
      }
    } catch (err) {
      // ignore localStorage errors
    }
  };

  // 🔹 Load user on app start if token exists
  useEffect(() => {
    const access = localStorage.getItem("access");

    if (!access) {
      setLoading(false);
      return;
    }

    api
      .get("/api/me/")
      .then((res) => {
        persistUser(res.data);
        // ensure api has header set for immediate requests
        const accessToken = localStorage.getItem('access');
        if (accessToken) api.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      })
      .catch(() => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        persistUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // 🔹 LOGIN
  const login = async (email, password) => {
    try {
      const payload = { email: email, password: password };
      const res = await api.post("/api/token/", payload);

      localStorage.setItem("access", res.data.access);
      localStorage.setItem("refresh", res.data.refresh);

      // ensure api header is set
      api.defaults.headers.common.Authorization = `Bearer ${res.data.access}`;

      const me = await api.get("/api/me/");
      persistUser(me.data);

      return { success: true };
    } catch (err) {
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      persistUser(null);

      // Prefer explicit detail from API, fall back to non_field_errors, then to JS Error message
      const message = err.response?.data?.detail || err.response?.data?.non_field_errors?.[0] || err.message || "Login failed";

      return {
        success: false,
        error: String(message),
      };
    }
  };

  // 🔹 REGISTER (unchanged)
  const register = async (userData) => {
    try {
      const payload = {
        email: userData.email,
        password: userData.password,
        first_name: userData.first_name,
        last_name: userData.last_name,
        role: userData.role,
      };

      await api.post("/api/register/", payload);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.response?.data?.error || "Registration failed",
      };
    }
  };

  // 🔹 LOGOUT
  const logout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    persistUser(null);
    window.location.href = "/";
  };

  const updateUser = (userData) => {
    persistUser(userData);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!localStorage.getItem("access"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
