import { sendError, sendSuccess } from '../../core/response.js';
import { ServiceError } from '../auth/auth.service.js';
import { appVersionService } from './app_version.service.js';

export function registerAppVersionRoutes(router) {
  router.get('/api/app-version', async ({ res }) => {
    try {
      const version = await appVersionService.getLatest();
      sendSuccess(res, 200, 'Versi aplikasi berhasil diambil', version);
    } catch (err) {
      if (err instanceof ServiceError) {
        sendError(res, err.statusCode, err.message, err.errorCode);
        return;
      }
      throw err;
    }
  });
}
