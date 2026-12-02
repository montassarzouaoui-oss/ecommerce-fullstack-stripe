import { Link, useLocation } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listOrders } from '../api/orders';
import CodeList from '../components/CodeList';
import Icon from '../components/Icon';
import OrderTracking from '../components/OrderTracking';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../hooks/useAuth';
import type { Order, User } from '../types';
import { formatPrice } from '../utils/format';
import styles from './OrdersPage.module.css';

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

/** The orders of the signed-in account. */
function OrderList({ user }: { user: User }) {
  const { data, error, loading, reload } = useApiData(
    `orders|user|${user.id}`,
    (): Promise<Order[]> => listOrders(),
  );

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
              {/* Its hit area covers the whole card. */}
              <Link to={`/orders/${order.id}`} className={styles.open}>
                Commande du {date.format(new Date(order.createdAt))}
              </Link>
              <StatusBadge status={order.status} delivery={order.delivery} />
              <strong>{formatPrice(order.totalAmount, order.currency)}</strong>
              <p className={styles.items}>
                {order.number && <strong>{order.number} · </strong>}
                {order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}
              </p>
              {order.codes && order.codes.length > 0 && (
                <div className={styles.codes}>
                  <CodeList codes={order.codes} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** An account lists its orders, each opening its own page; a guest types a number. */
export default function OrdersPage() {
  const { status, config, user } = useAuth();
  // Sent along by the confirmation page.
  const number = (useLocation().state as { number?: string } | null)?.number;

  return (
    <>
      <div className="page-header">
        <h1>Mes commandes</h1>
      </div>
      {status === 'loading' ? (
        <Loading />
      ) : (
        <>
          {user && <OrderList user={user} />}
          {!user && (
            <>
              {config.enabled && (
                <p>
                  Commandé en tant qu’invité ? Saisissez votre numéro de commande. Avec un compte,{' '}
                  <Link to="/login?next=/orders">connectez-vous</Link> pour voir toutes vos
                  commandes.
                </p>
              )}
              <OrderTracking key={number} initial={number} />
            </>
          )}
        </>
      )}
    </>
  );
}
