
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? ""
    : "http://localhost:5001")
).replace(/\/+$/, "");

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

async function getResponseData(response: Response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new Error("The server returned an invalid response.");
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const getDashboard = (role: Role) =>
    role === "faculty" ? "/faculty-dashboard" : "/dashboard";

  const refreshUser = useCallback(async () => {
    if (!API_URL) {
      console.error("NEXT_PUBLIC_API_URL is not configured.");
      setUser(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${API_URL}/api/auth/me`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: {
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      const data = await getResponseData(response);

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
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (
    email: string,
    password: string,
    role?: Role
  ) => {
    if (!API_URL) {
      throw new Error("The production API URL is not configured.");
    }

    const response = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        password,
        ...(role ? { role } : {}),
      }),
    });

    const data = await getResponseData(response);

    if (!response.ok) {
      throw new Error(data.message || "Login failed.");
    }

    if (!data.user || !["student", "faculty"].includes(data.user.role)) {
      throw new Error("Invalid account role.");
    }

    setUser(data.user);
    setLoading(false);

    router.replace(getDashboard(data.user.role));
  };

  const register = async (formData: RegistrationData) => {
    if (!API_URL) {
      throw new Error("The production API URL is not configured.");
    }

    if (!["student", "faculty"].includes(formData.role)) {
      throw new Error("Please select Student or Faculty.");
    }

    const normalizedEmail = formData.email.trim().toLowerCase();

    const response = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...formData,
        email: normalizedEmail,
        role: formData.role,
        year: formData.role === "student" ? formData.year : undefined,
      }),
    });

    const data = await getResponseData(response);

    if (!response.ok) {
      throw new Error(data.message || "Registration failed.");
    }

    router.replace(
      `/verify-email?email=${encodeURIComponent(
        data.email || normalizedEmail
      )}`
    );
  };

  const logout = async () => {
    try {
      if (API_URL) {
        await fetch(`${API_URL}/api/auth/logout`, {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      setUser(null);
      setLoading(false);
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
        refreshUser,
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
