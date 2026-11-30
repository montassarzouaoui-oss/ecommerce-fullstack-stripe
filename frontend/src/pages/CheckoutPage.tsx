import { Elements } from '@stripe/react-stripe-js';
import { Link, Navigate } from 'react-router-dom';
import { createPaymentIntent } from '../api/checkout';
import { ApiError, errorMessage } from '../api/errors';
import PaymentForm from '../components/PaymentForm';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { useCart } from '../hooks/useCart';
import type { Cart } from '../types';
import { formatPrice } from '../utils/format';
import { getStripePromise } from '../utils/stripe';
import styles from './CheckoutPage.module.css';

/** The order id of a payment that was already sent for this cart, if that is the error. */
function submittedOrderId(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || error.code !== 'PAYMENT_ALREADY_SUBMITTED') return;
  return (error.details as { orderId?: string } | undefined)?.orderId;
}

function Payment({ cart }: { cart: Cart }) {
  // A new payment session is requested if the content of the cart changes.
  const key = `${cart.cartId}|${cart.itemCount}|${cart.total}`;
  const { data, error, loading, reload } = useApiData(key, () => createPaymentIntent(cart.cartId));

  const orderId = submittedOrderId(error);
  if (orderId) return <Navigate to={`/order/${orderId}/confirmation`} replace />;

  if (loading) return <Loading label="Préparation du paiement…" />;
  if (!data) {
    return (
      <>
        <ErrorMessage message={errorMessage(error)} onRetry={reload} />
        <Link to="/cart">Revenir au panier</Link>
      </>
    );
  }

  return (
    <div className={styles.payment}>
      <section aria-labelledby="summary">
        <h2 id="summary">Récapitulatif</h2>
        <ul>
          {cart.items.map((item) => (
            <li key={item.product.id}>
              {item.quantity} × {item.product.name} : {formatPrice(item.lineTotal)}
            </li>
          ))}
        </ul>
        <p>
          Total à payer : <strong>{formatPrice(data.amount)}</strong>
        </p>
        <Link to="/cart">Modifier le panier</Link>
      </section>

      <section aria-labelledby="card">
        <h2 id="card">Carte bancaire</h2>
        <p className={styles.testMode}>Mode test : aucune somme n’est débitée.</p>
        {/* key: Elements cannot change its clientSecret once mounted. */}
        <Elements
          key={data.clientSecret}
          stripe={getStripePromise()}
          options={{ clientSecret: data.clientSecret, locale: 'fr' }}
        >
          <PaymentForm orderId={data.orderId} amount={data.amount} />
        </Elements>
      </section>
    </div>
  );
}

export default function CheckoutPage() {
  const { cart, status, error, refresh } = useCart();

  let content;
  if (status === 'loading') {
    content = <Loading label="Chargement du panier…" />;
  } else if (status === 'error') {
    content = <ErrorMessage message={error ?? ''} onRetry={() => void refresh()} />;
  } else if (!cart || cart.items.length === 0) {
    content = (
      <EmptyState title="Votre panier est vide.">
        <Link to="/">Parcourir le catalogue</Link>
      </EmptyState>
    );
  } else {
    content = <Payment cart={cart} />;
  }

  return (
    <>
      <h1>Paiement</h1>
      {content}
    </>
  );
}
