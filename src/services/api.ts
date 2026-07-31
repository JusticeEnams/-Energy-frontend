import axios, { AxiosError } from 'axios';
import { useAuthStore } from '../store/authStore';

export type ApiResponse<T> = {
  success: boolean;
  data: T;
};

export type ApiError = {
  success: false;
  error: {
    message: string;
    details?: {
      fieldErrors?: Record<string, string[] | undefined>;
      formErrors?: string[];
    };
  };
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  },
);

export function getApiError(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error)) {
    if (!error.response) {
      return 'Cannot reach the +Energy API. Make sure the backend is running on port 5000.';
    }
    const apiError = error.response.data?.error;
    const fieldMessage = apiError?.details?.fieldErrors
      ? Object.values(apiError.details.fieldErrors).flat().find(Boolean)
      : undefined;
    return fieldMessage ?? apiError?.message ?? error.message;
  }
  return error instanceof Error ? error.message : 'Unexpected error';
}
