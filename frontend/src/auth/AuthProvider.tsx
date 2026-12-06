import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, requestData, setAccessToken } from "../lib/api";
import type { ApiResponse, User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (credentials: { email?: string; username?: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const currentUser = useQuery({
    queryKey: ["current-user"],
    queryFn: () => requestData(api.get<ApiResponse<User>>("/users/current-user")),
    retry: false,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    const expire = () => queryClient.setQueryData(["current-user"], null);
    window.addEventListener("videotube:auth-expired", expire);
    return () => window.removeEventListener("videotube:auth-expired", expire);
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(() => ({
    user: currentUser.data ?? null,
    loading: currentUser.isPending,
    async login(credentials) {
      const result = await requestData(api.post<ApiResponse<{ user: User; accessToken: string }>>("/users/login", credentials));
      setAccessToken(result.accessToken);
      queryClient.setQueryData(["current-user"], result.user);
      return result.user;
    },
    async logout() {
      try {
        await requestData(api.post<ApiResponse<Record<string, never>>>("/users/logout"));
      } finally {
        setAccessToken(null);
        queryClient.setQueryData(["current-user"], null);
        await queryClient.cancelQueries();
        queryClient.clear();
      }
    },
    async refreshUser() {
      await queryClient.invalidateQueries({ queryKey: ["current-user"] });
    },
  }), [currentUser.data, currentUser.isPending, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

