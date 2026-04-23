import { createContext, useContext, useState, useEffect } from "react";
import { authAPI } from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session from localStorage on app load
  useEffect(() => {
    const token    = localStorage.getItem("token");
    const username = localStorage.getItem("username");
    const role     = localStorage.getItem("role");
    if (token && username) {
      setUser({ token, username, role });
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    const res  = await authAPI.login({ username, password });
    const data = res.data.data;
    localStorage.setItem("token",    data.token);
    localStorage.setItem("username", data.username);
    localStorage.setItem("role",     data.role);
    setUser({ token: data.token, username: data.username, role: data.role });
    return data;
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  const isAdmin = () => user?.role === "ADMIN";

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
