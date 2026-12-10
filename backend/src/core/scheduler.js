import { query } from './db.js';

/**
 * Marks expired ACTIVE priority subscriptions as EXPIRED.
 */
export async function expirePrioritySubscriptions() {
  const res = await query(
    "UPDATE priority_subscriptions SET status = 'EXPIRED' WHERE status = 'ACTIVE' AND end_date <= NOW()"
  );
  if (res.rowCount > 0) {
    console.log(`[SCHEDULER] ${res.rowCount} promosi prioritas kedaluwarsa dinonaktifkan.`);
  }
}

export function startSchedulers() {
  expirePrioritySubscriptions().catch((err) =>
    console.error('[SCHEDULER ERROR]', err)
  );
  const oneHourMs = 60 * 60 * 1000;
  const timer = setInterval(() => {
    expirePrioritySubscriptions().catch((err) =>
      console.error('[SCHEDULER ERROR]', err)
    );
  }, oneHourMs);
  timer.unref();
}
