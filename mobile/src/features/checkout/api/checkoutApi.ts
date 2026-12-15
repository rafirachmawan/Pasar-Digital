import { apiGet, apiPost } from '../../../core/network/apiClient';
import { ProductItem } from '../../home/api/homeTypes';

export interface OrderModel {
  id: string;
  product_id: string;
  store_id: string;
  amount: number;
  platform_fee: number;
  payment_method: 'QRIS' | 'VA' | string;
  status: 'PENDING' | 'PAID' | string;
  payment_url: string;
  va_number: string | null;
  qris_string: string | null;
}

export interface CreateOrderResponse {
  order: OrderModel;
  product: ProductItem;
}

export const checkoutApi = {
  createOrder: (payload: { product_id: string; payment_method: 'QRIS' | 'VA' }) =>
    apiPost<CreateOrderResponse>('/orders', payload),

  getOrder: (orderId: string) =>
    apiGet<CreateOrderResponse>(`/orders/${orderId}`),

  simulatePay: (orderId: string) =>
    apiPost<{ order: OrderModel; entitlement_granted: boolean }>(
      `/orders/${orderId}/simulate-pay`
    ),
};
