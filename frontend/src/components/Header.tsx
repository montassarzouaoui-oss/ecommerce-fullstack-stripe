import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { categoryOptions } from '../utils/categories';
import Icon from './Icon';
import Logo from './Logo';
import SearchBox from './SearchBox';
import styles from './Header.module.css';

const CATEGORIES = categoryOptions('Tous les produits');

/** Shortcuts to the categories, the one being browsed highlighted. */
function CategoryBar() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onCatalog = pathname === '/';
  const category = params.get('category') ?? '';
  const deals = params.get('inStock') === 'true' && params.get('sort') === 'price_asc';
  const incoming = params.get('incoming') === 'true';
  const current = (selected: boolean) => (onCatalog && selected ? 'page' : undefined);

  return (
    <nav aria-label="Rayons" className={styles.categories}>
      {CATEGORIES.map(({ value, label, icon }) => (
        <Link
          key={value}
          to={value ? `/?category=${value}` : '/'}
          // "Everything" is not current while a special selection below is shown.
          aria-current={current(value === category && !(value === '' && (deals || incoming)))}
        >
          <Icon name={icon} size={17} />
          {label}
        </Link>
      ))}
      <Link to="/?incoming=true" aria-current={current(incoming && !category)}>
        <Icon name="truck" size={17} />
        En arrivage
      </Link>
      <Link
        to="/?inStock=true&sort=price_asc"
        className={styles.deals}
        aria-current={current(deals && !category)}
      >
        <Icon name="tag" size={17} />
        Petits prix en stock
      </Link>
    </nav>
  );
}

/** Brand, search, account, orders and cart; then the category bar. */
export default function Header() {
  const { config, user } = useAuth();
  const { itemCount } = useCart();

  return (
    <header className={styles.header}>
      <div className={styles.topbar}>
        <div className={styles.bar}>
          <Link to="/" className={styles.brand}>
            <Logo size={22} mono />
            <span className={styles.name}>Boutique informatique</span>
          </Link>

          <div className={styles.search}>
            <SearchBox />
          </div>

          <nav aria-label="Navigation principale" className={styles.links}>
            {user && (
              <NavLink to="/account" className={styles.link} aria-label={`Bonjour ${user.name}`}>
                <Icon name="person" size={18} />
                <span className={styles.text}>{user.name}</span>
              </NavLink>
            )}
            {!user && config.enabled && (
              <NavLink to="/login" className={styles.link} aria-label="Se connecter">
                <Icon name="person" size={18} />
                <span className={styles.text}>Se connecter</span>
              </NavLink>
            )}
            <NavLink to="/orders" className={styles.link} aria-label="Mes commandes">
              <Icon name="orders" size={18} />
              <span className={styles.text}>Mes commandes</span>
            </NavLink>
            <NavLink
              to="/cart"
              className={`${styles.link} ${styles.cart}`}
              aria-label={`Panier, ${itemCount} article(s)`}
            >
              <Icon name="bag" size={20} />
              {/* The key replays the animation each time the number changes. */}
              <span key={itemCount} className={styles.count}>
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            </NavLink>
          </nav>
        </div>
      </div>

      <CategoryBar />
    </header>
  );
}
