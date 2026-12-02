import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { errorMessage, isNotFound } from '../api/errors';
import { trackOrder } from '../api/orders';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';
import OrderTimeline from './OrderTimeline';
import StatusBadge from './StatusBadge';
import styles from './OrderTracking.module.css';

/** Follows one order by its number, without an account. */
export default function OrderTracking({ initial = '' }: { initial?: string }) {
  const id = useId();
  const [number, setNumber] = useState(initial);
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Only the answer to the latest question is shown.
  const latest = useRef(0);

  async function search(value: string) {
    if (!value.trim()) {
      setError('Saisissez votre numéro de commande.');
      return;
    }
    const request = ++latest.current;
    setBusy(true);
    setError('');
    try {
      const found = await trackOrder(value.trim());
      if (request === latest.current) setOrder(found);
    } catch (failure) {
      if (request !== latest.current) return;
      setOrder(undefined);
      setError(
        isNotFound(failure)
          ? 'Aucune commande avec ce numéro. Vérifiez la saisie.'
          : errorMessage(failure),
      );
    }
    if (request === latest.current) setBusy(false);
  }

  // Arriving from the confirmation page: the number is already known.
  useEffect(() => {
    if (initial) queueMicrotask(() => void search(initial));
    // Once, with the number given on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    void search(number);
  }

  return (
    <>
      <form onSubmit={submit} className={`card ${styles.form}`} noValidate>
        <h2>Suivre une commande</h2>
        <label htmlFor={id}>Numéro de commande</label>
        <div className={styles.row}>
          <input
            id={id}
            value={number}
            placeholder="CMD-XXXX-XXXX"
            autoComplete="off"
            spellCheck={false}
            maxLength={30}
            aria-invalid={error ? true : undefined}
            onChange={(event) => setNumber(event.target.value.toUpperCase())}
          />
          <button type="submit" className="button primary" disabled={busy}>
            {busy ? 'Recherche…' : 'Voir l’état'}
          </button>
        </div>
        <p className={styles.hint}>Il vous a été donné à la fin de votre commande.</p>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </form>

      {order && (
        <section className={`card ${styles.result}`} aria-label={`Commande ${order.number}`}>
          <div className={styles.heading}>
            <h2>{order.number}</h2>
            <StatusBadge status={order.status} delivery={order.delivery} />
            <button
              type="button"
              className="button subtle"
              disabled={busy}
              onClick={() => void search(order.number ?? number)}
            >
              Actualiser
            </button>
          </div>
          <OrderTimeline order={order} />
          <ul className={styles.items}>
            {order.items.map((item) => (
              <li key={item.productId}>
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span>{formatPrice(item.lineTotal, order.currency)}</span>
              </li>
            ))}
          </ul>
          <p className={styles.total}>
            Total <strong>{formatPrice(order.totalAmount, order.currency)}</strong>
          </p>
        </section>
      )}
    </>
  );
}
