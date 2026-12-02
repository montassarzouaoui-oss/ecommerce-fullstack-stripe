import { Elements } from '@stripe/react-stripe-js';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { createPaymentIntent } from '../api/checkout';
import { ApiError, errorMessage } from '../api/errors';
import CashPayment from '../components/CashPayment';
import DetailsForm from '../components/DetailsForm';
import Icon from '../components/Icon';
import Steps from '../components/Steps';
import PaymentForm from '../components/PaymentForm';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import type { Cart, CustomerDetails, PaymentMethod } from '../types';
import { formatPrice } from '../utils/format';
import { choseGuest, rememberGuest, saveDetails } from '../utils/session';
import { getStripePromise } from '../utils/stripe';
import { stripeAppearance } from '../utils/stripeAppearance';
import styles from './CheckoutPage.module.css';

/** The order id of a payment that was already sent for this cart, if that is the error. */
function submittedOrderId(error: unknown): string | undefined {
  if (!(error instanceof ApiError) || error.code !== 'PAYMENT_ALREADY_SUBMITTED') return;
  return (error.details as { orderId?: string } | undefined)?.orderId;
}

interface PaymentProps {
  cart: Cart;
  details: CustomerDetails;
  onEdit: () => void;
}

/** Asks Stripe for a payment session, then shows its card form. */
function CardPayment({ cart, details, onEdit }: PaymentProps) {
  // A new payment session is requested if the cart or the details change.
  const key = `${cart.cartId}|${cart.itemCount}|${cart.total}|${JSON.stringify(details)}`;
  const { data, error, loading, reload } = useApiData(key, () =>
    createPaymentIntent(cart.cartId, details),
  );

  const orderId = submittedOrderId(error);
  if (orderId) return <Navigate to={`/order/${orderId}/confirmation`} replace />;

  if (loading) return <Loading label="Préparation du paiement…" />;
  if (!data) {
    return (
      <>
        <ErrorMessage message={errorMessage(error)} onRetry={reload} />
        <button type="button" className="button subtle" onClick={onEdit}>
          Modifier mes coordonnées
        </button>
        <Link to="/cart">Revenir au panier</Link>
      </>
    );
  }

  return (
    <>
      <p className={styles.charge}>
        Montant débité sur la carte : <strong>{formatPrice(data.charge.amount, 'eur')}</strong>
        <br />
        Le paiement par carte se fait en euros, au taux fixe de la boutique.
      </p>
      <p className={styles.testMode}>
        <Icon name="info" size={16} />
        Mode test : aucune somme n’est débitée.
      </p>
      {/* key: Elements cannot change its clientSecret once mounted. */}
      <Elements
        key={data.clientSecret}
        stripe={getStripePromise()}
        options={{
          clientSecret: data.clientSecret,
          locale: 'fr',
          appearance: stripeAppearance(),
        }}
      >
        <PaymentForm orderId={data.orderId} amount={data.amount} />
      </Elements>
    </>
  );
}

const METHODS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: 'card', label: 'Carte bancaire', hint: 'Paiement sécurisé par Stripe' },
  { value: 'cod', label: 'Paiement à la livraison', hint: 'En espèces, à la réception' },
];

function Payment({ cart, details, onEdit }: PaymentProps) {
  const [method, setMethod] = useState<PaymentMethod>('card');
  // A code is delivered at once: it cannot be paid later.
  const cashRefused = cart.items.some((item) => item.product.category === 'digital');

  return (
    <div className={styles.payment}>
      <section aria-labelledby="summary" className={`card ${styles.panel}`}>
        <h2 id="summary">Récapitulatif</h2>
        <ul className={styles.lines}>
          {cart.items.map((item) => (
            <li key={item.product.id}>
              {item.quantity} × {item.product.name} : {formatPrice(item.lineTotal)}
            </li>
          ))}
        </ul>
        <p className={styles.amount}>
          Total à payer : <strong>{formatPrice(cart.total)}</strong>
        </p>
        <Link to="/cart">Modifier le panier</Link>

        <h3>Livraison</h3>
        <address className={styles.address}>
          {details.fullName}
          <br />
          {details.address}
          <br />
          {details.postalCode} {details.city}, {details.country}
          <br />
          {details.phone} · {details.email}
        </address>
        <button type="button" className="button" onClick={onEdit}>
          Modifier mes coordonnées
        </button>
      </section>

      <section aria-labelledby="method" className={`card ${styles.panel}`}>
        <h2 id="method">Mode de paiement</h2>
        <div role="radiogroup" aria-labelledby="method" className={styles.methods}>
          {METHODS.map(({ value, label, hint }) => (
            <label key={value}>
              <input
                type="radio"
                name="payment"
                value={value}
                checked={method === value}
                disabled={value === 'cod' && cashRefused}
                onChange={() => setMethod(value)}
              />
              <span>
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </div>
        {cashRefused && (
          <p className={styles.charge}>
            Les cartes cadeaux et abonnements se paient par carte uniquement.
          </p>
        )}
        {method === 'card' ? (
          <CardPayment cart={cart} details={details} onEdit={onEdit} />
        ) : (
          <CashPayment cart={cart} details={details} />
        )}
      </section>
    </div>
  );
}

/** Asked before paying: sign in, or go on without an account. */
function GuestChoice({ onGuest }: { onGuest: () => void }) {
  return (
    <section aria-labelledby="choice" className={`card ${styles.choice}`}>
      <span className={styles.choiceIcon}>
        <Icon name="person" size={28} />
      </span>
      <h2 id="choice">Comment souhaitez-vous commander ?</h2>
      <p>Un compte permet de retrouver vos commandes sur tous vos appareils.</p>
      <Link to="/login?next=/checkout" className="button primary">
        Se connecter ou créer un compte
      </Link>
      <button type="button" className="button" onClick={onGuest}>
        Continuer en tant qu’invité
      </button>
    </section>
  );
}

export default function CheckoutPage() {
  const auth = useAuth();
  const [guest, setGuest] = useState(choseGuest);
  const { cart, status, error, refresh } = useCart();
  // null while the contact and delivery form is being filled in.
  const [details, setDetails] = useState<CustomerDetails | null>(null);

  let content;
  if (status === 'loading') {
    content = <Loading label="Chargement du panier…" />;
  } else if (status === 'error') {
    content = <ErrorMessage message={error ?? ''} onRetry={() => void refresh()} />;
  } else if (!cart || cart.items.length === 0) {
    content = (
      <EmptyState title="Votre panier est vide." icon="cart">
        <Link to="/">Parcourir le catalogue</Link>
      </EmptyState>
    );
  } else if (auth.status === 'loading') {
    content = <Loading />;
  } else if (auth.config.enabled && !auth.user && !guest) {
    content = (
      <GuestChoice
        onGuest={() => {
          rememberGuest();
          setGuest(true);
        }}
      />
    );
  } else if (!details) {
    content = (
      <DetailsForm
        user={auth.user}
        onSubmit={(value) => {
          saveDetails(value);
          setDetails(value);
        }}
      />
    );
  } else {
    content = <Payment cart={cart} details={details} onEdit={() => setDetails(null)} />;
  }

  return (
    <>
      <Steps current={details ? 2 : 1} />
      <div className="page-header">
        <h1>Paiement</h1>
      </div>
      {content}
    </>
  );
}
