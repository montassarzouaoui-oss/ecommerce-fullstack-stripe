import type { Product } from '../types';
import { formatPrice } from '../utils/format';
import styles from './Price.module.css';

/** Today's price, with the crossed out former one during a promotion. */
export default function Price({ product, large }: { product: Product; large?: boolean }) {
  const { price, oldPrice } = product;

  return (
    <p className={large ? `${styles.price} ${styles.large}` : styles.price}>
      <span className={oldPrice ? styles.reduced : undefined}>{formatPrice(price)}</span>
      {oldPrice && (
        <del>
          <span className="visually-hidden">Ancien prix : </span>
          {formatPrice(oldPrice)}
        </del>
      )}
    </p>
  );
}
