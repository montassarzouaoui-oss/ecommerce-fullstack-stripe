import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import ToastProvider from '../context/ToastProvider';
import { categoryPath } from '../utils/categories';
import { CATEGORY_LABELS } from '../utils/format';
import Header from './Header';
import styles from './Layout.module.css';
import ServerStatus from './ServerStatus';

/** Common frame of every page: header, content, footer and notifications. */
export default function Layout() {
  const { pathname } = useLocation();

  // A new page starts at the top.
  useEffect(() => {
    document.documentElement.scrollTop = 0;
  }, [pathname]);

  return (
    <ToastProvider>
      <Header />
      <main className={styles.content}>
        <Outlet />
      </main>
      <footer className={styles.footer}>
        <button
          type="button"
          className={styles.top}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Retour en haut
        </button>
        <div className={styles.columns}>
          <div>
            <h2>Rayons</h2>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <Link key={value} to={categoryPath(value)}>
                {label}
              </Link>
            ))}
          </div>
          <div>
            <h2>Votre commande</h2>
            <Link to="/cart">Voir le panier</Link>
            <Link to="/orders">Suivre une commande</Link>
          </div>
          <div>
            <h2>Paiement</h2>
            <p>Paiement sécurisé par Stripe.</p>
            <p>Mode test : aucune somme n’est débitée.</p>
          </div>
        </div>
        <p className={styles.legal}>Boutique informatique · projet universitaire</p>
      </footer>
      <ServerStatus />
    </ToastProvider>
  );
}
