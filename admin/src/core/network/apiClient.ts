import axios, { AxiosError } from 'axios';
import { AppConfig } from '../config/appConfig';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error_code?: string;
}

export class AdminApiError extends Error {
  readonly errorCode: string;

  constructor(message: string, errorCode = 'API_ERROR') {
    super(message);
    this.name = 'AdminApiError';
    this.errorCode = errorCode;
  }
}

let adminToken: string | null = localStorage.getItem('admin_jwt_token');
let onUnauthorizedHandler: (() => void) | null = null;

export function setOnUnauthorized(handler: (() => void) | null) {
  onUnauthorizedHandler = handler;
}

export function setAdminToken(token: string | null) {
  adminToken = token;
  if (token) {
    localStorage.setItem('admin_jwt_token', token);
  } else {
    localStorage.removeItem('admin_jwt_token');
  }
}

export function getAdminToken(): string | null {
  return adminToken;
}

export const httpClient = axios.create({
  baseURL: AppConfig.baseUrl,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

httpClient.interceptors.request.use((config) => {
  if (adminToken) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; error_code?: string }>) => {
    const status = error.response?.status;
    if (status === 401 && adminToken) {
      setAdminToken(null);
      onUnauthorizedHandler?.();
    }
    const serverMessage = error.response?.data?.message;
    const errorCode = error.response?.data?.error_code ?? 'NETWORK_ERROR';
    if (serverMessage) {
      return Promise.reject(new AdminApiError(serverMessage, errorCode));
    }
    return Promise.reject(
      new AdminApiError(
        'Tidak dapat terhubung ke Backend. Pastikan server berjalan di port 3000.',
        errorCode
      )
    );
  }
);

export async function apiGet<T>(path: string): Promise<T> {
  const res = await httpClient.get<ApiResponse<T>>(path);
  return res.data.data;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const res = await httpClient.post<ApiResponse<T>>(path, body);
  return res.data.data;
}

export async function apiDelete<T>(path: string): Promise<T> {
  const res = await httpClient.delete<ApiResponse<T>>(path);
  return res.data.data;
}
