import { useState } from 'react';
import { errorMessage } from '../api/errors';
import { useCart } from '../hooks/useCart';
import Icon from './Icon';
import type { Product } from '../types';
import styles from './AddToCartButton.module.css';

type Feedback = { kind: 'added' } | { kind: 'error'; message: string } | null;

export default function AddToCartButton({ product }: { product: Product }) {
  const { cart, addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const inCart = cart?.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  const outOfStock = product.stock === 0;
  const maxReached = !outOfStock && inCart >= product.stock;

  async function add() {
    setAdding(true);
    setFeedback(null);
    try {
      await addItem(product.id);
      setFeedback({ kind: 'added' });
    } catch (error) {
      setFeedback({ kind: 'error', message: errorMessage(error) });
    } finally {
      setAdding(false);
    }
  }

  let label = 'Ajouter au panier';
  if (outOfStock) label = 'Rupture de stock';
  else if (maxReached) label = 'Quantité maximale atteinte';
  else if (adding) label = 'Ajout…';

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className="button primary"
        onClick={add}
        disabled={adding || outOfStock || maxReached}
        // Names the product for screen readers, since the grid repeats this button.
        aria-label={`${label} : ${product.name}`}
      >
        {!outOfStock && !maxReached && <Icon name="cart" size={16} />}
        {label}
      </button>
      {/* Always present, so that screen readers announce new messages. */}
      <p aria-live="polite" className={styles.feedback}>
        {feedback?.kind === 'added' && <span className={styles.added}>Ajouté au panier ✓</span>}
        {feedback?.kind === 'error' && <span className={styles.error}>{feedback.message}</span>}
      </p>
    </div>
  );
}
