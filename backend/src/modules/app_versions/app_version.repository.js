import { query as dbQuery } from '../../core/db.js';

export const appVersionRepository = {
  async findLatest() {
    const result = await dbQuery(
      'SELECT id, version_code, latest_version, apk_url, is_force_update, changelog FROM app_versions ORDER BY updated_at DESC LIMIT 1'
    );
    return result.rows[0] || null;
  },
};
