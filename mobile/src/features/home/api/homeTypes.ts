export interface PriorityBanner {
  id: string;
  store_id: string;
  store_name: string;
  title: string;
  banner_url: string;
  target_product_id: string | null;
}

export interface CategoryItem {
  id: string;
  name: string;
}

export interface ProductItem {
  id: string;
  store_id: string;
  store_name: string;
  store_logo: string | null;
  category_id: string;
  title: string;
  description: string;
  price: number;
  original_price?: number | null;
  file_format: string;
  file_size_mb: number;
  preview_urls: string[];
  is_active?: boolean;
  affiliate_enabled?: boolean;
  affiliate_commission_pct?: number;
  story_content?: string | null;
  has_story?: boolean;
  sold_count?: number;
  rating_avg?: number | null;
  review_count?: number;
}

export interface HomeFeed {
  banners: PriorityBanner[];
  categories: CategoryItem[];
  products: ProductItem[];
  pagination?: {
    limit: number;
    offset: number;
    has_more: boolean;
  };
}
