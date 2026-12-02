import type { DeliveryStep, OrderStatus } from '../types';
import { orderStateLabel } from '../utils/orderStatus';
import styles from './StatusBadge.module.css';

/** A paid order that moved on shows its delivery step instead of "Payée". */
export default function StatusBadge({
  status,
  delivery,
}: {
  status: OrderStatus;
  delivery?: DeliveryStep;
}) {
  const moving = status === 'paid' || status === 'confirmed';
  const step = moving ? delivery : undefined;

  return (
    <span className={`${styles.badge} ${styles[step ?? status]}`}>
      {orderStateLabel(status, delivery)}
    </span>
  );
}
