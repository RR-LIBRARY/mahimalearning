import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { apiGet, apiPost, apiPatch } from "@/lib/api";

export type AppRole = "admin" | "teacher" | "student";

interface User {
  id: number;
  email: string;
  fullName: string | null;
  mobile?: string | null;
  role: AppRole;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isAdmin: boolean;
  isStudent: boolean;
  isTeacher: boolean;
  login: (email: string, password: string) => Promise<{ error: Error | null }>;
  signup: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>;
  logout: () => Promise<void>;
  refetchUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const userData = await apiGet<User>("/api/auth/user");
      setUser(userData);
    } catch {
      setUser(null);
    }
  }, []);

  const refetchUserData = useCallback(async () => {
    await fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    fetchUser().finally(() => setIsLoading(false));
  }, [fetchUser]);

  const login = async (email: string, password: string) => {
    try {
      const userData = await apiPost<User>("/api/auth/login", {
        email: email.trim(),
        password,
      });
      setUser(userData);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signup = async (email: string, password: string, fullName: string) => {
    try {
      const userData = await apiPost<User>("/api/auth/register", {
        email: email.trim(),
        password,
        fullName,
      });
      setUser(userData);
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const logout = async () => {
    try {
      await apiPost("/api/auth/logout");
    } catch {
    }
    setUser(null);
  };

  const role = user?.role ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        isAdmin: role === "admin",
        isStudent: role === "student",
        isTeacher: role === "teacher",
        login,
        signup,
        logout,
        refetchUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
