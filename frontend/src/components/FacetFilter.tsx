import type { FacetValue } from '../types';
import Icon from './Icon';
import styles from './FacetFilter.module.css';

interface FacetFilterProps {
  title: string;
  values: FacetValue[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Unfolded when the page opens. */
  open?: boolean;
}

/** One foldable group of checkboxes: brands, or the values of a specification. */
export default function FacetFilter({ title, values, selected, onChange, open }: FacetFilterProps) {
  return (
    <details className={styles.facet} open={open || selected.length > 0}>
      <summary>
        {title}
        {selected.length > 0 && <span className={styles.count}>{selected.length}</span>}
        <span className={styles.chevron}>
          <Icon name="chevron" size={16} />
        </span>
      </summary>
      <div role="group" aria-label={title} className={styles.values}>
        {values.map(({ value, count }) => {
          const checked = selected.includes(value);
          return (
            <label key={value}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  onChange(
                    checked ? selected.filter((item) => item !== value) : [...selected, value],
                  )
                }
              />
              <span>{value}</span>
              <small aria-label={`${count} produit(s)`}>{count}</small>
            </label>
          );
        })}
      </div>
    </details>
  );
}
