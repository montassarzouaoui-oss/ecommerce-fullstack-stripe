import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { CATEGORY_LABELS } from '../utils/format';
import Icon from './Icon';
import SearchBox from './SearchBox';
import styles from './Header.module.css';

/** Brand, search, account, orders and cart; then a bar of shortcuts to the categories. */
export default function Header() {
  const { config, user } = useAuth();
  const { itemCount } = useCart();

  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link to="/" className={styles.brand}>
          <span className={styles.logo}>
            <Icon name="box" size={20} />
          </span>
          <span className={styles.name}>Boutique informatique</span>
        </Link>

        <div className={styles.search}>
          <SearchBox />
        </div>

        <nav aria-label="Navigation principale" className={styles.links}>
          {user && (
            <NavLink to="/account" className={styles.link} aria-label={`Bonjour ${user.name}`}>
              <span className={styles.small}>Bonjour {user.name}</span>
              <span className={styles.strong}>Mon compte</span>
            </NavLink>
          )}
          {!user && config.enabled && (
            <NavLink to="/login" className={styles.link} aria-label="Se connecter">
              <span className={styles.small}>Bonjour, identifiez-vous</span>
              <span className={styles.strong}>
                <Icon name="person" size={18} />
                <span className={styles.wideOnly}>Compte</span>
              </span>
            </NavLink>
          )}
          <NavLink to="/orders" className={styles.link} aria-label="Mes commandes">
            <span className={styles.small}>Suivi</span>
            <span className={styles.strong}>
              <Icon name="orders" size={18} />
              <span className={styles.wideOnly}>Mes commandes</span>
            </span>
          </NavLink>
          <NavLink
            to="/cart"
            className={`${styles.link} ${styles.cart}`}
            aria-label={`Panier, ${itemCount} article(s)`}
          >
            <span className={styles.cartIcon}>
              <Icon name="cart" size={28} />
              {/* The key replays the animation each time the number changes. */}
              <span key={itemCount} className={styles.count}>
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            </span>
            <span className={styles.wideOnly}>Panier</span>
          </NavLink>
        </nav>
      </div>

      <nav aria-label="Rayons" className={styles.categories}>
        <Link to="/">Tous les produits</Link>
        {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
          <Link key={value} to={`/?category=${value}`}>
            {label}
          </Link>
        ))}
        <Link to="/?inStock=true&sort=price_asc">Petits prix en stock</Link>
      </nav>
    </header>
  );
}
