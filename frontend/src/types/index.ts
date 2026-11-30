// Shapes of the API responses. All amounts are integers in cents.

export type Category = 'laptops' | 'monitors' | 'peripherals' | 'components' | 'accessories';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  category: Category;
  stock: number;
  imageUrl: string;
}

export interface Paginated<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CartItem {
  product: Product;
  quantity: number;
  priceAtAdd: number;
  lineTotal: number;
}

export interface Cart {
  cartId: string;
  items: CartItem[];
  itemCount: number;
  total: number;
  currency: 'eur';
  expiresAt: string;
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  items: OrderItem[];
  totalAmount: number;
  currency: 'eur';
  createdAt: string;
}

export interface PaymentSession {
  clientSecret: string;
  orderId: string;
  amount: number;
  currency: 'eur';
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'admin';
}

export interface AuthSession {
  token: string;
  user: User;
}

export interface AuthConfig {
  enabled: boolean;
  googleClientId: string | null;
}
