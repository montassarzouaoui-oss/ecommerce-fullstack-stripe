import type { Cart, Order, Paginated, Product } from '../../src/types';

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1',
    name: 'Clavier',
    slug: 'clavier',
    description: 'Un clavier mécanique.',
    brand: '',
    reference: '',
    specs: [],
    price: 49900,
    newArrival: false,
    category: 'peripherals',
    stock: 5,
    incoming: false,
    imageUrl: 'https://img.test/clavier.png',
    ...overrides,
  };
}

/** A cart as the API would return it for these [product, quantity] lines. */
export function makeCart(lines: [Product, number][] = [], cartId = 'cart-1'): Cart {
  const items = lines.map(([product, quantity]) => ({
    product,
    quantity,
    priceAtAdd: product.price,
    lineTotal: product.price * quantity,
  }));

  return {
    cartId,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    total: items.reduce((total, item) => total + item.lineTotal, 0),
    currency: 'tnd',
    expiresAt: '2030-01-01T00:00:00.000Z',
  };
}

export const makePage = <Item = Product>(
  data: Item[],
  page = 1,
  totalPages = 1,
): Paginated<Item> => ({
  data,
  pagination: { page, limit: 12, total: data.length, totalPages },
});

export function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    status: 'pending',
    items: [{ productId: 'p1', name: 'Clavier', price: 49900, quantity: 2, lineTotal: 99800 }],
    totalAmount: 99800,
    currency: 'tnd',
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export const DETAILS = {
  fullName: 'Amina Ben Ali',
  email: 'amina@example.com',
  phone: '+216 20 123 456',
  address: '12 rue des Jasmins',
  city: 'Tunis',
  postalCode: '1002',
  country: 'Tunisie',
};
