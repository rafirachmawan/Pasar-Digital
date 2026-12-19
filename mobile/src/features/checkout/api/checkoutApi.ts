import { apiGet, apiPost } from '../../../core/network/apiClient';
import { ProductItem } from '../../home/api/homeTypes';

export interface OrderModel {
  id: string;
  product_id: string;
  store_id: string;
  amount: number;
  platform_fee: number;
  gateway_fee?: number;
  checkout_group_id?: string;
  payment_method: 'QRIS' | 'VA' | string;
  bank_code?: string | null;
  status: 'PENDING' | 'PAID' | string;
  payment_url: string | null;
  va_number: string | null;
  qris_string: string | null;
  qr_image_url?: string | null;
}

export interface CreateOrderResponse {
  order: OrderModel;
  product: ProductItem;
  orders?: OrderModel[];
  products?: ProductItem[];
  checkout_group_id?: string;
  gateway_fee?: number;
  total_amount?: number;
  qr_image_url?: string | null;
  is_midtrans_live?: boolean;
}

export interface GroupCheckoutResponse {
  checkout_group_id: string;
  subtotal: number;
  gateway_fee: number;
  total_amount: number;
  payment_method: 'QRIS' | 'VA';
  bank_code: string | null;
  va_number: string | null;
  qris_string: string | null;
  qr_image_url: string | null;
  is_midtrans_live: boolean;
  orders: OrderModel[];
  products: ProductItem[];
}

export const checkoutApi = {
  createGroupCheckout: (payload: {
    product_ids: string[];
    payment_method: 'QRIS' | 'VA';
    bank_code?: 'bca' | 'bni' | 'bri';
    affiliate_code?: string;
  }) => apiPost<GroupCheckoutResponse>('/orders/checkout', payload),

  createOrder: (payload: { product_id: string; payment_method: 'QRIS' | 'VA' }) =>
    apiPost<CreateOrderResponse>('/orders', payload),

  getOrder: (orderId: string) =>
    apiGet<CreateOrderResponse>(`/orders/${orderId}`),

  checkGroupStatus: (groupId: string) =>
    apiGet<{ status: string; orders: OrderModel[] }>(
      `/orders/group/${groupId}/status`
    ),

  simulatePay: (orderIdOrGroupId: string) =>
    apiPost<{ order: OrderModel; orders?: OrderModel[]; entitlement_granted: boolean }>(
      `/orders/${orderIdOrGroupId}/simulate-pay`
    ),
};
