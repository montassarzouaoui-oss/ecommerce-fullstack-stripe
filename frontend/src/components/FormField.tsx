import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import Dropdown from './Dropdown';
import Icon from './Icon';
import styles from './FormField.module.css';

interface FormFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'onBlur' | 'value'
> {
  label: string;
  name: string;
  value: string;
  error?: string;
  valid?: boolean;
  hint?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  /** Removes characters that can never be valid, as they are typed. */
  filter?: (value: string) => string;
  /** Renders a drop-down list with these options. */
  options?: string[];
  className?: string;
  children?: ReactNode;
}

/** A labelled input with its error message, linked for screen readers. */
export default function FormField({
  label,
  value,
  error,
  valid,
  hint,
  onChange,
  onBlur,
  filter,
  options,
  type = 'text',
  className,
  children,
  ...input
}: FormFieldProps) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ');

  const common = {
    id,
    value,
    required: input.required ?? true,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy || undefined,
  };

  return (
    <div
      className={[styles.field, error && styles.invalid, valid && styles.valid, className]
        .filter(Boolean)
        .join(' ')}
    >
      <label htmlFor={id}>{label}</label>

      <div className={styles.control}>
        {options ? (
          <Dropdown
            id={id}
            name={input.name}
            value={value}
            options={options.map((option) => ({ value: option, label: option }))}
            onChange={onChange}
            onBlur={onBlur}
            aria-describedby={common['aria-describedby']}
            aria-invalid={common['aria-invalid']}
          />
        ) : (
          <input
            {...input}
            {...common}
            onBlur={onBlur}
            type={isPassword && revealed ? 'text' : type}
            onChange={(event) => {
              const typed = event.target.value;
              onChange(filter ? filter(typed) : typed);
            }}
          />
        )}

        {isPassword && (
          <button
            type="button"
            className={styles.reveal}
            aria-pressed={revealed}
            aria-label={revealed ? 'Masquer la saisie' : 'Afficher la saisie'}
            title={revealed ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onClick={() => setRevealed(!revealed)}
          >
            <Icon name={revealed ? 'eyeOff' : 'eye'} size={20} />
          </button>
        )}
        {valid && !isPassword && !options && (
          <span className={styles.ok}>
            <Icon name="check" size={16} />
          </span>
        )}
      </div>

      {hint && !error && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      <div aria-live="polite">
        {error && (
          <p id={`${id}-error`} className={styles.error}>
            <Icon name="warning" size={14} />
            {error}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
