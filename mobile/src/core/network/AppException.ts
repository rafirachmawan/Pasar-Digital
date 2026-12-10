/**
 * Exception terpusat untuk menerjemahkan error HTTP/network ke pesan ramah pengguna.
 */
export class AppException extends Error {
  readonly errorCode: string;
  readonly statusCode?: number;

  constructor(message: string, errorCode = 'UNKNOWN_ERROR', statusCode?: number) {
    super(message);
    this.name = 'AppException';
    this.errorCode = errorCode;
    this.statusCode = statusCode;
  }
}
