import { useForm } from '../hooks/useForm';
import type { CustomerDetails, User } from '../types';
import { readDetails } from '../utils/session';
import { COUNTRIES, detailsErrors } from '../utils/validation';
import FormField from './FormField';
import styles from './DetailsForm.module.css';

// Characters that can never be valid are not accepted at all.
const lettersOnly = (value: string) => value.replace(/[0-9_@#$%^&*()+=[\]{};:"\\|<>/?!]/g, '');
const phoneOnly = (value: string) => value.replace(/[^0-9+ ().-]/g, '');

interface DetailsFormProps {
  /** Pre-fills the name and email of a signed-in customer. */
  user: User | null;
  onSubmit: (details: CustomerDetails) => void;
}

export default function DetailsForm({ user, onSubmit }: DetailsFormProps) {
  const saved = readDetails();
  const { field, submit, values, errors, submitted } = useForm<CustomerDetails>(
    {
      fullName: saved.fullName ?? user?.name ?? '',
      email: saved.email ?? user?.email ?? '',
      phone: saved.phone ?? '',
      address: saved.address ?? '',
      city: saved.city ?? '',
      postalCode: saved.postalCode ?? '',
      country: saved.country ?? 'Tunisie',
    },
    detailsErrors,
  );
  const country = COUNTRIES[values.country];
  const mistakes = Object.keys(errors).length;

  return (
    <section aria-labelledby="details" className={`card ${styles.panel}`}>
      <h2 id="details">Vos coordonnées</h2>
      <p className={styles.hint}>
        Nécessaires pour la livraison. Tous les champs sont obligatoires.
      </p>

      <form onSubmit={submit(onSubmit)} className={styles.form} noValidate>
        {submitted && mistakes > 0 && (
          <p role="alert" className={`${styles.wide} ${styles.summary}`}>
            Veuillez corriger {mistakes} champ(s) avant de continuer.
          </p>
        )}
        <FormField
          {...field('fullName')}
          label="Nom complet"
          className={styles.wide}
          autoComplete="name"
          maxLength={80}
          filter={lettersOnly}
        />
        <FormField
          {...field('email')}
          label="Adresse e-mail"
          type="email"
          autoComplete="email"
          maxLength={120}
        />
        <FormField
          {...field('phone')}
          label="Téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+216 20 123 456"
          maxLength={25}
          filter={phoneOnly}
        />
        <FormField
          {...field('address')}
          label="Adresse"
          className={styles.wide}
          autoComplete="street-address"
          placeholder="Numéro et nom de la rue"
          maxLength={120}
        />
        <FormField {...field('country')} label="Pays" options={Object.keys(COUNTRIES)} />
        <FormField
          {...field('city')}
          label="Ville"
          autoComplete="address-level2"
          maxLength={60}
          filter={lettersOnly}
        />
        <FormField
          {...field('postalCode')}
          label="Code postal"
          autoComplete="postal-code"
          inputMode={country?.numeric ? 'numeric' : 'text'}
          hint={country && `Exemple : ${country.example}`}
          maxLength={country?.example.length ?? 12}
          filter={country?.numeric ? (value) => value.replace(/\D/g, '') : undefined}
        />
        <button type="submit" className={`button primary ${styles.wide}`}>
          Continuer vers le paiement
        </button>
      </form>
    </section>
  );
}
