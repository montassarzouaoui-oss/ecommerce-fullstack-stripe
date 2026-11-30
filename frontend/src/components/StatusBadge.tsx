import type { OrderStatus } from '../types';
import { ORDER_STATUS_LABELS } from '../utils/orderStatus';
import styles from './StatusBadge.module.css';

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`${styles.badge} ${styles[status]}`}>{ORDER_STATUS_LABELS[status]}</span>;
}
