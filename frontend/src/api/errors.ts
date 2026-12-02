import { isAxiosError } from 'axios';

// Messages shown to the customer, by API error code.
const MESSAGES: Record<string, string> = {
  NOT_FOUND: 'Élément introuvable.',
  VALIDATION_ERROR: 'La demande est invalide.',
  INSUFFICIENT_STOCK: 'Stock insuffisant pour ce produit.',
  CONFLICT: 'Votre panier a changé entre-temps. Veuillez réessayer.',
  EMPTY_CART: 'Votre panier est vide.',
  PRODUCT_UNAVAILABLE: 'Un produit de votre panier n’est plus disponible.',
  AMOUNT_TOO_SMALL: 'Le montant est inférieur au minimum de paiement par carte.',
  PAYMENT_ALREADY_SUBMITTED: 'Un paiement a déjà été envoyé pour ce panier.',
  PAYMENT_PROVIDER_ERROR: 'Le service de paiement est indisponible. Réessayez plus tard.',
  EMAIL_TAKEN: 'Un compte utilise déjà cette adresse e-mail.',
  INVALID_CREDENTIALS: 'Adresse e-mail ou mot de passe incorrect.',
  INVALID_TOKEN: 'Votre session a expiré. Reconnectez-vous.',
  AUTH_REQUIRED: 'Connectez-vous pour continuer.',
  AUTH_UNAVAILABLE: 'La connexion à un compte n’est pas disponible.',
  GOOGLE_UNAVAILABLE: 'La connexion Google n’est pas disponible.',
  INVALID_GOOGLE_TOKEN: 'La connexion avec Google n’a pas pu être vérifiée.',
  TOO_MANY_REQUESTS: 'Trop de tentatives. Réessayez dans quelques minutes.',
  CASH_NOT_AVAILABLE: 'Les cartes cadeaux et abonnements se paient par carte.',
  TOO_MANY_CASH_ORDERS: 'Trop de commandes attendent déjà leur livraison à cette adresse e-mail.',
  ORDER_NOT_ADVANCEABLE: 'Cette commande n’a pas d’étape suivante.',
  ORDER_NOT_OPEN: 'Seule une commande non payée peut être annulée.',
  NETWORK_ERROR: 'Impossible de joindre le serveur. Vérifiez votre connexion.',
};

const DEFAULT_MESSAGE = 'Une erreur est survenue. Veuillez réessayer.';

interface ErrorBody {
  error?: { code?: string; details?: unknown };
}

/** The single error type thrown by every API call. */
export class ApiError extends Error {
  readonly status: number | undefined;
  readonly code: string;
  readonly details: unknown;

  constructor(code: string, status?: number, details?: unknown) {
    super(MESSAGES[code] ?? DEFAULT_MESSAGE);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function toApiError(error: unknown): ApiError {
  if (!isAxiosError<ErrorBody>(error)) return new ApiError('UNKNOWN');

  // No response at all: server down, network cut or timeout.
  if (!error.response) return new ApiError('NETWORK_ERROR');

  const { status, data } = error.response;
  return new ApiError(data?.error?.code ?? 'UNKNOWN', status, data?.error?.details);
}

/** A message that is safe and useful to show, whatever was thrown. */
export const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? error.message : DEFAULT_MESSAGE;

/** No answer, or the server itself failed: trying again later can work. */
export const isServerFailure = (error: unknown): boolean =>
  error instanceof ApiError &&
  (error.code === 'NETWORK_ERROR' || (error.status !== undefined && error.status >= 500));

export const isNotFound = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;
