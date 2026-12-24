import { signJwt } from '../../core/auth_middleware.js';
import { hashPassword, verifyPassword } from '../../core/password.js';
import {
  getSignedDownloadUrl,
  refreshPublicImageUrl,
  uploadObject,
} from '../../core/storage.js';
import { authRepository } from './auth.repository.js';

export class ServiceError extends Error {
  constructor(statusCode, message, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

async function formatSession(user) {
  const storeId = await authRepository.findStoreIdByUserId(user.id);
  const safeUser = {
    id: user.id,
    google_id: user.google_id,
    email: user.email,
    name: user.name,
    avatar_url: user.avatar_url,
    role: user.role,
    has_store: Boolean(storeId),
    store_id: storeId,
  };
  return {
    token: signJwt(safeUser),
    user: safeUser,
  };
}

async function verifyGoogleIdToken(idToken) {
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  if (!res.ok) {
    throw new ServiceError(401, 'Token Google OAuth tidak valid', 'INVALID_GOOGLE_TOKEN');
  }
  const info = await res.json();
  const allowedAudiences = String(process.env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  if (allowedAudiences.length > 0 && !allowedAudiences.includes(info.aud)) {
    throw new ServiceError(401, 'Client ID Google OAuth tidak sesuai', 'INVALID_GOOGLE_AUD');
  }
  return {
    email: String(info.email || '').toLowerCase(),
    name: String(info.name || info.email?.split('@')[0] || 'Pengguna'),
    sub: String(info.sub || ''),
    picture: info.picture ? String(info.picture) : null,
  };
}

async function verifyGoogleAccessToken(accessToken) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new ServiceError(401, 'Access token Google tidak valid', 'INVALID_GOOGLE_TOKEN');
  }
  const info = await res.json();
  return {
    email: String(info.email || '').toLowerCase(),
    name: String(info.name || info.email?.split('@')[0] || 'Pengguna'),
    sub: String(info.sub || ''),
    picture: info.picture ? String(info.picture) : null,
  };
}

export const authService = {
  async loginWithPassword(emailInput, passwordInput) {
    const email = String(emailInput || '').trim().toLowerCase();
    const password = String(passwordInput || '');
    if (!email || !password) {
      throw new ServiceError(400, 'Email dan kata sandi wajib diisi', 'VALIDATION_ERROR');
    }

    const user = await authRepository.findByEmail(email);
    if (!user || !user.password_hash || !verifyPassword(password, user.password_hash)) {
      throw new ServiceError(401, 'Email atau kata sandi salah', 'INVALID_CREDENTIALS');
    }

    return formatSession(user);
  },

  async registerWithPassword({ name: rawName, email: rawEmail, password: rawPass }) {
    const email = String(rawEmail || '').trim().toLowerCase();
    const name = String(rawName || '').trim();
    const password = String(rawPass || '');

    if (!email || !email.includes('@') || !name || password.length < 6) {
      throw new ServiceError(
        400,
        'Nama, email valid, dan kata sandi (minimal 6 karakter) wajib diisi',
        'VALIDATION_ERROR'
      );
    }

    const existing = await authRepository.findByEmail(email);
    if (existing) {
      throw new ServiceError(400, 'Email sudah terdaftar, silakan login', 'EMAIL_EXISTS');
    }

    const user = await authRepository.createUser({
      id: `user_${Date.now()}`,
      googleId: `email-auth-${Date.now()}`,
      email,
      name,
      avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`,
      passwordHash: hashPassword(password),
    });

    return formatSession(user);
  },

  async loginWithGoogle({
    email: rawEmail,
    name: rawName,
    id_token: idToken,
    access_token: accessToken,
  }) {
    let email = String(rawEmail || 'rafi.buyer@gmail.com').trim().toLowerCase();
    let name = String(rawName || email.split('@')[0]).trim();
    let googleId = `google-oauth-${Date.now()}`;
    let avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=2563EB&color=fff`;

    if (idToken) {
      const verified = await verifyGoogleIdToken(idToken);
      email = verified.email;
      name = verified.name;
      googleId = verified.sub || googleId;
      if (verified.picture) avatarUrl = verified.picture;
    } else if (accessToken) {
      const verified = await verifyGoogleAccessToken(accessToken);
      email = verified.email;
      name = verified.name;
      googleId = verified.sub || googleId;
      if (verified.picture) avatarUrl = verified.picture;
    }

    let user = await authRepository.findByEmail(email);
    if (!user) {
      user = await authRepository.createUser({
        id: `user_${Date.now()}`,
        googleId,
        email,
        name,
        avatarUrl,
      });
    }

    return formatSession(user);
  },

  async getProfile(user) {
    const [storeId, avatarUrl] = await Promise.all([
      authRepository.findStoreIdByUserId(user.id),
      refreshPublicImageUrl(user.avatar_url),
    ]);
    return {
      ...user,
      avatar_url: avatarUrl,
      has_store: Boolean(storeId),
      store_id: storeId,
    };
  },

  async updateAvatar(userId, avatarBase64) {
    const cleanB64 = String(avatarBase64 || '')
      .replace(/^data:image\/\w+;base64,/, '')
      .trim();
    if (!cleanB64) {
      throw new ServiceError(400, 'Foto profil wajib dipilih', 'VALIDATION_ERROR');
    }

    const key = `avatars/${userId}_${Date.now()}.jpg`;
    await uploadObject(key, Buffer.from(cleanB64, 'base64'), 'image/jpeg');
    const avatarUrl = await getSignedDownloadUrl(key, 604800);

    const updated = await authRepository.updateAvatarAndSyncStore(userId, avatarUrl);
    if (!updated) {
      throw new ServiceError(404, 'Akun tidak ditemukan', 'USER_NOT_FOUND');
    }
    return this.getProfile(updated);
  },
};
