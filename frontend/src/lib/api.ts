import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { ApiResponse } from "../types";

declare module "axios" {
  export interface AxiosRequestConfig {
    _retry?: boolean;
    skipAuthRefresh?: boolean;
  }
  export interface InternalAxiosRequestConfig {
    _retry?: boolean;
    skipAuthRefresh?: boolean;
  }
}

const baseURL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: baseURL.replace(/\/$/, ""),
  withCredentials: true,
  headers: { Accept: "application/json" },
});

let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiResponse<unknown>>) => {
    const request = error.config;
    const requestUrl = request?.url ?? "";
    const shouldSkip = request?.skipAuthRefresh || /\/users\/(login|register|refresh-token)$/.test(requestUrl);

    if (error.response?.status !== 401 || !request || request._retry || shouldSkip) {
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      if (!refreshInFlight) {
        refreshInFlight = api
          .post<ApiResponse<{ accessToken?: string }>>("/users/refresh-token", {}, { skipAuthRefresh: true })
          .then((response) => response.data.data?.accessToken ?? null)
          .finally(() => { refreshInFlight = null; });
      }
      const nextToken = await refreshInFlight;
      if (!nextToken) throw new Error("Refresh did not return an access token");
      setAccessToken(nextToken);
      request.headers.Authorization = `Bearer ${nextToken}`;
      return api(request);
    } catch (refreshError) {
      setAccessToken(null);
      if (typeof window !== "undefined") window.dispatchEvent(new Event("videotube:auth-expired"));
      return Promise.reject(refreshError);
    }
  },
);

export function apiMessage(error: unknown): string {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.message || error.message || "The request failed. Please try again.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export async function requestData<T>(promise: Promise<{ data: ApiResponse<T> }>): Promise<T> {
  const response = await promise;
  if (!response.data.success) throw new Error(response.data.message || "The request failed.");
  return response.data.data;
}

