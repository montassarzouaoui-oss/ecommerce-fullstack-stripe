import type { Order } from '../types';
import { formatDateTime } from '../utils/format';
import Icon, { type IconName } from './Icon';
import styles from './OrderTimeline.module.css';

interface Step {
  label: string;
  icon: IconName;
  reached: boolean;
  at?: string;
}

function stepsOf(order: Order): Step[] {
  const placed: Step = {
    label: 'Commande passée',
    icon: 'orders',
    reached: true,
    at: order.createdAt,
  };
  // An order that will not go further shows why, instead of the remaining steps.
  if (order.status === 'failed') {
    return [placed, { label: 'Paiement échoué', icon: 'warning', reached: true }];
  }
  if (order.status === 'cancelled') {
    return [placed, { label: 'Commande annulée', icon: 'close', reached: true }];
  }

  const rank = ['preparing', 'shipped', 'delivered'].indexOf(order.delivery ?? '');
  const paid = order.status === 'paid';
  const payment: Step = {
    label: 'Paiement confirmé',
    icon: 'check',
    reached: paid,
    at: order.paidAt,
  };
  const steps = (first: Step, last: string): Step[] => [
    placed,
    first,
    { label: 'En préparation', icon: 'box', reached: rank >= 0, at: order.preparingAt },
    { label: 'Expédiée', icon: 'truck', reached: rank >= 1, at: order.shippedAt },
    { label: last, icon: 'home', reached: rank >= 2, at: order.deliveredAt },
  ];
  // Cash on delivery: the money changes hands with the parcel, at the last step.
  if (order.paymentMethod === 'cod') {
    return steps({ label: 'Confirmée', icon: 'check', reached: true }, 'Livrée et payée');
  }
  // Delivered without ever being shipped: codes, which have no parcel.
  if (order.delivery === 'delivered' && !order.shippedAt) {
    return [
      placed,
      payment,
      { label: 'Livrée', icon: 'home', reached: true, at: order.deliveredAt },
    ];
  }
  return steps(payment, 'Livrée');
}

/** Where an order stands, from the purchase to the delivery. */
export default function OrderTimeline({ order }: { order: Order }) {
  const steps = stepsOf(order);
  const current = steps.map((step) => step.reached).lastIndexOf(true);
  const stopped = order.status === 'failed' || order.status === 'cancelled';

  return (
    <ol className={styles.timeline} aria-label="Suivi de la commande">
      {steps.map((step, index) => (
        <li
          key={step.label}
          className={[
            step.reached && styles.reached,
            stopped && index === current && styles.stopped,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-current={index === current ? 'step' : undefined}
        >
          <span className={styles.dot}>
            <Icon name={step.icon} size={18} />
          </span>
          <span className={styles.label}>{step.label}</span>
          <small>{step.reached ? step.at && formatDateTime(step.at) : 'À venir'}</small>
        </li>
      ))}
    </ol>
  );
}
