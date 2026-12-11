import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { authService, ServiceError } from './auth.service.js';

function handleServiceError(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerAuthRoutes(router) {
  router.post('/api/auth/login', async ({ body, res }) => {
    try {
      const session = await authService.loginWithPassword(body.email, body.password);
      sendSuccess(res, 200, 'Login berhasil', session);
    } catch (err) {
      handleServiceError(res, err);
    }
  });

  router.post('/api/auth/register', async ({ body, res }) => {
    try {
      const session = await authService.registerWithPassword(body);
      sendSuccess(res, 201, 'Pendaftaran berhasil', session);
    } catch (err) {
      handleServiceError(res, err);
    }
  });

  router.post('/api/auth/google', async ({ body, res }) => {
    try {
      const session = await authService.loginWithGoogle(body);
      sendSuccess(res, 200, 'Login Google berhasil', session);
    } catch (err) {
      handleServiceError(res, err);
    }
  });

  router.get('/api/auth/me', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    const profile = await authService.getProfile(user);
    sendSuccess(res, 200, 'Profil pengguna berhasil diambil', profile);
  });
}
