// Shapes of the API responses. Amounts are integers: millimes for dinars, cents for euros.

export type Currency = 'tnd' | 'eur';

/** What the card is charged: always euros. */
export interface Charge {
  amount: number;
  currency: 'eur';
}

export type Category =
  'laptops' | 'monitors' | 'peripherals' | 'components' | 'accessories' | 'digital' | 'packs';

export interface Spec {
  name: string;
  value: string;
}

export interface FacetValue {
  value: string;
  count: number;
}

/** What the catalog of a category can be filtered by. */
export interface Facets {
  brands: FacetValue[];
  specs: { name: string; values: FacetValue[] }[];
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  brand: string;
  reference: string;
  specs: Spec[];
  price: number;
  /** Set during a promotion: the price before the reduction. */
  oldPrice?: number;
  newArrival: boolean;
  category: Category;
  stock: number;
  /** Announced and not yet in stock. */
  incoming: boolean;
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
  currency: Currency;
  expiresAt: string;
}

/** "confirmed": to be paid in cash on delivery. */
export type OrderStatus = 'pending' | 'confirmed' | 'paid' | 'failed' | 'cancelled';

export type PaymentMethod = 'card' | 'cod';

/** What follows the payment of an order. */
export type DeliveryStep = 'preparing' | 'shipped' | 'delivered';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

/** Contact and delivery details typed before payment. */
export interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface Order {
  /** Only sent to the owner of the order. */
  customer?: CustomerDetails;
  id: string;
  /** What the customer keeps to follow the order. Absent on the oldest ones. */
  number?: string;
  /** Gift card and subscription codes, sent to the owner only. */
  codes?: { name: string; code: string }[];
  status: OrderStatus;
  paymentMethod?: PaymentMethod;
  delivery?: DeliveryStep;
  paidAt?: string;
  preparingAt?: string;
  shippedAt?: string;
  deliveredAt?: string;
  items: OrderItem[];
  totalAmount: number;
  currency: Currency;
  /** Absent on orders placed before the switch to dinars. */
  charge?: Charge;
  createdAt: string;
}

export interface PaymentSession {
  clientSecret: string;
  orderId: string;
  amount: number;
  currency: Currency;
  charge: Charge;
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

export interface Health {
  status: 'ok' | 'degraded';
  database: string;
  /** Seconds since the server started. */
  uptime: number;
  /** Short commit hash of the deployed code; null outside a deployment. */
  version: string | null;
}

export interface AuthConfig {
  enabled: boolean;
  googleClientId: string | null;
}

export interface AdminProduct extends Omit<Product, 'oldPrice'> {
  oldPrice: number | null;
  trending: boolean;
}

/** What the back office sends to add or change a product. Amounts in millimes. */
export interface ProductInput {
  name: string;
  category: Category;
  brand: string;
  price: number;
  oldPrice: number | null;
  stock: number;
  description: string;
  imageUrl: string;
  newArrival: boolean;
  trending: boolean;
  incoming: boolean;
}

/** A customer's details, partly masked by the API. */
export interface MaskedCustomer {
  name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
}

export interface AdminOrder extends Omit<Order, 'customer'> {
  customer?: MaskedCustomer;
}

export interface AdminOverview {
  products: number;
  soldOut: number;
  lowStock: number;
  customers: number;
  orders: Record<OrderStatus, number>;
  revenue: number;
  currency: Currency;
  recentOrders: AdminOrder[];
  restock: AdminProduct[];
}

export interface AdminCustomer {
  id: string;
  name: string;
  email: string;
  google: boolean;
  orders: number;
  createdAt: string;
}
