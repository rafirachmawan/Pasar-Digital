import { query as dbQuery, withTransaction } from '../../core/db.js';

export const walletRepository = {
  async findStoreWalletByUserId(userId) {
    const result = await dbQuery(
      'SELECT id, balance, bank_info FROM stores WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    return result.rows[0] || null;
  },

  async findTransactionsByStoreId(storeId) {
    const result = await dbQuery(
      `SELECT id, store_id, type, amount, fee_amount, net_amount, description, status, transfer_proof, created_at
       FROM wallet_transactions
       WHERE store_id = $1
       ORDER BY created_at DESC`,
      [storeId]
    );
    return result.rows;
  },

  async requestWithdrawAtomic(userId, amount, feePercent = 3) {
    return withTransaction(async (client) => {
      const storeRes = await client.query(
        'SELECT id, bank_info FROM stores WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      const store = storeRes.rows[0];
      if (!store) return { noStore: true };

      const debitRes = await client.query(
        'UPDATE stores SET balance = balance - $1 WHERE id = $2 AND balance >= $1 RETURNING balance',
        [amount, store.id]
      );
      if (!debitRes.rows[0]) return { insufficient: true };

      const feeAmount = Math.round(amount * (feePercent / 100));
      const netAmount = amount - feeAmount;
      const bank = store.bank_info || {};
      const txRes = await client.query(
        `INSERT INTO wallet_transactions (id, store_id, type, amount, fee_amount, net_amount, description, status)
         VALUES ($1, $2, 'WITHDRAW', $3, $4, $5, $6, 'PENDING_WITHDRAW')
         RETURNING id, store_id, type, amount, fee_amount, net_amount, description, status, created_at`,
        [
          `wtx_${Date.now()}`,
          store.id,
          amount,
          feeAmount,
          netAmount,
          `Penarikan ke ${bank.bank_name || '-'} (${bank.account_number || '-'})`,
        ]
      );

      return {
        balance: debitRes.rows[0].balance,
        transaction: txRes.rows[0],
      };
    });
  },
};
