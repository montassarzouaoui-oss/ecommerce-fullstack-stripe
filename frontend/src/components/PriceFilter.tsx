import { useState, type FormEvent } from 'react';
import styles from './PriceFilter.module.css';

interface PriceFilterProps {
  /** Current limits in euros, as written in the address. */
  min: string;
  max: string;
  onApply: (min: string, max: string) => void;
}

const digits = (value: string) => value.replace(/\D/g, '').slice(0, 6);

/** Price range in whole euros. */
export default function PriceFilter({ min, max, onApply }: PriceFilterProps) {
  const [low, setLow] = useState(min);
  const [high, setHigh] = useState(max);
  const reversed = low !== '' && high !== '' && Number(low) > Number(high);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!reversed) onApply(low, high);
  }

  return (
    <form onSubmit={submit} className={styles.form} noValidate>
      <fieldset>
        <legend>Prix (€)</legend>
        <div className={styles.inputs}>
          <input
            aria-label="Prix minimum"
            inputMode="numeric"
            placeholder="Min"
            value={low}
            onChange={(event) => setLow(digits(event.target.value))}
            aria-invalid={reversed || undefined}
          />
          <input
            aria-label="Prix maximum"
            inputMode="numeric"
            placeholder="Max"
            value={high}
            onChange={(event) => setHigh(digits(event.target.value))}
            aria-invalid={reversed || undefined}
          />
          <button type="submit" className="button" disabled={reversed}>
            OK
          </button>
        </div>
        <p aria-live="polite" className={styles.error}>
          {reversed && 'Le minimum dépasse le maximum.'}
        </p>
      </fieldset>
    </form>
  );
}
