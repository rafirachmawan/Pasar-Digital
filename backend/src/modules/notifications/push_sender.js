import { query as dbQuery } from '../../core/db.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Sends a real push notification to all registered Expo Push tokens for a user.
 * Silently fails so it never breaks the main transaction flow.
 */
export async function sendPushToUser(userId, { title, body, data = {} }) {
  try {
    if (!userId || !title) return;
    const res = await dbQuery(
      'SELECT token FROM push_tokens WHERE user_id = $1',
      [userId]
    );
    const tokens = res.rows
      .map((r) => String(r.token || '').trim())
      .filter((t) => t.startsWith('ExponentPushToken[') || t.startsWith('ExpoPushToken['));
    if (tokens.length === 0) return;

    const messages = tokens.map((to) => ({
      to,
      sound: 'default',
      title: String(title).slice(0, 100),
      body: String(body || '').slice(0, 200),
      data,
      priority: 'high',
    }));

    const pushRes = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    if (!pushRes.ok) return;
    const json = await pushRes.json().catch(() => null);
    if (json && Array.isArray(json.data)) {
      for (let i = 0; i < json.data.length; i += 1) {
        if (json.data[i]?.details?.error === 'DeviceNotRegistered') {
          await dbQuery('DELETE FROM push_tokens WHERE token = $1', [tokens[i]]).catch(() => {});
        }
      }
    }
  } catch {
    // Non-fatal: push failure must never interrupt API response
  }
}
