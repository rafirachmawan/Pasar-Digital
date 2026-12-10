import { query as dbQuery, withTransaction } from '../../core/db.js';
import { requireAuth } from '../../core/auth_middleware.js';
import { sendError, sendSuccess } from '../../core/response.js';

export function registerWalletRoutes(router) {
  router.get('/api/wallet', async ({ req, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const storeRes = await dbQuery(
      'SELECT id, balance, bank_info FROM stores WHERE user_id = $1 LIMIT 1',
      [user.id]
    );
    const store = storeRes.rows[0];
    if (!store) {
      sendError(res, 404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
      return;
    }

    const txRes = await dbQuery(
      `SELECT id, store_id, type, amount, description, status, transfer_proof, created_at
       FROM wallet_transactions
       WHERE store_id = $1
       ORDER BY created_at DESC`,
      [store.id]
    );

    sendSuccess(res, 200, 'Data dompet toko berhasil diambil', {
      balance: store.balance,
      bank_info: store.bank_info,
      min_withdraw: 50000,
      transactions: txRes.rows,
    });
  });

  router.post('/api/wallet/withdraw', async ({ req, body, res }) => {
    const user = await requireAuth(req, res);
    if (!user) return;

    const amount = Number(body.amount || 0);
    if (amount < 50000) {
      sendError(res, 400, 'Minimal penarikan dana adalah Rp50.000', 'MIN_WITHDRAW_NOT_MET');
      return;
    }

    const result = await withTransaction(async (client) => {
      const storeRes = await client.query(
        'SELECT id, bank_info FROM stores WHERE user_id = $1 LIMIT 1',
        [user.id]
      );
      const store = storeRes.rows[0];
      if (!store) return { noStore: true };

      const debitRes = await client.query(
        'UPDATE stores SET balance = balance - $1 WHERE id = $2 AND balance >= $1 RETURNING balance',
        [amount, store.id]
      );
      if (!debitRes.rows[0]) return { insufficient: true };

      const bank = store.bank_info || {};
      const txRes = await client.query(
        `INSERT INTO wallet_transactions (id, store_id, type, amount, description, status)
         VALUES ($1, $2, 'WITHDRAW', $3, $4, 'PENDING_WITHDRAW')
         RETURNING id, store_id, type, amount, description, status, created_at`,
        [
          `wtx_${Date.now()}`,
          store.id,
          amount,
          `Penarikan ke ${bank.bank_name || '-'} (${bank.account_number || '-'})`,
        ]
      );

      return {
        balance: debitRes.rows[0].balance,
        transaction: txRes.rows[0],
      };
    });

    if (result.noStore) {
      sendError(res, 404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
      return;
    }
    if (result.insufficient) {
      sendError(res, 400, 'Saldo aktif toko tidak mencukupi', 'INSUFFICIENT_BALANCE');
      return;
    }

    sendSuccess(res, 201, 'Permintaan tarik dana berhasil diajukan', result);
  });
}
