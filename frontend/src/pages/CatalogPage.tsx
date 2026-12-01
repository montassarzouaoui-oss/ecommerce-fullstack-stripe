import { useEffect } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { errorMessage } from '../api/errors';
import { getFacets, listProducts, type ProductSort } from '../api/products';
import Dropdown from '../components/Dropdown';
import FacetFilter from '../components/FacetFilter';
import HomeBanner from '../components/HomeBanner';
import Icon, { type IconName } from '../components/Icon';
import PriceFilter from '../components/PriceFilter';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import ProductList from '../components/ProductList';
import { EmptyState, ErrorMessage } from '../components/Status';
import { useApiData } from '../hooks/useApiData';
import { categoryOptions } from '../utils/categories';
import { CATEGORY_LABELS, isCategory } from '../utils/format';
import { parseSpecs, writeSpecs } from '../utils/specs';
import styles from './CatalogPage.module.css';

const FILTERS = categoryOptions('Tout');

const SORTS: { value: ProductSort | ''; label: string; icon: IconName }[] = [
  { value: '', label: 'Pertinence', icon: 'sort' },
  { value: 'price_asc', label: 'Prix croissant', icon: 'arrowUp' },
  { value: 'price_desc', label: 'Prix décroissant', icon: 'arrowDown' },
  { value: 'name', label: 'Nom (A à Z)', icon: 'letters' },
];

const isSort = (value: string | null): value is ProductSort =>
  SORTS.some((sort) => sort.value !== '' && sort.value === value);

