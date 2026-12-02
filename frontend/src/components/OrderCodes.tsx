import type { Order } from '../types';
import styles from './OrderCodes.module.css';

/** The gift card and subscription codes of a paid order; nothing without any. */
export default function OrderCodes({ order }: { order: Order }) {
  if (!order.codes?.length) return null;

  return (
    <section className={`card ${styles.codes}`} aria-label="Vos codes">
      <h2>Vos codes</h2>
      <ul>
        {order.codes.map(({ name, code }) => (
          <li key={code}>
            <span>{name}</span>
            <code>{code}</code>
          </li>
        ))}
      </ul>
      <p>Boutique de démonstration : ces codes ne sont pas valables.</p>
    </section>
  );
}
