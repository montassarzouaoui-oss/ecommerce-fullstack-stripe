import { useState, type CSSProperties, type FormEvent } from 'react';
import { formatDinars, LAST_STEP, PRICE_MARKS, PRICE_STEPS, stepOf } from '../utils/priceSteps';
import styles from './PriceFilter.module.css';

interface PriceFilterProps {
  /** Current limits in dinars, as written in the address; empty means no limit. */
  min: string;
  max: string;
  onApply: (min: string, max: string) => void;
}

const HIGHEST = PRICE_STEPS[LAST_STEP];

/** What is kept of a typed or addressed amount: at most five digits. */
const digits = (value: string) => value.replace(/\D/g, '').slice(0, 5);

/** Price range: two handles on one track, or two amounts typed by hand. */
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

  const lowStep = stepOf(low, 0);
  const highStep = stepOf(high, LAST_STEP);
  const reversed = low !== '' && high !== '' && Number(low) > Number(high);

  /** Called when a handle is released or a field left, not at every step or key. */
  function apply() {
    if (!reversed && (low !== digits(min) || high !== digits(max))) onApply(low, high);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    apply();
  }

  // The handles cannot cross each other: each stops one position before the other.
  function slideLow(step: number) {
    const limit = high === '' ? HIGHEST : Number(high);
    let amount = PRICE_STEPS[step];
    if (amount >= limit) amount = [...PRICE_STEPS].reverse().find((value) => value < limit) ?? 0;
    setLow(amount === 0 ? '' : String(amount));
  }

  function slideHigh(step: number) {
    const limit = Number(low);
    let amount = PRICE_STEPS[step];
    if (amount <= limit) amount = PRICE_STEPS.find((value) => value > limit) ?? HIGHEST;
    // The right end means "no upper limit".
    setHigh(amount === HIGHEST ? '' : String(amount));
  }

  const handle = (label: string, step: number, text: string, move: (step: number) => void) => (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={text}
      min={0}
      max={LAST_STEP}
      step={1}
      value={step}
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
    '--from': `${(lowStep / LAST_STEP) * 100}%`,
    '--to': `${(highStep / LAST_STEP) * 100}%`,
  } as CSSProperties;

  return (
    // The wrapper carries the separator line that the sidebar draws between filters.
    <div>
      <fieldset className={styles.filter}>
        <legend>Prix</legend>
        {/* Enter in a field applies the amounts. */}
        <form onSubmit={submit} className={styles.fields} noValidate>
          {field('Min', 'Saisir le prix minimum', low, '0', setLow)}
          {field('Max', 'Saisir le prix maximum', high, `${HIGHEST}+`, setHigh)}
          <button type="submit" className="visually-hidden" tabIndex={-1}>
            Appliquer le prix
          </button>
        </form>
        <p aria-live="polite" className={styles.error}>
          {reversed && 'Le minimum dépasse le maximum.'}
        </p>
        {/* When both handles are at the right end, the left one must stay reachable. */}
        <div
          className={`${styles.slider} ${lowStep > LAST_STEP / 2 ? styles.lowOnTop : ''}`}
          style={track}
        >
          {handle('Prix minimum', lowStep, `${formatDinars(Number(low))} DT`, slideLow)}
          {handle(
            'Prix maximum',
            highStep,
            high === '' ? 'Sans limite' : `${formatDinars(Number(high))} DT`,
            slideHigh,
          )}
        </div>
        <div className={styles.marks} aria-hidden="true">
          {PRICE_MARKS.map((amount) => (
            <span
              key={amount}
              style={{ '--at': stepOf(String(amount), 0) / LAST_STEP } as CSSProperties}
            >
              {formatDinars(amount)}
              {amount === HIGHEST && '+'}
            </span>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
