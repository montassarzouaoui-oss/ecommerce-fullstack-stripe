import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import OrderSummary from '../components/OrderSummary';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useCart } from '../hooks/useCart';
import { useOrderPolling } from '../hooks/useOrderPolling';
import styles from './ConfirmationPage.module.css';

export default function ConfirmationPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  // Added by Stripe to the return URL. Only a hint: the order status is what counts.
  const expectSuccess = params.get('redirect_status') === 'succeeded';
  const { order, error, notFound, gaveUp, waiting, restart } = useOrderPolling(id, expectSuccess);
  const { refresh } = useCart();

  const isPaid = order?.status === 'paid';

  // The server empties the cart once the order is paid: show that in the header.
  useEffect(() => {
    if (isPaid) void refresh();
  }, [isPaid, refresh]);

  return (
    <>
      <h1>Confirmation de commande</h1>

      {notFound && <EmptyState title="Cette commande n’existe pas." />}

      {waiting && <Loading label="Paiement en cours de confirmation…" />}

      {gaveUp && (
        <EmptyState
          title={
            error
              ? errorMessage(error)
              : 'La confirmation prend plus de temps que prévu. Aucun nouveau paiement n’est nécessaire pour le moment.'
          }
        >
          <button type="button" className="button" onClick={restart}>
            Vérifier à nouveau
          </button>
        </EmptyState>
      )}

      {!waiting && !gaveUp && isPaid && (
        <p role="status" className={styles.success}>
          Paiement confirmé. Merci pour votre commande !
        </p>
      )}

      {!waiting && order?.status === 'failed' && !gaveUp && (
        <>
          <ErrorMessage message="Le paiement a échoué. Votre panier est conservé." />
          <Link to="/checkout" className="button primary">
            Réessayer le paiement
          </Link>
        </>
      )}

      {order?.status === 'cancelled' && (
        <EmptyState title="Cette commande a été annulée.">
          <Link to="/cart">Revenir au panier</Link>
        </EmptyState>
      )}

      {order && <OrderSummary order={order} />}

      <p>
        <Link to="/">Retour au catalogue</Link>
      </p>
    </>
  );
}
