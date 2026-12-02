import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { categoryOptions, categoryPath } from '../utils/categories';
import Icon from './Icon';
import Logo from './Logo';
import SearchBox from './SearchBox';
import styles from './Header.module.css';

// The first entry is the home page. Packs are reached from it, to keep the bar short.
const CATEGORIES = categoryOptions('Accueil')
  .filter(({ value }) => value !== 'packs')
  .map((option) => (option.value ? option : { ...option, icon: 'home' as const }));

/** Shortcuts to the categories, the one being browsed highlighted. */
function CategoryBar() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onDigital = pathname === '/digital';
  const onCatalog = pathname === '/';
  const category = params.get('category') ?? '';
  const promo = params.get('promo') === 'true';
  const incoming = params.get('incoming') === 'true';
  const listingAll = params.get('view') === 'all';
  const current = (selected: boolean) => (onCatalog && selected ? 'page' : undefined);

  return (
    <nav aria-label="Rayons" className={styles.categories}>
      {CATEGORIES.map(({ value, label, icon }) => (
        <Link
          key={value}
          to={categoryPath(value)}
          // "Everything" is not current while a special selection below is shown.
          aria-current={
            value === 'digital' && onDigital
              ? 'page'
              : // The home entry is not current on a list of products.
                current(value === category && !(value === '' && (promo || incoming || listingAll)))
          }
        >
          <Icon name={icon} size={17} />
          {label}
        </Link>
      ))}
      <Link to="/?incoming=true" aria-current={current(incoming && !category)}>
        <Icon name="truck" size={17} />
        En arrivage
      </Link>
      <Link to="/?promo=true" className={styles.deals} aria-current={current(promo && !category)}>
        <Icon name="tag" size={17} />
        Promotions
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
          {/* The mark alone: the name is read to screen readers and shown on hover. */}
          <Link
            to="/"
            className={styles.brand}
            aria-label="Boutique informatique, accueil"
            title="Accueil"
          >
            <Logo size={38} />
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
