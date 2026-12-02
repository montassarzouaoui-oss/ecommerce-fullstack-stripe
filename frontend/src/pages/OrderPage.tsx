import { Link, useParams } from 'react-router-dom';
import { errorMessage, isNotFound } from '../api/errors';
import { getOrder } from '../api/orders';
import Icon from '../components/Icon';
import OrderCodes from '../components/OrderCodes';
import OrderSummary from '../components/OrderSummary';
import OrderTimeline from '../components/OrderTimeline';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { readCartId } from '../utils/cartStorage';
import styles from './OrderPage.module.css';

/** One order and where it stands, opened from "Mes commandes". */
export default function OrderPage() {
  const { id = '' } = useParams();
  const {
    data: order,
    error,
    loading,
    reload,
  } = useApiData(`order|${id}`, () => getOrder(id, readCartId() ?? undefined));

  return (
    <>
      <Link to="/orders" className={`button subtle ${styles.back}`}>
        <Icon name="back" size={16} />
        Mes commandes
      </Link>
      <div className="page-header">
        <h1>Suivi de commande</h1>
      </div>

      {loading && <Loading label="Chargement de la commande…" />}
      {isNotFound(error) && <EmptyState title="Cette commande n’existe pas." />}
      {!!error && !isNotFound(error) && (
        <ErrorMessage message={errorMessage(error)} onRetry={reload} />
      )}

      {order && (
        <>
          <section className={`card ${styles.tracking}`} aria-label="État de la commande">
            <div className={styles.heading}>
              {order.number && <h2>{order.number}</h2>}
              <StatusBadge status={order.status} delivery={order.delivery} />
              <button type="button" className="button subtle" onClick={reload}>
                Actualiser
              </button>
            </div>
            <OrderTimeline order={order} />
          </section>
          <OrderCodes order={order} />
          <OrderSummary order={order} />
        </>
      )}
    </>
  );
}
