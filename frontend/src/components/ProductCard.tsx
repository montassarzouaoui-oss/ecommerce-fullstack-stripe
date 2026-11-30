import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';
import AddToCartButton from './AddToCartButton';
import styles from './ProductCard.module.css';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <article className={styles.card}>
      {/* Decorative: the name below says the same thing. */}
      <img src={product.imageUrl} alt="" className={styles.image} loading="lazy" />
      <p className={styles.category}>{CATEGORY_LABELS[product.category]}</p>
      <h2 className={styles.name}>
        <Link to={`/products/${product.id}`}>{product.name}</Link>
      </h2>
      <p className={styles.price}>{formatPrice(product.price)}</p>
      <AddToCartButton product={product} />
    </article>
  );
}
