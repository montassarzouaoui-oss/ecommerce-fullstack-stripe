import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';
import AddToCartButton from './AddToCartButton';
import StockBadge from './StockBadge';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className={`card ${styles.card}`}>
      <div className={styles.media}>
        {/* Decorative: the name below says the same thing. */}
        <img src={product.imageUrl} alt="" width="600" height="400" loading="lazy" />
      </div>
      <div className={styles.body}>
        <p className={styles.category}>{CATEGORY_LABELS[product.category]}</p>
        <h2 className={styles.name}>
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h2>
        <div className={styles.facts}>
          <p className={styles.price}>{formatPrice(product.price)}</p>
          <StockBadge stock={product.stock} incoming={product.incoming} />
        </div>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
