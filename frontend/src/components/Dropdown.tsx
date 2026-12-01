import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { simplify } from '../utils/search';
import Icon, { type IconName } from './Icon';
import styles from './Dropdown.module.css';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: IconName;
}

interface DropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  /** Links a <label htmlFor> to the control; otherwise give `aria-label`. */
  id?: string;
  name?: string;
  onBlur?: () => void;
  /** `field` fills a form, `inline` fits its text, `search` sits in the search bar. */
  variant?: 'field' | 'inline' | 'search';
  'aria-label'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
}

/**
 * A drop-down list styled like the rest of the site. It follows the ARIA "select-only
 * combobox" pattern: the focus stays on the button, arrows move through the options,
 * Enter chooses, Escape closes, and typing a letter jumps to a matching option.
 */
export default function Dropdown({
  options,
  value,
  onChange,
  id,
  onBlur,
  variant = 'field',
  ...button
}: DropdownProps) {
  const fallbackId = useId();
  const listId = `${fallbackId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const selected = options[selectedIndex];

  useEffect(() => {
    // Not available in every environment, hence the optional call.
    if (open) list.current?.children[active]?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active]);

  function show() {
    setActive(selectedIndex);
    setOpen(true);
  }

  function choose(index: number) {
    setOpen(false);
    const next = options[index];
    if (next && next.value !== value) onChange(next.value);
  }

  /** Moves to the next option starting with this letter, accents ignored. */
  function jumpTo(letter: string) {
    const from = open ? active : selectedIndex;
    for (let step = 1; step <= options.length; step += 1) {
      const index = (from + step) % options.length;
      if (simplify(options[index].label).startsWith(simplify(letter))) {
        setActive(index);
        setOpen(true);
        return;
      }
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: Math.min(last, active + 1),
      ArrowUp: Math.max(0, active - 1),
      Home: 0,
      End: last,
    };

    if (event.key in moves) {
      event.preventDefault();
      if (open) setActive(moves[event.key]);
      else show();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      jumpTo(event.key);
    }
  }

  return (
    <div className={`${styles.dropdown} ${styles[variant]}`}>
      <button
        {...button}
        id={id}
        type="button"
        role="combobox"
        className={styles.control}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        value={value}
        onClick={(event) => {
          // Some browsers do not focus a clicked button, which closing relies on.
          event.currentTarget.focus();
          if (open) setOpen(false);
          else show();
        }}
        onKeyDown={onKeyDown}
        onBlur={() => {
          setOpen(false);
          onBlur?.();
        }}
      >
        {selected?.icon && <Icon name={selected.icon} size={18} />}
        <span className={styles.value}>{selected?.label}</span>
        <span className={styles.chevron}>
          <Icon name="chevron" size={16} />
        </span>
      </button>

      {open && (
        <ul ref={list} id={listId} role="listbox" className={styles.menu}>
          {options.map((option, index) => (
            // The keyboard is handled by the button, which keeps the focus.
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              className={index === active ? styles.active : undefined}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              {option.icon && (
                <span className={styles.badge}>
                  <Icon name={option.icon} size={18} />
                </span>
              )}
              <span className={styles.label}>{option.label}</span>
              {index === selectedIndex && (
                <span className={styles.tick}>
                  <Icon name="check" size={16} />
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
