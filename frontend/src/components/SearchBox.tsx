import type { FormEvent } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from './Icon';
import styles from './SearchBox.module.css';

/** Catalog search, available from every page. The query lives in the URL. */
export default function SearchBox() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onCatalog = pathname === '/';
  const current = onCatalog ? (params.get('search') ?? '') : '';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('search') ?? '').trim();

    // On the catalog the category filter is kept; the page number starts again.
    const next = new URLSearchParams(onCatalog ? params : undefined);
    next.delete('page');
    if (value) next.set('search', value);
    else next.delete('search');

    navigate({ pathname: '/', search: next.toString() });
  }

  return (
    <form role="search" onSubmit={submit} className={styles.search}>
      <label htmlFor="search" className="visually-hidden">
        Rechercher
      </label>
      <span className={styles.icon}>
        <Icon name="search" size={16} />
      </span>
      {/* The key resets the field when the URL changes, e.g. with the back button. */}
      <input
        key={current}
        id="search"
        name="search"
        type="search"
        placeholder="Rechercher un produit"
        defaultValue={current}
      />
      <button type="submit" className="visually-hidden">
        Chercher
      </button>
    </form>
  );
}
