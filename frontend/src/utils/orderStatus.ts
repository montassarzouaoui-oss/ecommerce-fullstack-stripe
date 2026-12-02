import type { DeliveryStep, OrderStatus } from '../types';

export const DELIVERY_LABELS: Record<DeliveryStep, string> = {
  preparing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'En attente',
  confirmed: 'À payer à la livraison',
  paid: 'Payée',
  failed: 'Paiement échoué',
  cancelled: 'Annulée',
};

/** The words for where an order stands: its delivery step once it has one. */
export function orderStateLabel(status: OrderStatus, delivery?: DeliveryStep): string {
  const moving = status === 'paid' || status === 'confirmed';
  return moving && delivery ? DELIVERY_LABELS[delivery] : ORDER_STATUS_LABELS[status];
}
