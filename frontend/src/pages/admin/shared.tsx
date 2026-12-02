// Small pieces used by several panels of the back office.
import type { ReactNode } from 'react';
import { errorMessage } from '../../api/errors';
import { ErrorMessage, Loading } from '../../components/Status';
import StatusBadge from '../../components/StatusBadge';
import type { AdminOrder, Paginated } from '../../types';
import { formatDateTime, formatPrice } from '../../utils/format';
import styles from './Admin.module.css';

interface LoadedProps {
  loading: boolean;
  error: unknown;
  reload: () => void;
  children: ReactNode;
}

/** The loading and error states in front of a panel's content. */
export function Loaded({ loading, error, reload, children }: LoadedProps) {
  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={errorMessage(error)} onRetry={reload} />;
  return children;
}

export function Pages({
  pagination,
  onChange,
}: {
  pagination: Paginated<unknown>['pagination'];
  onChange: (page: number) => void;
}) {
  const { page, totalPages } = pagination;
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className={styles.pages}>
      <button
        type="button"
        className="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Précédent
      </button>
      <span>
        Page {page} sur {totalPages}
      </span>
      <button
        type="button"
        className="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Suivant
      </button>
    </nav>
  );
}

/** Orders as a table; `actions` adds a last column. */
export function OrderTable({
  orders,
  actions,
}: {
  orders: AdminOrder[];
  actions?: (order: AdminOrder) => ReactNode;
}) {
  if (orders.length === 0) return <p className={styles.empty}>Aucune commande.</p>;

  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Commande</th>
            <th scope="col">Client</th>
            <th scope="col">Articles</th>
            <th scope="col">Total</th>
            <th scope="col">État</th>
            {actions && <th scope="col">Action</th>}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <strong>{order.number ?? `#${order.id.slice(-6).toUpperCase()}`}</strong>
                <small>{formatDateTime(order.createdAt)}</small>
              </td>
              <td>
                {order.customer?.name ?? '—'}
                {order.customer && (
                  <small>
                    {order.customer.email} · {order.customer.city}
                  </small>
                )}
              </td>
              <td>
                {order.items.map((item) => (
                  <small key={item.productId}>
                    {item.quantity} × {item.name}
                  </small>
                ))}
              </td>
              <td className={styles.number}>
                {formatPrice(order.totalAmount, order.currency)}
                {order.paymentMethod === 'cod' && <small>Espèces</small>}
              </td>
              <td>
                <StatusBadge status={order.status} delivery={order.delivery} />
              </td>
              {actions && <td>{actions(order)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
