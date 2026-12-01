import type { Product } from '../types';
import { discountPercent } from '../utils/format';
import styles from './ProductBadges.module.css';

/** "-15 %" and "Nouveau", laid over a product picture. */
export default function ProductBadges({ product }: { product: Product }) {
  const { price, oldPrice, newArrival } = product;
  if (!oldPrice && !newArrival) return null;

  return (
    <p className={styles.badges}>
      {oldPrice && <span className={styles.promo}>−{discountPercent(price, oldPrice)} %</span>}
      {newArrival && <span className={styles.new}>Nouveau</span>}
    </p>
  );
}
