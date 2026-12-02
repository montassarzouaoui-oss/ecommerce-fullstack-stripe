import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { placeCashOrder } from '../api/checkout';
import { errorMessage } from '../api/errors';
import type { Cart, CustomerDetails } from '../types';
import { formatPrice } from '../utils/format';
import { ErrorMessage } from './Status';

/** Confirms an order that will be paid in cash when it is delivered. */
export default function CashPayment({ cart, details }: { cart: Cart; details: CustomerDetails }) {
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setSending(true);
    setError('');
    try {
      const { orderId } = await placeCashOrder(cart.cartId, details);
      // The confirmation page refreshes the cart, now empty.
      navigate(`/order/${orderId}/confirmation`, { replace: true });
    } catch (failure) {
      setError(errorMessage(failure));
      setSending(false);
    }
  }

  return (
    <>
      <p>
        Vous paierez <strong>{formatPrice(cart.total)}</strong> en espèces à la réception de votre
        colis. Préparez le montant exact.
      </p>
      {error && <ErrorMessage message={error} />}
      <p>
        <button type="button" className="button primary" disabled={sending} onClick={confirm}>
          {sending ? 'Confirmation…' : 'Confirmer la commande'}
        </button>
      </p>
    </>
  );
}
