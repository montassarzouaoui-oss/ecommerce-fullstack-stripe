import { useState, type FormEvent } from 'react';
import { createProduct, updateProduct } from '../../api/admin';
import { ApiError, errorMessage } from '../../api/errors';
import Dropdown from '../../components/Dropdown';
import { useToast } from '../../hooks/useToast';
import type { AdminProduct, Category, ProductInput } from '../../types';
import { categoryOptions } from '../../utils/categories';
import { fromDinars, toDinars, validateProduct, type ProductDraft } from '../../utils/productDraft';
import styles from './Admin.module.css';

const CATEGORIES = categoryOptions('').filter((option) => option.value);

const draftOf = (product?: AdminProduct): ProductDraft => ({
  name: product?.name ?? '',
  category: product?.category ?? 'accessories',
  brand: product?.brand ?? '',
  price: product ? toDinars(product.price) : '',
  oldPrice: product?.oldPrice ? toDinars(product.oldPrice) : '',
  stock: product ? String(product.stock) : '0',
  description: product?.description ?? '',
  imageUrl: product?.imageUrl ?? '',
  newArrival: product?.newArrival ?? false,
  trending: product?.trending ?? false,
  incoming: product?.incoming ?? false,
});

const toInput = (draft: ProductDraft): ProductInput => ({
  name: draft.name.trim(),
  category: draft.category as Category,
  brand: draft.brand.trim(),
  price: fromDinars(draft.price),
  oldPrice: draft.oldPrice.trim() ? fromDinars(draft.oldPrice) : null,
  stock: Number(draft.stock),
  description: draft.description.trim(),
  imageUrl: draft.imageUrl.trim(),
  newArrival: draft.newArrival,
  trending: draft.trending,
  incoming: draft.incoming,
});

const FLAGS = [
  { key: 'newArrival', label: 'Badge « Nouveau »' },
  { key: 'trending', label: 'Dans les tendances' },
  { key: 'incoming', label: 'En arrivage' },
] as const;

interface ProductFormProps {
  /** Absent to add a new product. */
  product?: AdminProduct;
  onSaved: () => void;
  onCancel: () => void;
}

export default function ProductForm({ product, onSaved, onCancel }: ProductFormProps) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => draftOf(product));
  const [errors, setErrors] = useState<Partial<Record<keyof ProductDraft, string>>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof ProductDraft>(key: K, value: ProductDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateProduct(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      if (product) await updateProduct(product.id, toInput(draft));
      else await createProduct(toInput(draft));
      toast({ message: product ? 'Produit mis à jour.' : 'Produit ajouté.' });
      onSaved();
    } catch (error) {
      setBusy(false);
      toast({
        message:
          error instanceof ApiError && error.code === 'VALIDATION_ERROR'
            ? 'Le serveur a refusé ces valeurs.'
            : errorMessage(error),
        kind: 'error',
      });
    }
  }

  const text = (
    key: 'name' | 'brand' | 'price' | 'oldPrice' | 'stock' | 'imageUrl',
    label: string,
    extra: { placeholder?: string; inputMode?: 'decimal' | 'numeric' } = {},
  ) => (
    <label>
      {label}
      <input
        {...extra}
        value={draft[key]}
        aria-invalid={errors[key] ? true : undefined}
        onChange={(event) => set(key, event.target.value)}
      />
      {errors[key] && <small role="alert">{errors[key]}</small>}
    </label>
  );

  const title = product ? `Modifier « ${product.name} »` : 'Nouveau produit';

  return (
    <form onSubmit={submit} className={styles.form} aria-label={title} noValidate>
      <h2>{title}</h2>
      <div className={styles.grid}>
        {text('name', 'Nom')}
        <div className={styles.pick}>
          <label htmlFor="product-category">Rayon</label>
          <Dropdown
            id="product-category"
            options={CATEGORIES}
            value={draft.category}
            onChange={(value) => set('category', value)}
          />
        </div>
        {text('brand', 'Marque')}
        {text('price', 'Prix (DT)', { inputMode: 'decimal' })}
        {text('oldPrice', 'Ancien prix (DT), pour une promotion', { inputMode: 'decimal' })}
        {text('stock', 'Stock', { inputMode: 'numeric' })}
        {text('imageUrl', 'Image', { placeholder: 'Automatique selon le rayon' })}
      </div>
      <label>
        Description
        <textarea
          rows={3}
          maxLength={2000}
          value={draft.description}
          onChange={(event) => set('description', event.target.value)}
        />
      </label>
      <div className={styles.flags}>
        {FLAGS.map(({ key, label }) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={draft[key]}
              onChange={(event) => set(key, event.target.checked)}
            />
            {label}
          </label>
        ))}
      </div>
      {errors.incoming && (
        <p role="alert" className={styles.formError}>
          {errors.incoming}
        </p>
      )}
      <div className={styles.actions}>
        <button type="submit" className="button primary" disabled={busy}>
          Enregistrer
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </form>
  );
}
