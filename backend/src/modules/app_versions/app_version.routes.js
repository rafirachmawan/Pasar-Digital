import { query } from '../../core/db.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerAppVersionRoutes(router) {
  router.get('/api/app-version', async ({ res }) => {
    const result = await query(
      'SELECT id, version_code, latest_version, apk_url, is_force_update, changelog FROM app_versions ORDER BY updated_at DESC LIMIT 1'
    );
    if (!result.rows[0]) {
      sendError(res, 404, 'Data versi aplikasi belum tersedia', 'NOT_FOUND');
      return;
    }
    sendSuccess(res, 200, 'Versi aplikasi berhasil diambil', result.rows[0]);
  });
}
