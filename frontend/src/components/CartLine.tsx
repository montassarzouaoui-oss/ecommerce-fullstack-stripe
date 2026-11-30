import { Link } from 'react-router-dom';
import type { CartItem } from '../types';
import { formatPrice } from '../utils/format';
import Icon from './Icon';
import styles from './CartLine.module.css';

interface CartLineProps {
  item: CartItem;
  disabled: boolean;
  onChange: (quantity: number) => void;
  onRemove: () => void;
}

export default function CartLine({ item, disabled, onChange, onRemove }: CartLineProps) {
  const { product, quantity, lineTotal, priceAtAdd } = item;

  return (
    <li className={styles.line}>
      <img src={product.imageUrl} alt="" width="600" height="400" className={styles.image} />
      <div className={styles.info}>
        <Link to={`/products/${product.id}`}>{product.name}</Link>
        <span className={styles.unit}>{formatPrice(product.price)} l’unité</span>
        {priceAtAdd !== product.price && (
          <span className={styles.notice}>Le prix a changé depuis l’ajout.</span>
        )}
        {quantity > product.stock && (
          <span className={styles.notice}>Stock disponible : {product.stock}.</span>
        )}
      </div>

      <div className={styles.quantity}>
        <button
          type="button"
          className="button subtle icon-only"
          aria-label={`Diminuer la quantité de ${product.name}`}
          disabled={disabled || quantity <= 1}
          // Never asks for more than the stock, even if the cart holds too many.
          onClick={() => onChange(Math.max(1, Math.min(quantity - 1, product.stock)))}
        >
          <Icon name="minus" size={16} />
        </button>
        <span aria-label={`Quantité de ${product.name}`} role="status">
          {quantity}
        </span>
        <button
          type="button"
          className="button subtle icon-only"
          aria-label={`Augmenter la quantité de ${product.name}`}
          disabled={disabled || quantity >= product.stock}
          onClick={() => onChange(quantity + 1)}
        >
          <Icon name="plus" size={16} />
        </button>
      </div>

      <strong className={styles.total}>{formatPrice(lineTotal)}</strong>

      <button
        type="button"
        className="button subtle danger icon-only"
        aria-label={`Retirer ${product.name} du panier`}
        title="Retirer"
        disabled={disabled}
        onClick={onRemove}
      >
        <Icon name="trash" size={18} />
      </button>
    </li>
  );
}
