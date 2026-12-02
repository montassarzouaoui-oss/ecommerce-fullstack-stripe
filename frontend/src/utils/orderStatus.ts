import type { DeliveryStep, OrderStatus } from '../types';

export const DELIVERY_LABELS: Record<DeliveryStep, string> = {
  preparing: 'En préparation',
  shipped: 'Expédiée',
  delivered: 'Livrée',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'En attente',
  paid: 'Payée',
  failed: 'Paiement échoué',
  cancelled: 'Annulée',
};
