import jwt from 'jsonwebtoken';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { storeService } from './store.service.js';

function getOptionalUserId(req) {
  try {
    const authHeader = req.headers['authorization'] || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    const secret = process.env.JWT_SECRET || 'pasar-digital-dev-jwt-secret-2026';
    const payload = jwt.verify(token, secret);
    return payload?.sub || null;
  } catch {
    return null;
  }
}

function handleErr(res, err) {
  if (err instanceof ServiceError) {
    sendError(res, err.statusCode, err.message, err.errorCode);
    return;
  }
  throw err;
}

export function registerStoreRoutes(router) {
  router.get('/api/stores/me/dashboard', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const data = await storeService.getDashboard(user.id);
      sendSuccess(res, 200, 'Dashboard toko berhasil diambil', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.get('/api/stores/:id', async ({ req, params, res }) => {
    try {
      const viewerId = getOptionalUserId(req);
      const data = await storeService.getPublicProfile(params.id, viewerId);
      sendSuccess(res, 200, 'Profil toko berhasil diambil', data);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/stores/:id/follow', async ({ req, params, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const result = await storeService.toggleFollow(params.id, user.id);
      sendSuccess(
        res,
        200,
        result.following ? 'Berhasil mengikuti toko' : 'Berhenti mengikuti toko',
        result
      );
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/stores', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const newStore = await storeService.createStore(user.id, body);
      sendSuccess(res, 201, 'Toko berhasil dibuat', newStore);
    } catch (err) {
      handleErr(res, err);
    }
  });

  router.post('/api/stores/me/update', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;
    try {
      const updated = await storeService.updateMyStore(user.id, body);
      sendSuccess(res, 200, 'Profil toko berhasil diperbarui', updated);
    } catch (err) {
      handleErr(res, err);
    }
  });
}
