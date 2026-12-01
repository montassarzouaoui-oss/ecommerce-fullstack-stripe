import { Link } from 'react-router-dom';
import { listProducts } from '../api/products';
import { useApiData } from '../hooks/useApiData';
import type { Product } from '../types';
import { formatPrice } from '../utils/format';
import styles from './RelatedProducts.module.css';

/** Other products of the same category. Optional: nothing is shown if it fails. */
export default function RelatedProducts({ product }: { product: Product }) {
  const { data } = useApiData(`related|${product.id}`, () =>
    listProducts({ category: product.category, limit: 8 }),
  );
  const others = data?.data.filter((other) => other.id !== product.id) ?? [];

  if (others.length === 0) return null;

  return (
    <section aria-labelledby="related" className={`card ${styles.section}`}>
      <h2 id="related">Produits similaires</h2>
      <ul className={styles.row}>
        {others.map((other) => (
          <li key={other.id}>
            <Link to={`/products/${other.id}`}>
              <img src={other.imageUrl} alt="" width="600" height="400" loading="lazy" />
              <span>{other.name}</span>
            </Link>
            <strong>{formatPrice(other.price)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
