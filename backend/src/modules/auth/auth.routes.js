import { query } from '../../core/db.js';
import { hashPassword, verifyPassword } from '../../core/password.js';
import { requireAuth, signJwt } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

async function buildAuthPayload(user) {
  const storeRes = await query(
    'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
    [user.id]
  );
  const store = storeRes.rows[0] || null;
  const safeUser = {
    id: user.id,
    google_id: user.google_id,
    email: user.email,
    name: user.name,
    avatar_url: user.avatar_url,
    role: user.role,
    has_store: Boolean(store),
    store_id: store ? store.id : null,
  };
  return {
    token: signJwt(safeUser),
    user: safeUser,
  };
}

export function registerAuthRoutes(router) {
  router.post('/api/auth/login', async ({ body, res }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      sendError(res, 400, 'Email dan kata sandi wajib diisi', 'VALIDATION_ERROR');
      return;
    }

    const userRes = await query(
      'SELECT id, google_id, email, name, avatar_url, password_hash, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );
    const user = userRes.rows[0];
    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      sendError(res, 401, 'Email atau kata sandi salah', 'INVALID_CREDENTIALS');
      return;
    }

    sendSuccess(res, 200, 'Login berhasil', await buildAuthPayload(user));
  });

  router.post('/api/auth/register', async ({ body, res }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');

    if (!email || !email.includes('@') || !name || password.length < 6) {
      sendError(
        res,
        400,
        'Nama, email valid, dan kata sandi (minimal 6 karakter) wajib diisi',
        'VALIDATION_ERROR'
      );
      return;
    }

    const existing = await query(
      'SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );
    if (existing.rows[0]) {
      sendError(res, 400, 'Email sudah terdaftar, silakan login', 'EMAIL_EXISTS');
      return;
    }

    const id = `user_${Date.now()}`;
    const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;
    const passwordHash = hashPassword(password);

    const insertRes = await query(
      `INSERT INTO users (id, google_id, email, name, avatar_url, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6, 'BUYER')
       RETURNING id, google_id, email, name, avatar_url, role`,
      [id, `email-auth-${Date.now()}`, email, name, avatarUrl, passwordHash]
    );

    sendSuccess(res, 201, 'Pendaftaran berhasil', await buildAuthPayload(insertRes.rows[0]));
  });

  router.post('/api/auth/google', async ({ body, res }) => {
    const email = (body.email || 'rafi.buyer@gmail.com').trim().toLowerCase();
    let userRes = await query(
      'SELECT id, google_id, email, name, avatar_url, role FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [email]
    );

    let user = userRes.rows[0];
    if (!user) {
      const id = `user_${Date.now()}`;
      const name = (body.name || email.split('@')[0]).trim();
      const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;
      const insertRes = await query(
        `INSERT INTO users (id, google_id, email, name, avatar_url, role)
         VALUES ($1, $2, $3, $4, $5, 'BUYER')
         RETURNING id, google_id, email, name, avatar_url, role`,
        [id, `google-oauth-${Date.now()}`, email, name, avatarUrl]
      );
      user = insertRes.rows[0];
    }

    sendSuccess(res, 200, 'Login Google berhasil', await buildAuthPayload(user));
  });

  router.get('/api/auth/me', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const storeRes = await query(
      'SELECT id FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const store = storeRes.rows[0] || null;

    sendSuccess(res, 200, 'Profil pengguna berhasil diambil', {
      ...user,
      has_store: Boolean(store),
      store_id: store ? store.id : null,
    });
  });
}
