import styles from './ProductGridSkeleton.module.css';

/** Grey shapes where the products will appear, so the page does not jump. */
export default function ProductGridSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="visually-hidden">{label}</span>
      <div className={styles.grid} aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={`card ${styles.card}`}>
            <div className={styles.image} />
            <div className={styles.line} />
            <div className={`${styles.line} ${styles.short}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
