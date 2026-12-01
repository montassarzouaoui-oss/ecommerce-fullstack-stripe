import { Link } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listOrders } from '../api/orders';
import Icon from '../components/Icon';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../hooks/useAuth';
import type { Order, User } from '../types';
import { readCartId } from '../utils/cartStorage';
import { formatPrice } from '../utils/format';
import styles from './OrdersPage.module.css';

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

/** The account's orders when signed in, otherwise those of the guest's cart. */
function OrderList({ user }: { user: User | null }) {
  const cartId = readCartId() ?? undefined;
  const key = user ? `orders|user|${user.id}` : `orders|cart|${cartId}`;
  const { data, error, loading, reload } = useApiData(key, async (): Promise<Order[]> => {
    if (user) return listOrders();
    // A visitor without a cart cannot have orders: nothing to ask.
    return cartId ? listOrders(cartId) : [];
  });

  return (
    <>
      {loading && <Loading label="Chargement des commandes…" />}
      {!!error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}

      {data?.length === 0 && (
        <EmptyState title="Aucune commande pour le moment." icon="orders">
          <Link to="/">Parcourir le catalogue</Link>
        </EmptyState>
      )}

      {data && data.length > 0 && (
        <ul className={styles.list}>
          {data.map((order) => (
            <li key={order.id} className={`card ${styles.order}`}>
              <span className={styles.icon}>
                <Icon name="box" />
              </span>
              <Link to={`/order/${order.id}/confirmation`}>
                Commande du {date.format(new Date(order.createdAt))}
              </Link>
              <StatusBadge status={order.status} />
              <strong>{formatPrice(order.totalAmount, order.currency)}</strong>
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

export default function OrdersPage() {
  const { status, config, user } = useAuth();

  return (
    <>
      <div className="page-header">
        <h1>Mes commandes</h1>
      </div>
      {status === 'loading' ? (
        <Loading />
      ) : (
        <>
          {!user && config.enabled && (
            <p>
              Vous consultez les commandes passées en tant qu’invité.{' '}
              <Link to="/login?next=/orders">Se connecter</Link>
            </p>
          )}
          <OrderList user={user} />
        </>
      )}
    </>
  );
}
