// Shapes database documents into API responses.
const { CURRENCY } = require('./constants');

function presentProduct(product) {
  return {
    id: String(product._id),
    name: product.name,
    slug: product.slug,
    description: product.description,
    brand: product.brand ?? '',
    reference: product.reference ?? '',
    specs: (product.specs ?? []).map(({ name, value }) => ({ name, value })),
    price: product.price,
    // Absent unless it is a real reduction.
    oldPrice: product.oldPrice > product.price ? product.oldPrice : undefined,
    newArrival: Boolean(product.newArrival),
    category: product.category,
    stock: product.stock,
    incoming: Boolean(product.incoming) && product.stock === 0,
    imageUrl: product.imageUrl,
  };
}

/** Expects items.product to be populated. Amounts use current product prices. */
function presentCart(cart) {
  const items = cart.items
    // A product deleted from the catalog is no longer shown.
    .filter((item) => item.product)
    .map((item) => ({
      product: presentProduct(item.product),
      quantity: item.quantity,
      priceAtAdd: item.priceAtAdd,
      lineTotal: item.product.price * item.quantity,
    }));

  return {
    cartId: cart.cartId,
    items,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    total: items.reduce((total, item) => total + item.lineTotal, 0),
    currency: CURRENCY,
    expiresAt: cart.expiresAt,
  };
}

/** Public view: internal identifiers (cart, PaymentIntent) are left out. */
function presentOrder(order, { withCustomer = false } = {}) {
  return {
    // Personal data: only for someone who proved the order is theirs.
    customer: withCustomer ? order.customer : undefined,
    // The codes are as good as money: the owner alone sees them.
    codes: withCustomer ? order.codes?.map(({ name, code }) => ({ name, code })) : undefined,
    id: String(order._id),
    number: order.number,
    status: order.status,
    paymentMethod: order.paymentMethod ?? 'card',
    delivery: order.delivery,
    paidAt: order.paidAt,
    preparingAt: order.preparingAt,
    shippedAt: order.shippedAt,
    deliveredAt: order.deliveredAt,
    items: order.items.map((item) => ({
      productId: String(item.product),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      lineTotal: item.price * item.quantity,
    })),
    totalAmount: order.totalAmount,
    currency: order.currency,
    charge: order.charge
      ? { amount: order.charge.amount, currency: order.charge.currency }
      : undefined,
    createdAt: order.createdAt,
  };
}

/** Never includes the password hash or other internal fields. */
function presentUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

module.exports = { presentProduct, presentCart, presentOrder, presentUser };
