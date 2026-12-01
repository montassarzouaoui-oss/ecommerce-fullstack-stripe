import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { useCart } from '../hooks/useCart';
import { useToast } from '../hooks/useToast';
import type { Product } from '../types';
import Icon from './Icon';
import styles from './AddToCartButton.module.css';

interface AddToCartButtonProps {
  product: Product;
  quantity?: number;
  /** Also offers to go straight to the checkout. */
  buyNow?: boolean;
}

export default function AddToCartButton({ product, quantity = 1, buyNow }: AddToCartButtonProps) {
  const { cart, addItem } = useCart();
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const inCart = cart?.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  const outOfStock = product.stock === 0;
  const maxReached = !outOfStock && inCart >= product.stock;
  const unavailable = adding || outOfStock || maxReached;

  async function add(thenCheckout: boolean) {
    setAdding(true);
    try {
      await addItem(product.id, quantity);
      if (thenCheckout) {
        navigate('/checkout');
      } else {
        toast({
          message: `${product.name} ajouté au panier.`,
          action: { label: 'Voir le panier', run: () => navigate('/cart') },
        });
      }
    } catch (error) {
      toast({ message: errorMessage(error), kind: 'error' });
    } finally {
      setAdding(false);
    }
  }

  let label = 'Ajouter au panier';
  if (outOfStock) label = product.incoming ? 'En arrivage' : 'Rupture de stock';
  else if (maxReached) label = 'Quantité maximale atteinte';
  else if (adding) label = 'Ajout…';

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className="button primary"
        onClick={() => void add(false)}
        disabled={unavailable}
        // Names the product for screen readers, since the grid repeats this button.
        aria-label={`${label} : ${product.name}`}
      >
        {!outOfStock && !maxReached && <Icon name="cart" size={16} />}
        {label}
      </button>
      {buyNow && !outOfStock && !maxReached && (
        <button
          type="button"
          className="button buy"
          disabled={unavailable}
          onClick={() => void add(true)}
        >
          Acheter maintenant
        </button>
      )}
    </div>
  );
}
