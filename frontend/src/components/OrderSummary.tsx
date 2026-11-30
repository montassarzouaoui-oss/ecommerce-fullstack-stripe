import type { Order, OrderStatus } from '../types';
import { formatPrice } from '../utils/format';
import styles from './OrderSummary.module.css';

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'En attente',
  paid: 'Payée',
  failed: 'Paiement échoué',
  cancelled: 'Annulée',
};

export default function OrderSummary({ order }: { order: Order }) {
  return (
    <section aria-labelledby="order">
      <h2 id="order">Votre commande</h2>
      <p>
        Référence : <code>{order.id}</code>
        <br />
        Statut : <strong>{STATUS_LABELS[order.status]}</strong>
      </p>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Produit</th>
            <th scope="col">Quantité</th>
            <th scope="col">Montant</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <tr key={item.productId}>
              <td>{item.name}</td>
              <td>{item.quantity}</td>
              <td>{formatPrice(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              Total
            </th>
            <td>
              <strong>{formatPrice(order.totalAmount)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}
