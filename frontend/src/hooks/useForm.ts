import { useState, type FormEvent } from 'react';
import type { Errors } from '../utils/validation';

/**
 * Values and validation of a form. An error appears once its field was left, or after
 * a first attempt to submit; it then updates as the user types.
 */
export function useForm<T extends object>(initial: T, validate: (values: T) => Errors<T>) {
  const [values, setValues] = useState(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validate(values);

  /** Everything a field component needs. */
  function field(name: keyof T & string) {
    const visible = submitted || touched[name];
    return {
      name,
      value: String(values[name]),
      error: visible ? errors[name] : undefined,
      valid: Boolean(visible && !errors[name]),
      onChange: (value: string) => setValues((previous) => ({ ...previous, [name]: value })),
      onBlur: () => {
        // Leaving an untouched empty field is not an error yet.
        if (String(values[name])) setTouched((previous) => ({ ...previous, [name]: true }));
      },
    };
  }

  /** Calls `onValid` with trimmed values, or focuses the first field to correct. */
  function submit(onValid: (values: T) => void) {
    return (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitted(true);

      const invalid = Object.keys(errors);
      if (invalid.length > 0) {
        const first = event.currentTarget.querySelector<HTMLElement>(
          invalid.map((name) => `[name="${name}"]`).join(','),
        );
        first?.focus();
        return;
      }

      onValid(
        Object.fromEntries(
          Object.entries(values).map(([name, value]) => [
            name,
            // Spaces are part of a password.
            typeof value === 'string' && !/password|confirmation/.test(name) ? value.trim() : value,
          ]),
        ) as T,
      );
    };
  }

  function reset() {
    setTouched({});
    setSubmitted(false);
  }

  return { values, errors, field, submit, reset, submitted };
}
