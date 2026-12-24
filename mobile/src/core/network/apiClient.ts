import axios, { AxiosError } from 'axios';
import { AppConfig } from '../config/appConfig';
import { AppException } from './AppException';
import { ApiResponse } from './apiResponse';

let currentToken: string | null = null;

export function setApiAuthToken(token: string | null) {
  currentToken = token;
}

export const httpClient = axios.create({
  baseURL: AppConfig.baseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use((config) => {
  if (currentToken) {
    config.headers.Authorization = `Bearer ${currentToken}`;
  }
  if (__DEV__) {
    console.log(
      `[API ->] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`,
      config.params ?? config.data ?? ''
    );
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => {
    if (__DEV__) {
      console.log(
        `[API <-] ${response.status} ${response.config.url}`,
        response.data
      );
    }
    return response;
  },
  (error: AxiosError<{ message?: string; error_code?: string }>) => {
    if (__DEV__) {
      console.log(
        `[API ERR] ${error.response?.status ?? 'NETWORK'} ${error.config?.url}`,
        error.response?.data ?? error.message
      );
    }
    return Promise.reject(mapAxiosError(error));
  }
);

function mapAxiosError(
  error: AxiosError<{ message?: string; error_code?: string }>
): AppException {
  const status = error.response?.status;
  const serverData = error.response?.data;

  if (serverData?.message) {
    return new AppException(
      serverData.message,
      serverData.error_code ?? `HTTP_${status ?? 500}`,
      status
    );
  }

  if (error.code === 'ECONNABORTED') {
    return new AppException(
      'Koneksi ke server timeout. Periksa jaringan Anda.',
      'TIMEOUT',
      status
    );
  }

  if (!error.response) {
    return new AppException(
      'Tidak dapat terhubung ke server. Pastikan Backend aktif.',
      'CONNECTION_ERROR'
    );
  }

  return new AppException(
    `Terjadi kesalahan jaringan (${status ?? 'unknown'}).`,
    'NETWORK_ERROR',
    status
  );
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const res = await httpClient.get<ApiResponse<T>>(path, { params });
  if (!res.data.success) {
    throw new AppException(res.data.message, res.data.error_code);
  }
  return res.data.data;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const res = await httpClient.post<ApiResponse<T>>(path, body);
  if (!res.data.success) {
    throw new AppException(res.data.message, res.data.error_code);
  }
  return res.data.data;
}

export async function apiDelete<T>(path: string, body?: unknown): Promise<T> {
  const res = await httpClient.delete<ApiResponse<T>>(path, { data: body });
  if (!res.data.success) {
    throw new AppException(res.data.message, res.data.error_code);
  }
  return res.data.data;
}
