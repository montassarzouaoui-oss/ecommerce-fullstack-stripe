import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { categoryOptions } from '../utils/categories';
import { initials } from '../utils/initials';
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
  const current = (selected: boolean) => (onCatalog && selected ? 'page' : undefined);

  return (
    <nav aria-label="Rayons" className={styles.categories}>
      {CATEGORIES.map(({ value, label, icon }) => (
        <Link
          key={value}
          to={value ? `/?category=${value}` : '/'}
          // "Everything" is not current while the special selection below is shown.
          aria-current={current(value === category && !(value === '' && deals))}
        >
          <Icon name={icon} size={17} />
          {label}
        </Link>
      ))}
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
      <div className={styles.bar}>
        <Link to="/" className={styles.brand}>
          <Logo size={44} />
          <span className={styles.name}>
            Boutique <span>informatique</span>
          </span>
        </Link>

        <div className={styles.search}>
          <SearchBox />
        </div>

        <nav aria-label="Navigation principale" className={styles.links}>
          {user && (
            <NavLink to="/account" className={styles.link} aria-label={`Bonjour ${user.name}`}>
              <span className={styles.bubble} aria-hidden="true">
                {initials(user.name)}
              </span>
              <span className={styles.text}>
                <span className={styles.small}>Bonjour {user.name}</span>
                <span className={styles.strong}>Mon compte</span>
              </span>
            </NavLink>
          )}
          {!user && config.enabled && (
            <NavLink to="/login" className={styles.link} aria-label="Se connecter">
              <span className={styles.bubble}>
                <Icon name="person" size={20} />
              </span>
              <span className={styles.text}>
                <span className={styles.small}>Identifiez-vous</span>
                <span className={styles.strong}>Compte</span>
              </span>
            </NavLink>
          )}
          <NavLink to="/orders" className={styles.link} aria-label="Mes commandes">
            <span className={styles.bubble}>
              <Icon name="orders" size={20} />
            </span>
            <span className={styles.text}>
              <span className={styles.small}>Suivi</span>
              <span className={styles.strong}>Mes commandes</span>
            </span>
          </NavLink>
          <NavLink
            to="/cart"
            className={`${styles.link} ${styles.cart}`}
            aria-label={`Panier, ${itemCount} article(s)`}
          >
            <span className={styles.cartIcon}>
              <Icon name="cart" size={24} />
              {/* The key replays the animation each time the number changes. */}
              <span key={itemCount} className={styles.count}>
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            </span>
            <span className={styles.cartLabel}>Panier</span>
          </NavLink>
        </nav>
      </div>

      <CategoryBar />
    </header>
  );
}
