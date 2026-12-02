import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import Icon from '../components/Icon';
import OrderNumber from '../components/OrderNumber';
import OrderSummary from '../components/OrderSummary';
import Steps from '../components/Steps';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useCart } from '../hooks/useCart';
import { useOrderPolling } from '../hooks/useOrderPolling';
import { useToast } from '../hooks/useToast';
import styles from './ConfirmationPage.module.css';

export default function ConfirmationPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  // Added by Stripe to the return URL. Only a hint: the order status is what counts.
  const expectSuccess = params.get('redirect_status') === 'succeeded';
  const { order, error, notFound, gaveUp, waiting, restart } = useOrderPolling(id, expectSuccess);
  const { refresh } = useCart();
  const toast = useToast();

  const isPaid = order?.status === 'paid';

  // The server empties the cart once the order is paid: show that in the header.
  useEffect(() => {
    if (!isPaid) return;
    void refresh();
    toast({ message: 'Votre commande est payée.' });
  }, [isPaid, refresh, toast]);

  return (
    <>
      <Steps current={isPaid ? 4 : 3} />
      <div className="page-header">
        <h1>Confirmation de commande</h1>
      </div>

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
          <span className={styles.successIcon}>
            <Icon name="check" size={28} />
          </span>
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

      {order?.codes && order.codes.length > 0 && (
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
      )}

      {order?.number && order.status !== 'cancelled' && <OrderNumber number={order.number} />}

      {order && <OrderSummary order={order} />}

      <Link to="/" className={`button subtle ${styles.back}`}>
        <Icon name="back" size={16} />
        Retour au catalogue
      </Link>
    </>
  );
}
