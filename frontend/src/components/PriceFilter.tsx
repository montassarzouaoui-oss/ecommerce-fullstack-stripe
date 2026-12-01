import { useState, type CSSProperties } from 'react';
import { PRICE_STEPS, priceLabel, stepOf } from '../utils/priceSteps';
import styles from './PriceFilter.module.css';

interface PriceFilterProps {
  /** Current limits in dinars, as written in the address; empty means no limit. */
  min: string;
  max: string;
  onApply: (min: string, max: string) => void;
}

const LAST = PRICE_STEPS.length - 1;

/** Price range chosen with two handles on one track. */
export default function PriceFilter({ min, max, onApply }: PriceFilterProps) {
  const [applied, setApplied] = useState(`${min}|${max}`);
  const [low, setLow] = useState(() => stepOf(min, 0));
  const [high, setHigh] = useState(() => stepOf(max, LAST));

  // The address changed elsewhere (a removed filter, the back button): follow it.
  // Not a remount, which would take the keyboard focus away from the handle.
  if (applied !== `${min}|${max}`) {
    setApplied(`${min}|${max}`);
    setLow(stepOf(min, 0));
    setHigh(stepOf(max, LAST));
  }

  /** Called when a handle is released, so the catalog is not asked at every step. */
  function apply() {
    const next = {
      min: low === 0 ? '' : String(PRICE_STEPS[low]),
      max: high === LAST ? '' : String(PRICE_STEPS[high]),
    };
    if (low !== stepOf(min, 0) || high !== stepOf(max, LAST)) onApply(next.min, next.max);
  }

  const handle = (label: string, value: number, move: (step: number) => void) => (
    <input
      type="range"
      aria-label={label}
      aria-valuetext={priceLabel(value)}
      min={0}
      max={LAST}
      step={1}
      value={value}
      onChange={(event) => move(Number(event.target.value))}
      onPointerUp={apply}
      onKeyUp={apply}
      onBlur={apply}
    />
  );

  const track = {
    '--from': `${(low / LAST) * 100}%`,
    '--to': `${(high / LAST) * 100}%`,
  } as CSSProperties;

  return (
    // The wrapper carries the separator line that the sidebar draws between filters.
    <div>
      <fieldset className={styles.filter}>
        <legend>Prix</legend>
        <p className={styles.values}>
          <strong>{priceLabel(low)}</strong>
          <span aria-hidden="true">–</span>
          <strong>{priceLabel(high)}</strong>
        </p>
        {/* When both handles are at the right end, the left one must stay reachable. */}
        <div className={`${styles.slider} ${low > LAST / 2 ? styles.lowOnTop : ''}`} style={track}>
          {/* The handles cannot cross each other. */}
          {handle('Prix minimum', low, (step) => setLow(Math.min(step, high - 1)))}
          {handle('Prix maximum', high, (step) => setHigh(Math.max(step, low + 1)))}
        </div>
      </fieldset>
    </div>
  );
}
