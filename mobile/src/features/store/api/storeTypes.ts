import { ProductItem } from '../../home/api/homeTypes';

export interface BankInfo {
  bank_name: string;
  account_number: string;
  account_holder: string;
}

export interface StoreModel {
  id: string;
  user_id?: string;
  name: string;
  slug: string;
  description: string;
  logo_url: string | null;
  bank_info?: BankInfo;
  balance?: number;
  follower_count?: number;
  is_following?: boolean;
}

export interface StoreSaleItem {
  id: string;
  product_id: string;
  product_title: string;
  file_format: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  paid_at?: string | null;
  buyer_name: string;
  buyer_email: string;
}

export interface SellerDashboardData {
  store: StoreModel;
  total_products: number;
  active_promos: number;
  total_sales?: number;
  sales?: StoreSaleItem[];
  products: ProductItem[];
}

export interface StoreProfileData {
  store: StoreModel;
  products: ProductItem[];
}

export interface OpenStorePayload {
  name: string;
  description: string;
  bank_name: string;
  account_number: string;
  account_holder: string;
}
