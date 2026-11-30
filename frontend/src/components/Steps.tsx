import Icon from './Icon';
import styles from './Steps.module.css';

const STEPS = ['Panier', 'Coordonnées', 'Paiement', 'Confirmation'];

/** Where the customer is in the purchase. `current` starts at 0. */
export default function Steps({ current }: { current: number }) {
  return (
    <ol className={styles.steps} aria-label="Étapes de la commande">
      {STEPS.map((step, index) => (
        <li
          key={step}
          className={index <= current ? `${styles.step} ${styles.reached}` : styles.step}
          aria-current={index === current ? 'step' : undefined}
        >
          <span className={styles.marker} aria-hidden="true">
            {index < current ? <Icon name="check" size={14} /> : index + 1}
          </span>
          {step}
        </li>
      ))}
    </ol>
  );
}
