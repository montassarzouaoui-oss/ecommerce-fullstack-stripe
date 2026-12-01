import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import CartLine from '../components/CartLine';
import Icon from '../components/Icon';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import type { CartItem } from '../types';
import { formatPrice } from '../utils/format';
import styles from './CartPage.module.css';

export default function CartPage() {
  const { cart, status, error, total, itemCount, isUpdating, refresh, ...actions } = useCart();
  const [actionError, setActionError] = useState<string | null>(null);
  const toast = useToast();

  /** Runs a cart change and shows why it was refused. */
  function run(change: () => Promise<void>) {
    setActionError(null);
    change().catch((reason: unknown) => setActionError(errorMessage(reason)));
  }

  function remove({ product, quantity }: CartItem) {
    run(async () => {
      await actions.removeItem(product.id);
      toast({
        message: `${product.name} retiré du panier.`,
        kind: 'info',
        action: {
          label: 'Annuler',
          run: () => run(() => actions.addItem(product.id, quantity)),
        },
      });
    });
  }

  function emptyCart() {
    run(async () => {
      await actions.clear();
      toast({ message: 'Votre panier a été vidé.', kind: 'info' });
    });
  }

  const isEmpty = !cart || cart.items.length === 0;

  return (
    <>
      <div className="page-header">
        <h1>Panier</h1>
      </div>

      {status === 'loading' && <Loading label="Chargement du panier…" />}
      {status === 'error' && <ErrorMessage message={error ?? ''} onRetry={() => void refresh()} />}
      {actionError && <ErrorMessage message={actionError} />}

      {status === 'ready' && isEmpty && (
        <EmptyState title="Votre panier est vide." icon="cart">
          <Link to="/" className="button primary">
            Parcourir le catalogue
          </Link>
        </EmptyState>
      )}

      {status === 'ready' && !isEmpty && (
        <div className={styles.layout}>
          <div className="card">
            <ul className={styles.list}>
              {cart.items.map((item) => (
                <CartLine
                  key={item.product.id}
                  item={item}
                  disabled={isUpdating}
                  onChange={(quantity) =>
                    run(() => actions.updateQuantity(item.product.id, quantity))
                  }
                  onRemove={() => remove(item)}
                />
              ))}
            </ul>
          </div>

          <aside className={`card ${styles.summary}`} aria-label="Récapitulatif">
            <h2>Récapitulatif</h2>
            <p className={styles.total} aria-live="polite">
              Total ({itemCount} article(s)) : <strong>{formatPrice(total)}</strong>
            </p>
            <Link to="/checkout" className="button primary">
              Passer au paiement
            </Link>
            <button
              type="button"
              className="button subtle"
              disabled={isUpdating}
              onClick={emptyCart}
            >
              Vider le panier
            </button>
            <p className={styles.secure}>
              <Icon name="lock" size={16} />
              Paiement sécurisé par Stripe
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
