import { useState, type CSSProperties, type FormEvent } from 'react';
import { formatDinars, PRICE_CEILING, PRICE_MARKS, sliderValue } from '../utils/priceSteps';
import styles from './PriceFilter.module.css';

interface PriceFilterProps {
  /** Current limits in dinars, as written in the address; empty means no limit. */
  min: string;
  max: string;
  onApply: (min: string, max: string) => void;
}

/** What is kept of a typed or addressed amount: at most five digits. */
const digits = (value: string) => value.replace(/\D/g, '').slice(0, 5);

// How a limit is written: nothing at the ends of the scale, where it limits nothing.
const asLow = (amount: number) => (amount <= 0 ? '' : String(amount));
const asHigh = (amount: number) => (amount >= PRICE_CEILING ? '' : String(amount));

/**
 * Price range, adjustable to the dinar: two handles on one track and two typed amounts.
 */
export default function PriceFilter({ min, max, onApply }: PriceFilterProps) {
  const [applied, setApplied] = useState(`${min}|${max}`);
  const [low, setLow] = useState(() => digits(min));
  const [high, setHigh] = useState(() => digits(max));

  // The address changed elsewhere (a removed filter, the back button): follow it.
  // Not a remount, which would take the keyboard focus away.
  if (applied !== `${min}|${max}`) {
    setApplied(`${min}|${max}`);
    setLow(digits(min));
    setHigh(digits(max));
  }

  const lowAt = sliderValue(low, 0);
  const highAt = sliderValue(high, PRICE_CEILING);
  const reversed = low !== '' && high !== '' && Number(low) > Number(high);

  /** Called when a handle is released or a field left, not at every step or key. */
  function apply() {
    if (!reversed && (low !== digits(min) || high !== digits(max))) onApply(low, high);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    apply();
  }

  // The handles cannot cross each other: each stops one dinar before the other.
  const slideLow = (amount: number) =>
    setLow(asLow(Math.min(amount, (high === '' ? PRICE_CEILING : Number(high)) - 1)));
  const slideHigh = (amount: number) => setHigh(asHigh(Math.max(amount, Number(low) + 1)));

  const handle = (label: string, value: number, text: string, move: (amount: number) => void) => (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={text}
      min={0}
      max={PRICE_CEILING}
      step={1}
      value={value}
      onChange={(event) => move(Number(event.target.value))}
      onPointerUp={apply}
      onKeyUp={apply}
      onBlur={apply}
    />
  );

  const field = (
    caption: string,
    label: string,
    value: string,
    placeholder: string,
    set: (value: string) => void,
  ) => (
    <label className={styles.field}>
      <span aria-hidden="true">{caption}</span>
      <span className={styles.amount}>
        <input
          aria-label={label}
          aria-invalid={reversed || undefined}
          inputMode="numeric"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(event) => set(digits(event.target.value))}
          // A click selects the amount: typing replaces it.
          onFocus={(event) => event.target.select()}
          onBlur={apply}
        />
        <abbr aria-hidden="true">DT</abbr>
      </span>
    </label>
  );

  const track = {
    '--from': `${(lowAt / PRICE_CEILING) * 100}%`,
    '--to': `${(highAt / PRICE_CEILING) * 100}%`,
  } as CSSProperties;

  return (
    // The wrapper carries the separator line that the sidebar draws between filters.
    <div>
      <fieldset className={styles.filter}>
        <legend>Prix</legend>
        {/* Enter in a field applies the amounts. */}
        <form onSubmit={submit} className={styles.fields} noValidate>
          {field('Min', 'Saisir le prix minimum', low, '0', setLow)}
          {field('Max', 'Saisir le prix maximum', high, `${PRICE_CEILING}+`, setHigh)}
          <button type="submit" className="visually-hidden" tabIndex={-1}>
            Appliquer le prix
          </button>
        </form>
        <p aria-live="polite" className={styles.error}>
          {reversed && 'Le minimum dépasse le maximum.'}
        </p>
        {/* When both handles are at the right end, the left one must stay reachable. */}
        <div
          className={`${styles.slider} ${lowAt > PRICE_CEILING / 2 ? styles.lowOnTop : ''}`}
          style={track}
        >
          {handle('Prix minimum', lowAt, `${formatDinars(Number(low))} DT`, slideLow)}
          {handle(
            'Prix maximum',
            highAt,
            high === '' ? 'Sans limite' : `${formatDinars(Number(high))} DT`,
            slideHigh,
          )}
        </div>
        <div className={styles.marks} aria-hidden="true">
          {PRICE_MARKS.map((amount) => (
            <span key={amount} style={{ '--at': amount / PRICE_CEILING } as CSSProperties}>
              {formatDinars(amount)}
              {amount === PRICE_CEILING && '+'}
            </span>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
