import { useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listProducts } from '../api/products';
import ProductList from '../components/ProductList';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { CATEGORY_LABELS, isCategory } from '../utils/format';
import styles from './CatalogPage.module.css';

const FILTERS = [['', 'Tout'], ...Object.entries(CATEGORY_LABELS)];

export default function CatalogPage() {
  // Filters live in the URL: they survive a reload and the back button.
  // The search field is in the title bar.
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

  const totalPages = data?.pagination.totalPages ?? 0;

  return (
    <>
      <div className="page-header">
        <h1>Catalogue</h1>
        <p>
          {search
            ? `Résultats pour « ${search} »`
            : 'Ordinateurs, écrans, composants et accessoires'}
          {data && data.data.length > 0 && ` · ${data.pagination.total} produit(s)`}
        </p>
      </div>

      <div role="group" aria-label="Catégorie" className={styles.filters}>
        {FILTERS.map(([value, label]) => {
          const selected = value === (category ?? '');
          return (
            <button
              key={value}
              type="button"
              className={selected ? `${styles.chip} ${styles.selected}` : styles.chip}
              aria-pressed={selected}
              onClick={() => setFilters({ category: value })}
            >
              {label}
            </button>
          );
        })}
      </div>

      {loading && <Loading label="Chargement des produits…" />}
      {!!error && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}

      {data && data.data.length === 0 && (
        <EmptyState title="Aucun produit trouvé." icon="search">
          <button type="button" className="button" onClick={() => setParams({})}>
            Voir tout le catalogue
          </button>
        </EmptyState>
      )}

      {data && data.data.length > 0 && <ProductList products={data.data} />}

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
