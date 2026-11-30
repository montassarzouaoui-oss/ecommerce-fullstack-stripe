import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listProducts } from '../api/products';
import ProductList from '../components/ProductList';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { CATEGORY_LABELS, isCategory } from '../utils/format';
import styles from './CatalogPage.module.css';

export default function CatalogPage() {
  // Filters live in the URL: they survive a reload and the back button.
  const [params, setParams] = useSearchParams();
  const rawCategory = params.get('category');
  const category = isCategory(rawCategory) ? rawCategory : undefined;
  const search = params.get('search') ?? '';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const { data, error, loading, reload } = useApiData(`${category}|${search}|${page}`, () =>
    listProducts({ category, search: search || undefined, page }),
  );

  /** Changes filters; any change other than the page goes back to page 1. */
  function setFilters(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next);
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('search');
    setFilters({ search: String(value ?? '').trim() });
  }

  const totalPages = data?.pagination.totalPages ?? 0;

  return (
    <>
      <h1>Catalogue</h1>

      <div className={styles.filters}>
        <form role="search" onSubmit={submitSearch} className={styles.search}>
          <label htmlFor="search">Rechercher</label>
          {/* The key resets the field when the URL changes, e.g. with the back button. */}
          <input key={search} id="search" name="search" type="search" defaultValue={search} />
          <button type="submit" className="button">
            Chercher
          </button>
        </form>

        <label className={styles.category}>
          Catégorie
          <select
            value={category ?? ''}
            onChange={(event) => setFilters({ category: event.target.value })}
          >
            <option value="">Toutes les catégories</option>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <Loading label="Chargement des produits…" />}
      {!!error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}

      {data && data.data.length === 0 && (
        <EmptyState title="Aucun produit trouvé.">
          <button type="button" className="button" onClick={() => setParams({})}>
            Voir tout le catalogue
          </button>
        </EmptyState>
      )}

      {data && data.data.length > 0 && (
        <>
          <p>{data.pagination.total} produit(s)</p>
          <ProductList products={data.data} />
        </>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className={styles.pagination}>
          <button
            type="button"
            className="button"
            disabled={page <= 1}
            onClick={() => setFilters({ page: String(page - 1) })}
          >
            Précédent
          </button>
          <span>
            Page {page} sur {totalPages}
          </span>
          <button
            type="button"
            className="button"
            disabled={page >= totalPages}
            onClick={() => setFilters({ page: String(page + 1) })}
          >
            Suivant
          </button>
        </nav>
      )}
    </>
  );
}
