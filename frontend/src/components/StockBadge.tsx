import styles from './StockBadge.module.css';

const LOW_STOCK = 5;

interface StockBadgeProps {
  stock: number;
  incoming?: boolean;
}

/** Availability at a glance. The colour only repeats what the text says. */
export default function StockBadge({ stock, incoming }: StockBadgeProps) {
  let tone = styles.available;
  let label = 'Disponible';
  if (stock === 0) {
    tone = incoming ? styles.incoming : styles.none;
    label = incoming ? 'En arrivage' : 'Épuisé';
  } else if (stock <= LOW_STOCK) {
    tone = styles.low;
    label = `Plus que ${stock}`;
  }

  return <span className={`${styles.badge} ${tone}`}>{label}</span>;
}
