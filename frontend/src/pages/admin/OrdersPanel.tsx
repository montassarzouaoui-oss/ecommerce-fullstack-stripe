import { useState } from 'react';
import { advanceOrder, cancelOrder, listAdminOrders } from '../../api/admin';
import { errorMessage } from '../../api/errors';
import Dropdown from '../../components/Dropdown';
import { useApiData } from '../../hooks/useApiData';
import { useToast } from '../../hooks/useToast';
import type { AdminOrder, OrderStatus } from '../../types';
import { DELIVERY_LABELS, ORDER_STATUS_LABELS } from '../../utils/orderStatus';
import { Loaded, OrderTable, Pages } from './shared';
import styles from './Admin.module.css';

// The step that follows each one; a delivered order has none.
const NEXT = { none: 'preparing', preparing: 'shipped', shipped: 'delivered' } as const;

const STATUSES = [
  { value: '', label: 'Tous les états' },
  ...Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

export default function OrdersPanel() {
  const toast = useToast();
  const [query, setQuery] = useState({ page: 1, status: '' });
  const [cancelling, setCancelling] = useState('');
  const { data, error, loading, reload } = useApiData(`orders|${JSON.stringify(query)}`, () =>
    listAdminOrders({
      page: query.page,
      status: (query.status || undefined) as OrderStatus | undefined,
    }),
  );

  async function cancel(order: AdminOrder) {
    try {
      await cancelOrder(order.id);
      toast({ message: 'Commande annulée.' });
    } catch (failure) {
      toast({ message: errorMessage(failure), kind: 'error' });
    }
    setCancelling('');
    reload();
  }

  async function advance(order: AdminOrder) {
    try {
      const advanced = await advanceOrder(order.id);
      toast({ message: `Commande : ${DELIVERY_LABELS[advanced.delivery ?? 'preparing']}.` });
    } catch (failure) {
      toast({ message: errorMessage(failure), kind: 'error' });
    }
    reload();
  }

  /** A paid order moves forward one delivery step at a time. */
  const forward = (order: AdminOrder) => {
    if (order.delivery === 'delivered') return '—';
    const next = DELIVERY_LABELS[NEXT[order.delivery ?? 'none']];
    return (
      <button type="button" className="button" onClick={() => advance(order)}>
        Passer à « {next} »
      </button>
    );
  };

  const cancelButton = (order: AdminOrder) => (
    <button
      type="button"
      className="button"
      aria-label={`Annuler la commande ${order.id.slice(-6).toUpperCase()}`}
      onClick={() => setCancelling(order.id)}
    >
      Annuler
    </button>
  );

  /** Only an unpaid order can be cancelled; payment is confirmed by Stripe alone. */
  const actions = (order: AdminOrder) => {
    if (order.status === 'paid') return forward(order);
    if (order.status === 'cancelled') return '—';
    // A cash order moves forward while unpaid, and can still be cancelled.
    if (order.status === 'confirmed' && cancelling !== order.id) {
      return (
        <div className={styles.actions}>
          {forward(order)}
          {cancelButton(order)}
        </div>
      );
    }
    if (cancelling !== order.id) return cancelButton(order);
    return (
      <div className={styles.actions}>
        <button type="button" className={`button ${styles.danger}`} onClick={() => cancel(order)}>
          Confirmer
        </button>
        <button type="button" className="button" onClick={() => setCancelling('')}>
          Garder
        </button>
      </div>
    );
  };

  return (
    <>
      <div className={styles.title}>
        <h1>Commandes</h1>
        <Dropdown
          aria-label="État"
          variant="inline"
          options={STATUSES}
          value={query.status}
          onChange={(status) => setQuery({ status, page: 1 })}
        />
      </div>
      <p className={styles.note}>
        Une commande par carte ne devient « Payée » que par la confirmation de Stripe. Une commande
        à la livraison le devient quand elle passe à « Livrée ».
      </p>
      <Loaded loading={loading} error={error} reload={reload}>
        {data && (
          <>
            <p className={styles.count}>{data.pagination.total} commande(s)</p>
            <OrderTable orders={data.data} actions={actions} />
            <Pages pagination={data.pagination} onChange={(page) => setQuery({ ...query, page })} />
          </>
        )}
      </Loaded>
    </>
  );
}
