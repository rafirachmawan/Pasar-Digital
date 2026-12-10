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
}

export interface SellerDashboardData {
  store: StoreModel;
  total_products: number;
  active_promos: number;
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
