import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface User {
  id: string;
  username: string;
  balance: number;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem("bank_user");
      return stored && stored !== "undefined" ? JSON.parse(stored) : null;
    } catch (e) {
      console.error("Failed to parse stored user", e);
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("bank_token")
  );

  const login = useCallback((newToken: string, newUser: User) => {
    console.log("Logging in user:", newUser);
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem("bank_token", newToken);
    localStorage.setItem("bank_user", JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("bank_token");
    localStorage.removeItem("bank_user");
  }, []);

  const updateUser = useCallback((updatedUser: User) => {
    console.log("Updating user state:", updatedUser);
    if (!updatedUser || !updatedUser.username) {
      console.warn("Attempted to update user with invalid data", updatedUser);
      return;
    }
    setUser(updatedUser);
    localStorage.setItem("bank_user", JSON.stringify(updatedUser));
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, isAuthenticated: !!token, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
