import type { FormEvent, InputHTMLAttributes } from 'react';
import type { CustomerDetails, User } from '../types';
import { readDetails } from '../utils/session';
import styles from './DetailsForm.module.css';

interface Field {
  name: keyof CustomerDetails;
  label: string;
  /** Takes the whole width of the form. */
  wide?: boolean;
  input: InputHTMLAttributes<HTMLInputElement>;
}

// The browser checks these limits for quick feedback; the API checks them again.
const FIELDS: Field[] = [
  {
    name: 'fullName',
    label: 'Nom complet',
    wide: true,
    input: { autoComplete: 'name', minLength: 2, maxLength: 80 },
  },
  { name: 'email', label: 'Adresse e-mail', input: { type: 'email', autoComplete: 'email' } },
  {
    name: 'phone',
    label: 'Téléphone',
    input: { type: 'tel', autoComplete: 'tel', pattern: '\\+?[0-9 ().\\-]{6,20}' },
  },
  {
    name: 'address',
    label: 'Adresse',
    wide: true,
    input: { autoComplete: 'street-address', minLength: 3, maxLength: 120 },
  },
  { name: 'city', label: 'Ville', input: { autoComplete: 'address-level2', maxLength: 60 } },
  {
    name: 'postalCode',
    label: 'Code postal',
    input: { autoComplete: 'postal-code', pattern: '[A-Za-z0-9 \\-]{3,12}' },
  },
  {
    name: 'country',
    label: 'Pays',
    wide: true,
    input: { autoComplete: 'country-name', minLength: 2, maxLength: 60 },
  },
];

interface DetailsFormProps {
  /** Pre-fills the name and email of a signed-in customer. */
  user: User | null;
  onSubmit: (details: CustomerDetails) => void;
}

export default function DetailsForm({ user, onSubmit }: DetailsFormProps) {
  const initial: Partial<CustomerDetails> = {
    fullName: user?.name,
    email: user?.email,
    country: 'Tunisie',
    ...readDetails(),
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = Object.fromEntries(
      FIELDS.map(({ name }) => [name, String(form.get(name) ?? '').trim()]),
    ) as unknown as CustomerDetails;

    onSubmit(details);
  }

  return (
    <section aria-labelledby="details" className={`card ${styles.panel}`}>
      <h2 id="details">Vos coordonnées</h2>
      <p className={styles.hint}>
        Nécessaires pour la livraison. Tous les champs sont obligatoires.
      </p>
      <form onSubmit={submit} className={styles.form}>
        {FIELDS.map(({ name, label, wide, input }) => (
          <label key={name} className={wide ? styles.wide : undefined}>
            {label}
            <input {...input} name={name} defaultValue={initial[name] ?? ''} required />
          </label>
        ))}
        <button type="submit" className={`button primary ${styles.wide}`}>
          Continuer vers le paiement
        </button>
      </form>
    </section>
  );
}
