export interface AuthUser {
  id: string;
  google_id: string;
  email: string;
  name: string;
  avatar_url: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN' | string;
  has_store: boolean;
  store_id: string | null;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}
