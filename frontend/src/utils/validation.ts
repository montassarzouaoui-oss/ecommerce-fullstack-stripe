// Form rules, mirroring backend/src/utils/validation-rules.js. They give instant
// feedback; the API checks everything again.
import type { CustomerDetails } from '../types';

export type Errors<T> = Partial<Record<keyof T, string>>;

const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’ .-]*$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Country {
  postalCode: RegExp;
  /** Shown to explain the expected format. */
  example: string;
  /** Only digits can be typed. */
  numeric: boolean;
}

export const COUNTRIES: Record<string, Country> = {
  Tunisie: { postalCode: /^\d{4}$/, example: '1002', numeric: true },
  Algérie: { postalCode: /^\d{5}$/, example: '16000', numeric: true },
  Maroc: { postalCode: /^\d{5}$/, example: '20000', numeric: true },
  France: { postalCode: /^\d{5}$/, example: '75001', numeric: true },
  Belgique: { postalCode: /^\d{4}$/, example: '1000', numeric: true },
  Suisse: { postalCode: /^\d{4}$/, example: '1201', numeric: true },
  Canada: { postalCode: /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/, example: 'H2X 1Y4', numeric: false },
};

export function nameError(value: string, label = 'Le nom'): string | undefined {
  const text = value.trim();
  if (!text) return `${label} est obligatoire.`;
  if (text.length < 2) return `${label} doit contenir au moins 2 caractères.`;
  if (text.length > 80) return `${label} est trop long.`;
  if (!NAME.test(text)) return `${label} ne doit contenir que des lettres.`;
}

export function emailError(value: string): string | undefined {
  const text = value.trim();
  if (!text) return 'L’adresse e-mail est obligatoire.';
  if (!EMAIL.test(text)) return 'Saisissez une adresse e-mail valide, ex. nom@domaine.com.';
}

export function phoneError(value: string): string | undefined {
  const text = value.trim();
  const digits = text.replace(/\D/g, '').length;
  if (!text) return 'Le téléphone est obligatoire.';
  if (!/^\+?[0-9 ().-]+$/.test(text)) return 'Utilisez uniquement des chiffres, espaces et +.';
  if (digits < 8 || digits > 15) return 'Le numéro doit contenir entre 8 et 15 chiffres.';
}

export function detailsErrors(values: CustomerDetails): Errors<CustomerDetails> {
  const address = values.address.trim();
  const country = COUNTRIES[values.country];
  const postalCode = values.postalCode.trim();

  let addressError: string | undefined;
  if (!address) addressError = 'L’adresse est obligatoire.';
  else if (address.length < 5) addressError = 'L’adresse doit contenir au moins 5 caractères.';
  else if (!/\p{L}/u.test(address)) addressError = 'Indiquez aussi le nom de la rue.';

  let postalError: string | undefined;
  if (!postalCode) postalError = 'Le code postal est obligatoire.';
  else if (country && !country.postalCode.test(postalCode)) {
    postalError = `Format attendu pour ${values.country} : ${country.example}.`;
  }

  return withoutEmpty<CustomerDetails>({
    fullName: nameError(values.fullName, 'Le nom complet'),
    email: emailError(values.email),
    phone: phoneError(values.phone),
    address: addressError,
    city: nameError(values.city, 'La ville'),
    postalCode: postalError,
    country: country ? undefined : 'Choisissez un pays.',
  });
}

export interface PasswordCheck {
  label: string;
  met: boolean;
}

/** The rules of a new password, shown as a live checklist. */
export const passwordChecks = (password: string): PasswordCheck[] => [
  { label: 'Au moins 8 caractères', met: password.length >= 8 },
  { label: 'Au moins une lettre', met: /\p{L}/u.test(password) },
  { label: 'Au moins un chiffre', met: /\d/.test(password) },
];

export function newPasswordError(password: string): string | undefined {
  if (!password) return 'Le mot de passe est obligatoire.';
  if (new TextEncoder().encode(password).length > 72) return 'Le mot de passe est trop long.';
  if (passwordChecks(password).some((check) => !check.met)) {
    return 'Le mot de passe ne respecte pas toutes les règles.';
  }
}

export interface AccountValues {
  name: string;
  email: string;
  password: string;
  confirmation: string;
}

export function accountErrors(values: AccountValues, registering: boolean): Errors<AccountValues> {
  if (!registering) {
    return withoutEmpty<AccountValues>({
      email: emailError(values.email),
      password: values.password ? undefined : 'Le mot de passe est obligatoire.',
    });
  }

  let confirmation: string | undefined;
  if (!values.confirmation) confirmation = 'Confirmez le mot de passe.';
  else if (values.confirmation !== values.password) {
    confirmation = 'Les deux mots de passe sont différents.';
  }

  return withoutEmpty<AccountValues>({
    name: nameError(values.name),
    email: emailError(values.email),
    password: newPasswordError(values.password),
    confirmation,
  });
}

function withoutEmpty<T>(errors: Errors<T>): Errors<T> {
  return Object.fromEntries(Object.entries(errors).filter(([, value]) => value)) as Errors<T>;
}
