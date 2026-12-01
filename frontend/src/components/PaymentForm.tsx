import { PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useState, type FormEvent } from 'react';
import { formatPrice } from '../utils/format';
import { ErrorMessage, Loading } from './Status';

const GENERIC_ERROR = 'Le paiement n’a pas abouti. Veuillez réessayer.';

interface PaymentFormProps {
  orderId: string;
  /** Computed by the server, in millimes. */
  amount: number;
}

/** Card form. Card data goes straight from Stripe's fields to Stripe, never to our API. */
export default function PaymentForm({ orderId, amount }: PaymentFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [ready, setReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;

    setPaying(true);
    setError(null);
    try {
      // On success the browser leaves for return_url (after 3D Secure if required),
      // so this only returns when something went wrong.
      const result = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/order/${orderId}/confirmation`,
        },
      });
      // Card and validation messages are written by Stripe for the customer.
      const forCustomer = ['card_error', 'validation_error'].includes(result.error?.type ?? '');
      setError(forCustomer ? (result.error?.message ?? GENERIC_ERROR) : GENERIC_ERROR);
    } catch {
      setError(GENERIC_ERROR);
    }
    setPaying(false);
  }

  return (
    <form onSubmit={pay}>
      {!ready && !error && <Loading label="Chargement du formulaire de paiement…" />}
      <PaymentElement
        onReady={() => setReady(true)}
        onLoadError={() =>
          setError('Le formulaire de paiement n’a pas pu être chargé. Rechargez la page.')
        }
      />
      {error && <ErrorMessage message={error} />}
      <p>
        <button type="submit" className="button primary" disabled={!stripe || !ready || paying}>
          {paying ? 'Paiement en cours…' : `Payer ${formatPrice(amount)}`}
        </button>
      </p>
    </form>
  );
}
