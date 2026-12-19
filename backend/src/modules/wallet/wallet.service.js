import { ServiceError } from '../auth/auth.service.js';
import { walletRepository } from './wallet.repository.js';

const WITHDRAW_FEE_PERCENT = 3;

export const walletService = {
  async getWallet(userId) {
    const store = await walletRepository.findStoreWalletByUserId(userId);
    if (!store) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }

    const transactions = await walletRepository.findTransactionsByStoreId(store.id);
    return {
      balance: store.balance,
      bank_info: store.bank_info,
      min_withdraw: 50000,
      withdraw_fee_percent: WITHDRAW_FEE_PERCENT,
      transactions,
    };
  },

  async withdraw(userId, amountInput) {
    const amount = Number(amountInput || 0);
    if (amount < 50000) {
      throw new ServiceError(
        400,
        'Minimal penarikan dana adalah Rp50.000',
        'MIN_WITHDRAW_NOT_MET'
      );
    }

    const result = await walletRepository.requestWithdrawAtomic(
      userId,
      amount,
      WITHDRAW_FEE_PERCENT
    );
    if (result.noStore) {
      throw new ServiceError(404, 'Anda belum memiliki toko', 'STORE_NOT_FOUND');
    }
    if (result.insufficient) {
      throw new ServiceError(400, 'Saldo aktif toko tidak mencukupi', 'INSUFFICIENT_BALANCE');
    }
    return result;
  },
};
