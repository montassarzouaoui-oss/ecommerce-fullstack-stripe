import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { initials } from '../utils/initials';
import styles from './AccountPage.module.css';

/** Only reachable through RequireAuth. */
export default function AccountPage() {
  const { user, signOut } = useAuth();
  const toast = useToast();
  if (!user) return null;

  return (
    <>
      <div className="page-header">
        <h1>Mon compte</h1>
      </div>

      <section className={`card ${styles.profile}`} aria-label="Profil">
        <span className={styles.avatar} aria-hidden="true">
          {initials(user.name)}
        </span>
        <dl>
          <dt>Nom</dt>
          <dd>{user.name}</dd>
          <dt>Adresse e-mail</dt>
          <dd>{user.email}</dd>
        </dl>
        <div className={styles.actions}>
          <Link to="/orders" className="button primary">
            <Icon name="orders" size={16} />
            Voir mes commandes
          </Link>
          <button
            type="button"
            className="button"
            onClick={() => {
              signOut();
              toast({ message: 'Vous êtes déconnecté.', kind: 'info' });
            }}
          >
            <Icon name="signOut" size={16} />
            Se déconnecter
          </button>
        </div>
      </section>
    </>
  );
}
