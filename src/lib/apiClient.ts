import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from './authStore';
import type { ApiResponse } from '@/types/api';
import { reportError } from '@/lib/monitoring';
import type { TokenResponse } from '@/types/auth';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Dedupe concurrent refreshes: if five requests 401 at once, only one /auth/refresh call goes out
// and the rest wait on the same promise instead of racing each other into token rotation.
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }
  const response = await axios.post<ApiResponse<TokenResponse>>(
    `${apiClient.defaults.baseURL}/auth/refresh`,
    { refreshToken },
  );
  const tokens = response.data.data;
  if (!tokens) {
    throw new Error('Refresh response had no token payload');
  }
  useAuthStore.getState().setSession({
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    role: tokens.role,
  });
  return tokens.accessToken;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    // The backend stamps every response with an X-Request-Id (see common.trace.TraceIdFilter) and
    // echoes the same id into the JSON error body - logging it here means a bug report can quote
    // one id that's simultaneously in the browser console, the network tab, and grep-able across
    // every backend log line for that request, instead of trying to correlate a timestamp by hand.
    const traceId = error.response?.headers?.['x-request-id'];
    if (traceId) {
      console.error(`[API ${error.response?.status ?? '?'}] ${originalRequest?.url ?? ''} - trace ${traceId}`);
    }
    // Server faults go to crash reporting (no-op unless VITE_SENTRY_DSN is set), tagged with the
    // same request id so the report links straight to the backend log lines.
    const status = error.response?.status;
    if (status !== undefined && status >= 500) {
      const path = (originalRequest?.url ?? '').split('?')[0];
      reportError(new Error(`API ${status} ${originalRequest?.method?.toUpperCase() ?? ''} ${path}`), {
        requestId: typeof traceId === 'string' ? traceId : undefined,
      });
    }

    // A 401 from the login call itself means wrong credentials, not an expired session - attempting
    // a refresh here fails immediately (no refresh token exists yet) and used to fall into the
    // catch below, which redirected to /login via a hard page reload. That reload wiped the form
    // and the error message before either could render, so a wrong password looked like the click
    // silently did nothing (QA BUG-03).
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/login') || originalRequest?.url?.includes('/auth/refresh');
    if (error.response?.status === 401 && originalRequest && !originalRequest._retried && !isAuthEndpoint) {
      originalRequest._retried = true;
      try {
        refreshPromise ??= refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
        const newAccessToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch {
        useAuthStore.getState().clearSession();
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  },
);

export function unwrap<T>(response: { data: ApiResponse<T> }): T {
  if (!response.data.success) {
    throw new Error(response.data.error?.message ?? 'Request failed');
  }
  // Void endpoints (DELETE/terminate/retire) legitimately succeed with data: null.
  return response.data.data as T;
}
