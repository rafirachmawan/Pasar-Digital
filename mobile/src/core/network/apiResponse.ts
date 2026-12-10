/**
 * Kontrak response JSON standar dari Backend API sesuai aturan.md.
 */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  error_code?: string;
}
