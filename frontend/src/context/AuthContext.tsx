
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode
} from "react";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Role = "student" | "faculty";

type User = {
  id: string;
  _id?: string;
  name: string;
  email: string;
  university?: string;
  course?: string;
  year?: string;
  role: Role;
  phone?: string;
  profileImage?: string;
};

type RegistrationData = {
  name: string;
  email: string;
  password: string;
  phone?: string;
  university: string;
  course: string;
  year?: string;
  role: Role;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (
    email: string,
    password: string,
    role?: Role
  ) => Promise<void>;
  register: (data: RegistrationData) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const getDashboard = (role: Role) => {
    return role === "faculty"
      ? "/faculty-dashboard"
      : "/dashboard";
  };

  const refreshUser = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        signal: controller.signal
      });

      const data = await response.json();

      if (!response.ok || !data.user) {
        setUser(null);
        return;
      }

      if (!["student", "faculty"].includes(data.user.role)) {
        setUser(null);
        return;
      }

      setUser(data.user);
    } catch (error) {
      console.error("Authentication check failed:", error);
      setUser(null);
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (
    email: string,
    password: string,
    role?: Role
  ) => {
    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password,
        ...(role ? { role } : {})
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed");
    }

    if (!data.user || !["student", "faculty"].includes(data.user.role)) {
      throw new Error("Invalid account role.");
    }

    setUser(data.user);
    router.replace(getDashboard(data.user.role));
  };

  const register = async (formData: RegistrationData) => {
    if (!["student", "faculty"].includes(formData.role)) {
      throw new Error("Please select Student or Faculty.");
    }

    const normalizedEmail = formData.email.trim().toLowerCase();

    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ...formData,
        email: normalizedEmail,
        role: formData.role,
        year: formData.role === "student" ? formData.year : undefined
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed");
    }

    router.replace(
      `/verify-email?email=${encodeURIComponent(
        data.email || normalizedEmail
      )}`
    );
  };

  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include"
      });
    } finally {
      setUser(null);
      router.replace("/login");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refreshUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
