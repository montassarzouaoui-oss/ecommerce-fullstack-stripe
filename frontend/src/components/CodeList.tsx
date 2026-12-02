import { useToast } from '../hooks/useToast';
import type { Order } from '../types';
import styles from './CodeList.module.css';

/** The codes of an order inside its line of the history, each ready to copy. */
export default function CodeList({ codes }: { codes: NonNullable<Order['codes']> }) {
  const toast = useToast();

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast({ message: 'Code copié.' });
    } catch {
      toast({ message: 'Copie impossible : sélectionnez le code.', kind: 'error' });
    }
  }

  return (
    <ul className={styles.codes} aria-label="Codes">
      {codes.map(({ name, code }) => (
        <li key={code}>
          <span>{name}</span>
          <code>{code}</code>
          <button type="button" aria-label={`Copier le code ${code}`} onClick={() => copy(code)}>
            Copier
          </button>
        </li>
      ))}
    </ul>
  );
}
