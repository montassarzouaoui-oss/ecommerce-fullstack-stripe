import { useState, type FormEvent } from 'react';
import styles from './PriceFilter.module.css';

interface PriceFilterProps {
  /** Current limits in euros, as written in the address. */
  min: string;
  max: string;
  onApply: (min: string, max: string) => void;
}

// Frequent ranges, one click away.
const RANGES = [
  { label: 'Moins de 100 €', min: '', max: '100' },
  { label: '100 à 500 €', min: '100', max: '500' },
  { label: '500 à 1000 €', min: '500', max: '1000' },
  { label: 'Plus de 1000 €', min: '1000', max: '' },
];

const digits = (value: string) => value.replace(/\D/g, '').slice(0, 6);

/** Price range in whole euros: ready-made ranges or two free limits. */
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
        <legend>Prix</legend>
        <div className={styles.ranges}>
          {RANGES.map((range) => {
            const selected = range.min === min && range.max === max;
            return (
              <button
                key={range.label}
                type="button"
                className={styles.range}
                aria-pressed={selected}
                // A second click removes the range.
                onClick={() => onApply(selected ? '' : range.min, selected ? '' : range.max)}
              >
                {range.label}
              </button>
            );
          })}
        </div>
        <div className={styles.inputs}>
          <span className={styles.amount}>
            <input
              aria-label="Prix minimum"
              inputMode="numeric"
              placeholder="Min"
              value={low}
              onChange={(event) => setLow(digits(event.target.value))}
              aria-invalid={reversed || undefined}
            />
          </span>
          <span className={styles.amount}>
            <input
              aria-label="Prix maximum"
              inputMode="numeric"
              placeholder="Max"
              value={high}
              onChange={(event) => setHigh(digits(event.target.value))}
              aria-invalid={reversed || undefined}
            />
          </span>
          <button type="submit" className={styles.apply} disabled={reversed}>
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