/** A price in whole dinars from the address, converted to millimes. */
const toMillimes = (dinars: string) =>
  /^\d{1,5}$/.test(dinars) ? Number(dinars) * 1000 : undefined;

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
  const incoming = params.get('incoming') === 'true';
  const promo = params.get('promo') === 'true';
  const brands = (params.get('brand') ?? '').split(',').filter(Boolean);
  const specs = parseSpecs(params.get('specs') ?? '');
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

  const query = {
    category,
    search: search || undefined,
    sort,
    minPrice: toMillimes(min),
    maxPrice: toMillimes(max),
    inStock: inStock || undefined,
    incoming: incoming || undefined,
    promo: promo || undefined,
    brand: brands.join(',') || undefined,
    specs: writeSpecs(specs) || undefined,
    page,
  };
  const { data, error, loading, reload } = useApiData(JSON.stringify(query), () =>
    listProducts(query),
  );

  // Optional: without them the other filters still work.
  const { data: facets } = useApiData(`facets|${category ?? ''}`, async () => getFacets(category));

  // A ticked brand that sells nothing in this category could not be seen, nor unticked
  // in the list: it is dropped as soon as the category's brands are known.
  const missing = facets
    ? brands.filter((brand) => !facets.brands.some(({ value }) => value === brand)).join(',')
    : '';
  useEffect(() => {
    if (!missing) return;
    const gone = missing.split(',');
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        const kept = (next.get('brand') ?? '').split(',').filter((brand) => !gone.includes(brand));
        if (kept.length > 0) next.set('brand', kept.join(','));
        else next.delete('brand');
        next.delete('page');
        return next;
      },
      // Not a step of its own in the history: "back" must not bring the brand back.
      { replace: true },
    );
  }, [missing, setParams]);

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

  const chooseSpec = (name: string, values: string[]) =>
    setFilters({ specs: writeSpecs({ ...specs, [name]: values }) });

  const totalPages = data?.pagination.totalPages ?? 0;
  const filtered = [...params.keys()].length > 0;
  let everything = 'Tous les produits';
  if (incoming) everything = 'En arrivage';
  if (promo) everything = 'Promotions';
  const heading = category ? CATEGORY_LABELS[category] : everything;

  // What currently narrows the list, each removable on its own.
  const active: { label: string; clear: Record<string, string> }[] = [];
  if (category) active.push({ label: CATEGORY_LABELS[category], clear: { category: '' } });
  if (search) active.push({ label: `« ${search} »`, clear: { search: '' } });
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    let label = `${min} DT à ${max} DT`;
    if (query.minPrice === undefined) label = `Jusqu’à ${max} DT`;
    if (query.maxPrice === undefined) label = `À partir de ${min} DT`;
    active.push({ label, clear: { min: '', max: '' } });
  }
  if (inStock) active.push({ label: 'En stock', clear: { inStock: '' } });
  if (incoming) active.push({ label: 'En arrivage', clear: { incoming: '' } });
  if (promo) active.push({ label: 'En promotion', clear: { promo: '' } });

  for (const brand of brands) {
    const others = brands.filter((other) => other !== brand);
    active.push({ label: brand, clear: { brand: others.join(',') } });
  }
  for (const [name, values] of Object.entries(specs)) {
    for (const value of values) {
      const others = values.filter((other) => other !== value);
      active.push({
        label: `${name} : ${value}`,
        clear: { specs: writeSpecs({ ...specs, [name]: others }) },
      });
    }
  }

  // Gift cards have their own page; this one only searches among them.
  if (category === 'digital' && !search) return <Navigate to="/digital" replace />;

  return (
    <>
      {!filtered && <HomeBanner />}

      <div className={styles.layout}>
        <aside className={`card ${styles.sidebar}`} aria-label="Filtres">
          <div className={styles.sidebarTitle}>
            <h2>
              <Icon name="filter" size={18} />
              Filtres
            </h2>
            {active.length > 0 && <span className={styles.badge}>{active.length}</span>}
          </div>

          <div role="group" aria-label="Catégorie" className={styles.categories}>
            <p className={styles.filterTitle}>Rayon</p>
            {FILTERS.map(({ value, label, icon }) => {
              const selected = value === (category ?? '');
              return (
                <button
                  key={value}
                  type="button"
                  className={selected ? `${styles.option} ${styles.selected}` : styles.option}
                  aria-pressed={selected}
                  onClick={() => setFilters({ category: value, specs: '' })}
                >
                  <span className={styles.optionIcon}>
                    <Icon name={icon} size={18} />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>

          <PriceFilter
            min={min}
            max={max}
            onApply={(low, high) => setFilters({ min: low, max: high })}
          />

          {facets && facets.brands.length > 0 && (
            <FacetFilter
              title="Marque"
              open
              values={facets.brands}
              selected={brands}
              onChange={(selected) => setFilters({ brand: selected.join(',') })}
            />
          )}
          {/* Technical filters make sense within one category. */}
          {category &&
            facets?.specs.map(({ name, values }) => (
              <FacetFilter
                key={`${category}|${name}`}
                title={name}
                values={values}
                selected={specs[name] ?? []}
                onChange={(selected) => chooseSpec(name, selected)}
              />
            ))}

          <label className={styles.check}>
            En promotion
            <input
              type="checkbox"
              checked={promo}
              onChange={(event) => setFilters({ promo: event.target.checked ? 'true' : '' })}
            />
          </label>

          <label className={styles.check}>
            En stock uniquement
            <input
              type="checkbox"
              checked={inStock}
              onChange={(event) =>
                setFilters({ inStock: event.target.checked ? 'true' : '', incoming: '' })
              }
            />
          </label>

          <label className={styles.check}>
            En arrivage uniquement
            <input
              type="checkbox"
              checked={incoming}
              onChange={(event) =>
                setFilters({ incoming: event.target.checked ? 'true' : '', inStock: '' })
              }
            />
          </label>

          {filtered && (
            <button type="button" className="button" onClick={() => setParams({})}>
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
            <div className={styles.sort}>
              <label htmlFor="sort">Trier par</label>
              <Dropdown
                id="sort"
                variant="inline"
                options={SORTS}
                value={sort ?? ''}
                onChange={(value) => setFilters({ sort: value })}
              />
            </div>
          </div>

          {active.length > 0 && (
            <ul className={styles.chips} aria-label="Filtres actifs">
              {active.map(({ label, clear }) => (
                <li key={label}>
                  <button
                    type="button"
                    aria-label={`Retirer le filtre ${label}`}
                    onClick={() => setFilters(clear)}
                  >
                    {label}
                    <Icon name="close" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}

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
