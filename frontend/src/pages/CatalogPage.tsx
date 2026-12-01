import { useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { listProducts, type ProductSort } from '../api/products';
import HomeBanner from '../components/HomeBanner';
import PriceFilter from '../components/PriceFilter';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import ProductList from '../components/ProductList';
import { EmptyState, ErrorMessage } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { CATEGORY_LABELS, isCategory } from '../utils/format';
import styles from './CatalogPage.module.css';

const FILTERS = [['', 'Tout'], ...Object.entries(CATEGORY_LABELS)];

const SORTS: [ProductSort | '', string][] = [
  ['', 'Pertinence'],
  ['price_asc', 'Prix croissant'],
  ['price_desc', 'Prix décroissant'],
  ['name', 'Nom (A à Z)'],
];

const isSort = (value: string | null): value is ProductSort =>
  SORTS.some(([sort]) => sort !== '' && sort === value);

/** A price in whole euros from the address, converted to cents. */
const toCents = (euros: string) => (/^\d{1,6}$/.test(euros) ? Number(euros) * 100 : undefined);

export default function CatalogPage() {
  // Filters live in the URL: they survive a reload and the back button.
  const [params, setParams] = useSearchParams();
  const rawCategory = params.get('category');
  const category = isCategory(rawCategory) ? rawCategory : undefined;
  const search = params.get('search') ?? '';
  const rawSort = params.get('sort');
  const sort = isSort(rawSort) ? rawSort : undefined;
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const inStock = params.get('inStock') === 'true';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const query = {
    category,
    search: search || undefined,
    sort,
    minPrice: toCents(min),
    maxPrice: toCents(max),
    inStock: inStock || undefined,
    page,
  };
  const { data, error, loading, reload } = useApiData(JSON.stringify(query), () =>
    listProducts(query),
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
  const filtered = [...params.keys()].length > 0;
  const heading = category ? CATEGORY_LABELS[category] : 'Tous les produits';

  return (
    <>
      {!filtered && <HomeBanner />}

      <div className={styles.layout}>
        <aside className={`card ${styles.sidebar}`} aria-label="Filtres">
          <div role="group" aria-label="Catégorie" className={styles.categories}>
            <p className={styles.filterTitle}>Rayon</p>
            {FILTERS.map(([value, label]) => {
              const selected = value === (category ?? '');
              return (
                <button
                  key={value}
                  type="button"
                  className={selected ? `${styles.option} ${styles.selected}` : styles.option}
                  aria-pressed={selected}
                  onClick={() => setFilters({ category: value })}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <PriceFilter
            key={`${min}|${max}`}
            min={min}
            max={max}
            onApply={(low, high) => setFilters({ min: low, max: high })}
          />

          <label className={styles.check}>
            <input
              type="checkbox"
              checked={inStock}
              onChange={(event) => setFilters({ inStock: event.target.checked ? 'true' : '' })}
            />
            En stock uniquement
          </label>

          {filtered && (
            <button type="button" className="button subtle" onClick={() => setParams({})}>
              Effacer les filtres
            </button>
          )}
        </aside>

        <section aria-labelledby="results">
          <div className={`card ${styles.toolbar}`}>
            <div>
              <h1 id="results">Catalogue</h1>
              <p>
                {heading}
                {search && ` · résultats pour « ${search} »`}
                {data && ` · ${data.pagination.total} produit(s)`}
              </p>
            </div>
            <label className={styles.sort}>
              Trier par
              <select
                value={sort ?? ''}
                onChange={(event) => setFilters({ sort: event.target.value })}
              >
                {SORTS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loading && <ProductGridSkeleton label="Chargement des produits…" />}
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
        </section>
      </div>
    </>
  );
}
