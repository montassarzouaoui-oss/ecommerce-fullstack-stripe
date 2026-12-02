import type { DeliveryStep, OrderStatus } from '../types';
import { DELIVERY_LABELS, ORDER_STATUS_LABELS } from '../utils/orderStatus';
import styles from './StatusBadge.module.css';

/** A paid order that moved on shows its delivery step instead of "Payée". */
export default function StatusBadge({
  status,
  delivery,
}: {
  status: OrderStatus;
  delivery?: DeliveryStep;
}) {
  const step = status === 'paid' ? delivery : undefined;

  return (
    <span className={`${styles.badge} ${styles[step ?? status]}`}>
      {step ? DELIVERY_LABELS[step] : ORDER_STATUS_LABELS[status]}
    </span>
  );
}
