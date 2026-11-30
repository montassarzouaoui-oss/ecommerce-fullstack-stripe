import styles from './StockBadge.module.css';

const LOW_STOCK = 5;

/** Availability at a glance. The colour only repeats what the text says. */
export default function StockBadge({ stock }: { stock: number }) {
  let tone = styles.available;
  let label = 'Disponible';
  if (stock === 0) {
    tone = styles.none;
    label = 'Épuisé';
  } else if (stock <= LOW_STOCK) {
    tone = styles.low;
    label = `Plus que ${stock}`;
  }

  return <span className={`${styles.badge} ${tone}`}>{label}</span>;
}
