import { Link } from 'react-router-dom';
import { useToast } from '../hooks/useToast';
import styles from './OrderNumber.module.css';

/** The number to keep, shown after the checkout. */
export default function OrderNumber({ number }: { number: string }) {
  const toast = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
      toast({ message: 'Numéro copié.' });
    } catch {
      toast({ message: 'Copie impossible : notez le numéro.', kind: 'error' });
    }
  }

  return (
    <section className={styles.box} aria-label="Numéro de commande">
      <p>Votre numéro de commande</p>
      <p className={styles.number}>{number}</p>
      <p>Pour suivre l’état de votre commande, utilisez ce numéro dans « Mes commandes ».</p>
      <div className={styles.actions}>
        <button type="button" className="button" onClick={copy}>
          Copier le numéro
        </button>
        {/* Passed along, not written in the address. */}
        <Link to="/orders" state={{ number }} className="button primary">
          Suivre ma commande
        </Link>
      </div>
    </section>
  );
}
