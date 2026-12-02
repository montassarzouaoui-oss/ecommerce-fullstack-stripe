import type { Order } from '../types';
import { formatPrice } from '../utils/format';
import styles from './OrderSummary.module.css';
import { orderStateLabel } from '../utils/orderStatus';

export default function OrderSummary({ order }: { order: Order }) {
  return (
    <section aria-labelledby="order" className={`card ${styles.summary}`}>
      <h2 id="order">Votre commande</h2>
      <p>
        Référence : <code>{order.id}</code>
        <br />
        Statut : <strong>{orderStateLabel(order.status, order.delivery)}</strong>
        <br />
        Paiement :{' '}
        {order.paymentMethod === 'cod' ? 'en espèces à la livraison' : 'par carte bancaire'}
      </p>
      {order.customer && (
        <address className={styles.address}>
          <strong>Livraison :</strong> {order.customer.fullName}, {order.customer.address},{' '}
          {order.customer.postalCode} {order.customer.city}, {order.customer.country}
          <br />
          {order.customer.phone} · {order.customer.email}
        </address>
      )}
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
              <td>{formatPrice(item.lineTotal, order.currency)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              Total
            </th>
            <td>
              <strong>{formatPrice(order.totalAmount, order.currency)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
      {order.charge && (
        <p>Montant débité sur la carte : {formatPrice(order.charge.amount, 'eur')}</p>
      )}
    </section>
  );
}
