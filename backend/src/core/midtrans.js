import crypto from 'node:crypto';

function getMidtransBaseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://api.midtrans.com/v2'
    : 'https://api.sandbox.midtrans.com/v2';
}

function getMidtransSnapUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com/snap/v1/transactions'
    : 'https://app.sandbox.midtrans.com/snap/v1/transactions';
}

function getServerKey() {
  return String(process.env.MIDTRANS_SERVER_KEY || '').trim();
}

export function isMidtransConfigured() {
  return Boolean(getServerKey());
}

/**
 * Menghitung biaya admin Payment Gateway yang dibebankan ke pembeli:
 * - QRIS: 0.7% dibulatkan ke atas
 * - Virtual Account: Rp4.000 flat
 */
export function calculateGatewayFee(subtotal, paymentMethod) {
  const base = Number(subtotal || 0);
  if (base <= 0) return 0;
  if (paymentMethod === 'VA') return 4000;
  return Math.ceil(base * 0.007);
}

/**
 * Memanggil Midtrans Core API (/v2/charge) untuk membuat tagihan QRIS atau VA.
 * Jika MIDTRANS_SERVER_KEY belum diisi di .env, otomatis fallback ke mode simulasi dev.
 */
export async function chargeMidtrans({
  groupId,
  grossAmount,
  paymentMethod,
  bankCode = 'bca',
  customer,
  items,
}) {
  const serverKey = getServerKey();
  if (!serverKey) {
    return {
      isMidtransLive: false,
      vaNumber: paymentMethod === 'VA' ? '8808123456789012' : null,
      qrisString:
        paymentMethod === 'QRIS' ? `000201010212DEMOQRIS${groupId}` : null,
      qrImageUrl: null,
      paymentUrl: `https://pay.example.com/${paymentMethod.toLowerCase()}/${groupId}`,
      bankCode: paymentMethod === 'VA' ? bankCode : null,
    };
  }

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
  const payload = {
    transaction_details: {
      order_id: groupId,
      gross_amount: Math.round(grossAmount),
    },
    customer_details: {
      first_name: customer?.name || 'Pembeli Digimart',
      email: customer?.email || 'buyer@digimart.id',
    },
    item_details: items,
  };

  if (paymentMethod === 'VA') {
    const normalizedBank = ['bca', 'bni', 'bri'].includes(
      String(bankCode).toLowerCase()
    )
      ? String(bankCode).toLowerCase()
      : 'bca';
    payload.payment_type = 'bank_transfer';
    payload.bank_transfer = { bank: normalizedBank };
  } else {
    payload.payment_type = 'qris';
  }

async function createSnapTransaction({
  authHeader,
  basePayload,
  paymentMethod,
  bankCode,
}) {
  const normalizedBank = ['bca', 'bni', 'bri'].includes(
    String(bankCode).toLowerCase()
  )
    ? String(bankCode).toLowerCase()
    : 'bca';

  const snapPayload = {
    ...basePayload,
    enabled_payments:
      paymentMethod === 'VA'
        ? [`${normalizedBank}_va`]
        : ['other_qris', 'gopay'],
  };

  const res = await fetch(getMidtransSnapUrl(), {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(snapPayload),
  });

  const data = await res.json();
  if (!res.ok || !data.redirect_url) {
    throw new Error(
      (Array.isArray(data.error_messages) && data.error_messages[0]) ||
        'Gagal membuat transaksi Snap di Midtrans'
    );
  }

  return {
    isMidtransLive: true,
    vaNumber: null,
    qrisString: null,
    qrImageUrl: null,
    paymentUrl: data.redirect_url,
    bankCode: paymentMethod === 'VA' ? normalizedBank : null,
  };
}

  const res = await fetch(`${getMidtransBaseUrl()}/charge`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok || (data.status_code && !String(data.status_code).startsWith('2'))) {
    const msg = String(data.status_message || '');
    if (
      String(data.status_code) === '402' ||
      msg.toLowerCase().includes('not activated')
    ) {
      return createSnapTransaction({
        authHeader,
        basePayload: {
          transaction_details: payload.transaction_details,
          customer_details: payload.customer_details,
          item_details: payload.item_details,
        },
        paymentMethod,
        bankCode,
      });
    }
    throw new Error(msg || 'Gagal membuat tagihan di Midtrans Sandbox');
  }

  const qrAction = Array.isArray(data.actions)
    ? data.actions.find((a) => a.name === 'generate-qr-code')
    : null;
  const vaNumber =
    data.va_numbers?.[0]?.va_number || data.permata_va_number || null;

  return {
    isMidtransLive: true,
    vaNumber,
    qrisString: data.qr_string || null,
    qrImageUrl: qrAction?.url || null,
    paymentUrl: qrAction?.url || null,
    bankCode: paymentMethod === 'VA' ? bankCode : null,
  };
}

