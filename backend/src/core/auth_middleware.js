import jwt from 'jsonwebtoken';
import { query } from './db.js';
import { sendError } from './response.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'pasar-digital-dev-jwt-secret-2026';
}

export function signJwt(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

/**
 * Verifies Bearer JWT and resolves the authenticated user from PostgreSQL.
 */
export async function requireAuth(req, res) {
  const authHeader = req.headers['authorization'] || '';
  if (!authHeader.startsWith('Bearer ')) {
    sendError(res, 401, 'Sesi login tidak valid atau telah berakhir', 'UNAUTHORIZED');
    return null;
  }

  const token = authHeader.slice(7).trim();
  let payload;
  try {
    payload = jwt.verify(token, getJwtSecret());
  } catch {
    sendError(res, 401, 'Token tidak valid atau telah kedaluwarsa', 'INVALID_TOKEN');
    return null;
  }

  const result = await query(
    'SELECT id, google_id, email, name, avatar_url, role FROM users WHERE id = $1 LIMIT 1',
    [payload.sub]
  );

  const user = result.rows[0];
  if (!user) {
    sendError(res, 401, 'Pengguna tidak ditemukan', 'UNAUTHORIZED');
    return null;
  }

  return user;
}

/**
 * Enforces Super Admin role (`ADMIN`) on /api/admin/* routes.
 */
export async function requireAdmin(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;

  if (user.role !== 'ADMIN') {
    sendError(res, 403, 'Akses ditolak: khusus Super Admin', 'ADMIN_REQUIRED');
    return null;
  }

  return user;
}
