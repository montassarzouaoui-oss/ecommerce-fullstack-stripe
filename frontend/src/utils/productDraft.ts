// A product as typed in the back office's form, before it is sent.
export interface ProductDraft {
  name: string;
  category: string;
  brand: string;
  /** Dinars, as typed. */
  price: string;
  oldPrice: string;
  stock: string;
  description: string;
  imageUrl: string;
  newArrival: boolean;
  trending: boolean;
  incoming: boolean;
}

/** "1849,5" -> true: at most five digits and three decimals. */
const isAmount = (text: string) => /^\d{1,5}([.,]\d{1,3})?$/.test(text.trim());

/** Dinars as typed -> millimes. */
export const fromDinars = (text: string): number =>
  Math.round(Number(text.trim().replace(',', '.')) * 1000);

/** Millimes -> dinars as typed, e.g. 1849500 -> "1849,5". */
export const toDinars = (millimes: number): string => String(millimes / 1000).replace('.', ',');

/** The same rules as the API, so that mistakes are shown beside their field. */
export function validateProduct(draft: ProductDraft) {
  const errors: Partial<Record<keyof ProductDraft, string>> = {};

  if (draft.name.trim().length < 2) errors.name = 'Au moins 2 caractères.';
  if (!isAmount(draft.price)) errors.price = 'Un montant, par exemple 129,900.';

  if (draft.oldPrice.trim()) {
    if (!isAmount(draft.oldPrice)) errors.oldPrice = 'Un montant, par exemple 149,900.';
    else if (!errors.price && fromDinars(draft.oldPrice) <= fromDinars(draft.price)) {
      errors.oldPrice = 'Doit dépasser le prix actuel.';
    }
  }

  if (!/^\d{1,5}$/.test(draft.stock.trim())) errors.stock = 'Un nombre entier.';
  else if (draft.incoming && Number(draft.stock) > 0) {
    errors.incoming = 'Un produit en arrivage a un stock de 0.';
  }

  if (draft.imageUrl.trim() && !/^\/products\/[a-z0-9-]+\.svg$/.test(draft.imageUrl.trim())) {
    errors.imageUrl = 'Une image de la boutique : /products/nom.svg';
  }
  return errors;
}
