import { Link } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listOrders } from '../api/orders';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { readCartId } from '../utils/cartStorage';
import { formatPrice } from '../utils/format';
import styles from './OrdersPage.module.css';

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

export default function OrdersPage() {
  const cartId = readCartId() ?? undefined;
  const { data, error, loading, reload } = useApiData(`orders|${cartId}`, async () =>
    // A visitor without a cart cannot have orders: nothing to ask.
    cartId ? listOrders(cartId) : [],
  );

  return (
    <>
      <h1>Mes commandes</h1>

      {loading && <Loading label="Chargement des commandes…" />}
      {!!error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}

      {data?.length === 0 && (
        <EmptyState title="Aucune commande pour le moment.">
          <Link to="/">Parcourir le catalogue</Link>
        </EmptyState>
      )}

      {data && data.length > 0 && (
        <ul className={styles.list}>
          {data.map((order) => (
            <li key={order.id} className={styles.order}>
              <Link to={`/order/${order.id}/confirmation`}>
                Commande du {date.format(new Date(order.createdAt))}
              </Link>
              <StatusBadge status={order.status} />
              <strong>{formatPrice(order.totalAmount)}</strong>
              <p className={styles.items}>
                {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
