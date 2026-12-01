import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { listProducts } from '../api/products';
import type { Product } from '../types';
import { CATEGORY_LABELS, formatPrice, isCategory } from '../utils/format';
import { suggest } from '../utils/search';
import Icon from './Icon';
import styles from './SearchBox.module.css';

/** Catalog search with a category selector and suggestions while typing. */
function SearchForm({ initial, initialCategory }: { initial: string; initialCategory: string }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const [query, setQuery] = useState(initial);
  const [category, setCategory] = useState(initialCategory);
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const requested = useRef(false);

  const suggestions = open && query.trim().length >= 2 ? suggest(products, query) : [];

  /** The catalog is small: it is fetched once, then filtered as the user types. */
  async function loadProducts() {
    if (requested.current) return;
    requested.current = true;
    try {
      setProducts((await listProducts({ limit: 100 })).data);
    } catch {
      // Suggestions are optional: the search itself still works.
      requested.current = false;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOpen(false);
    // On the catalog the other filters are kept; the page number starts again.
    const next = new URLSearchParams(pathname === '/' ? params : undefined);
    next.delete('page');
    for (const [name, value] of [
      ['search', query.trim()],
      ['category', category],
    ]) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    navigate({ pathname: '/', search: next.toString() });
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={styles.search}
      onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}
      onBlur={(event) => {
        // Stays open while the focus moves to a suggestion.
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <select
        aria-label="Rayon de recherche"
        className={styles.scope}
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      >
        <option value="">Tout</option>
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <label htmlFor="search" className="visually-hidden">
        Rechercher
      </label>
      <input
        id="search"
        type="search"
        placeholder="Rechercher un produit"
        autoComplete="off"
        maxLength={100}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (event.target.value.trim().length >= 2) void loadProducts();
        }}
      />
      <button type="submit" className={styles.go} aria-label="Chercher">
        <Icon name="search" size={20} />
      </button>

      {suggestions.length > 0 && (
        <ul className={styles.suggestions} aria-label="Suggestions">
          {suggestions.map((product) => (
            <li key={product.id}>
              <Link to={`/products/${product.id}`} onClick={() => setOpen(false)}>
                <img src={product.imageUrl} alt="" width="48" height="32" />
                <span>{product.name}</span>
                <strong>{formatPrice(product.price)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

export default function SearchBox() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onCatalog = pathname === '/';
  const search = onCatalog ? (params.get('search') ?? '') : '';
  const rawCategory = onCatalog ? params.get('category') : null;
  const category = isCategory(rawCategory) ? rawCategory : '';

  // The key resets the fields when the address changes, e.g. with the back button.
  return <SearchForm key={`${search}|${category}`} initial={search} initialCategory={category} />;
}
