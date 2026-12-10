/**
 * Uniform API response helpers matching aturan.md Section 5.
 */

export function sendSuccess(res, statusCode, message, data = null) {
  const payload = {
    success: true,
    message,
    data,
  };
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload));
}

export function sendError(res, statusCode, message, errorCode = 'INTERNAL_ERROR') {
  const payload = {
    success: false,
    message,
    error_code: errorCode,
  };
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload));
}
