import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { CATEGORY_LABELS } from '../utils/format';
import { highlights } from '../utils/specs';
import AddToCartButton from './AddToCartButton';
import Price from './Price';
import ProductBadges from './ProductBadges';
import StockBadge from './StockBadge';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className={`card ${styles.card}`}>
      <div className={styles.media}>
        <ProductBadges product={product} />
        {/* Decorative: the name below says the same thing. */}
        <img src={product.imageUrl} alt="" width="600" height="400" loading="lazy" />
      </div>
      <div className={styles.body}>
        <p className={styles.category}>
          {product.brand && <strong>{product.brand} · </strong>}
          {CATEGORY_LABELS[product.category]}
        </p>
        <h2 className={styles.name}>
          <Link to={`/products/${product.id}`}>{product.name}</Link>
        </h2>
        <p className={styles.specs}>{highlights(product.specs)}</p>
        <div className={styles.facts}>
          <Price product={product} />
          <StockBadge stock={product.stock} incoming={product.incoming} />
        </div>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}
