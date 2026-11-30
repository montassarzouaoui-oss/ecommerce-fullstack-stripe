import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { initials } from '../utils/initials';
import Icon from './Icon';
import SearchBox from './SearchBox';
import styles from './Header.module.css';

/** Title bar: brand, search and account. */
export default function Header() {
  const { config, user } = useAuth();

  return (
    <header className={styles.bar}>
      <Link to="/" className={styles.brand}>
        <span className={styles.logo}>
          <Icon name="box" size={18} />
        </span>
        <span className={styles.name}>Boutique informatique</span>
      </Link>

      <div className={styles.middle}>
        <SearchBox />
      </div>

      <div className={styles.account}>
        {user && (
          <NavLink to="/account" className={styles.user} aria-label={`Bonjour ${user.name}`}>
            <span className={styles.userName}>{user.name}</span>
            <span className={styles.avatar} aria-hidden="true">
              {initials(user.name)}
            </span>
          </NavLink>
        )}
        {!user && config.enabled && (
          <NavLink to="/login" className={styles.signIn} aria-label="Se connecter">
            <Icon name="person" size={18} />
            <span className={styles.signInText}>Se connecter</span>
          </NavLink>
        )}
      </div>
    </header>
  );
}
