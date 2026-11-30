import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import CartLine from '../components/CartLine';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useCart } from '../hooks/useCart';
import { formatPrice } from '../utils/format';
import styles from './CartPage.module.css';

export default function CartPage() {
  const { cart, status, error, total, itemCount, isUpdating, refresh, ...actions } = useCart();
  const [actionError, setActionError] = useState<string | null>(null);

  /** Runs a cart change and shows why it was refused. */
  function run(change: () => Promise<void>) {
    setActionError(null);
    change().catch((reason: unknown) => setActionError(errorMessage(reason)));
  }

  const isEmpty = !cart || cart.items.length === 0;

  return (
    <>
      <h1>Panier</h1>

      {status === 'loading' && <Loading label="Chargement du panier…" />}
      {status === 'error' && <ErrorMessage message={error ?? ''} onRetry={() => void refresh()} />}
      {actionError && <ErrorMessage message={actionError} />}

      {status === 'ready' && isEmpty && (
        <EmptyState title="Votre panier est vide.">
          <Link to="/">Parcourir le catalogue</Link>
        </EmptyState>
      )}

      {status === 'ready' && !isEmpty && (
        <>
          <ul className={styles.list}>
            {cart.items.map((item) => (
              <CartLine
                key={item.product.id}
                item={item}
                disabled={isUpdating}
                onChange={(quantity) =>
                  run(() => actions.updateQuantity(item.product.id, quantity))
                }
                onRemove={() => run(() => actions.removeItem(item.product.id))}
              />
            ))}
          </ul>

          <div className={styles.summary}>
            <p className={styles.total} aria-live="polite">
              Total ({itemCount} article(s)) : <strong>{formatPrice(total)}</strong>
            </p>
            <button
              type="button"
              className="button"
              disabled={isUpdating}
              onClick={() => run(actions.clear)}
            >
              Vider le panier
            </button>
            <Link to="/checkout" className="button primary">
              Passer au paiement
            </Link>
          </div>
        </>
      )}
    </>
  );
}