export function verifyMidtransSignature({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
}) {
  const serverKey = getServerKey();
  if (!serverKey) return true; // Izinkan di mode dev lokal tanpa server key
  if (!signatureKey) return false;

  const expected = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');

  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(signatureKey));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function checkMidtransStatus(orderId) {
  const serverKey = getServerKey();
  if (!serverKey) return null;

  const authHeader = `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
  const res = await fetch(`${getMidtransBaseUrl()}/${encodeURIComponent(orderId)}/status`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: authHeader,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

function getIrisBaseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com/iris/api/v1'
    : 'https://app.sandbox.midtrans.com/iris/api/v1';
}

function getIrisApiKey() {
  return String(process.env.MIDTRANS_IRIS_API_KEY || '').trim();
}

export function isMidtransIrisConfigured() {
  return Boolean(getIrisApiKey());
}

/**
 * Mengirim pencairan dana (payout) via Midtrans Iris API jika MIDTRANS_IRIS_API_KEY tersedia.
 * Jika belum dikonfigurasi, otomatis berjalan dalam mode simulasi Midtrans Sandbox.
 */
export async function createMidtransIrisPayout({
  id,
  amount,
  bankName,
  accountNumber,
  accountHolder,
  notes,
}) {
  const irisKey = getIrisApiKey();
  const normalizedBank = String(bankName || 'bca').trim().toLowerCase();

  if (!irisKey) {
    return {
      gatewayProvider:
        process.env.MIDTRANS_IS_PRODUCTION === 'true'
          ? 'MIDTRANS_PAYOUT_SIM'
          : 'MIDTRANS_SANDBOX_SIM',
      gatewayReference: `IRIS-SIM-${id.toUpperCase()}`,
      status: 'COMPLETED',
      rawResponse: {
        mode: 'SANDBOX_SIMULATION',
        note: 'MIDTRANS_IRIS_API_KEY belum diisi di backend/.env; pencairan dicatat dalam mode simulasi Midtrans.',
        bank: normalizedBank,
        amount: Math.round(amount),
      },
    };
  }

  const authHeader = `Basic ${Buffer.from(`${irisKey}:`).toString('base64')}`;
  const res = await fetch(`${getIrisBaseUrl()}/payouts`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: authHeader,
    },
    body: JSON.stringify({
      payouts: [
        {
          beneficiary_name: String(accountHolder).trim(),
          beneficiary_account: String(accountNumber).trim(),
          beneficiary_bank: normalizedBank,
          beneficiary_email: process.env.MIDTRANS_IRIS_EMAIL || 'admin@digimart.id',
          amount: String(Math.round(amount)),
          notes: String(notes || `Penarikan Saldo Aplikasi ${id}`).slice(0, 100),
        },
      ],
    }),
  });

  const data = await res.json();
  const payout = Array.isArray(data?.payouts) ? data.payouts[0] : null;
  if (!res.ok || !payout?.reference_no) {
    const errMsg =
      (Array.isArray(data?.errors) && data.errors[0]) ||
      data?.error_message ||
      'Gagal membuat payout di Midtrans Iris';
    throw new Error(errMsg);
  }

  return {
    gatewayProvider: 'MIDTRANS_IRIS',
    gatewayReference: payout.reference_no,
    status: payout.status === 'completed' ? 'COMPLETED' : 'QUEUED',
    rawResponse: data,
  };
}
