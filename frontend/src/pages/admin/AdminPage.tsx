import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { adminLogin } from '../../api/admin';
import { errorMessage } from '../../api/errors';
import Icon, { type IconName } from '../../components/Icon';
import Logo from '../../components/Logo';
import ServerStatus from '../../components/ServerStatus';
import ToastProvider from '../../context/ToastProvider';
import {
  ADMIN_SIGNED_OUT,
  DEMO_ADMIN,
  forgetAdminToken,
  readAdminToken,
  saveAdminToken,
} from '../../utils/adminSession';
import CustomersPanel from './CustomersPanel';
import OrdersPanel from './OrdersPanel';
import OverviewPanel from './OverviewPanel';
import ProductsPanel from './ProductsPanel';
import styles from './Admin.module.css';

const TABS: { id: string; label: string; icon: IconName }[] = [
  { id: '', label: 'Tableau de bord', icon: 'grid' },
  { id: 'products', label: 'Produits', icon: 'box' },
  { id: 'orders', label: 'Commandes', icon: 'orders' },
  { id: 'customers', label: 'Clients', icon: 'person' },
];

function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [username, setUsername] = useState(DEMO_ADMIN.username);
  const [password, setPassword] = useState(DEMO_ADMIN.password);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      saveAdminToken(await adminLogin(username, password));
      onSignedIn();
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <main className={styles.signIn}>
      <form onSubmit={submit} className={styles.signInCard}>
        <Logo size={44} />
        <h1>Administration</h1>
        <p>Espace de démonstration : les identifiants sont déjà remplis.</p>
        <label>
          Identifiant
          <input
            value={username}
            autoComplete="off"
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            value={password}
            autoComplete="off"
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className={styles.formError}>
            {error}
          </p>
        )}
        <button type="submit" className="button primary" disabled={busy}>
          {busy ? 'Connexion…' : 'Se connecter'}
        </button>
        <Link to="/">← Retour à la boutique</Link>
      </form>
    </main>
  );
}

/** The back office at /admin: its own sign-in and frame, outside the shop's pages. */
export default function AdminPage() {
  const [signedIn, setSignedIn] = useState(() => readAdminToken() !== null);
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? '';

  useEffect(() => {
    const signOut = () => setSignedIn(false);
    window.addEventListener(ADMIN_SIGNED_OUT, signOut);
    return () => window.removeEventListener(ADMIN_SIGNED_OUT, signOut);
  }, []);

  const open = (id: string) => setParams(id ? { tab: id } : {});

  return (
    <ToastProvider>
      {!signedIn && <SignIn onSignedIn={() => setSignedIn(true)} />}
      {signedIn && (
        <div className={styles.frame}>
          <aside className={styles.side}>
            <p className={styles.brand}>
              <Logo size={26} mono />
              Administration
            </p>
            <nav aria-label="Administration">
              {TABS.map(({ id, label, icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={() => open(id)}
                >
                  <Icon name={icon} size={18} />
                  {label}
                </button>
              ))}
            </nav>
            <div className={styles.sideEnd}>
              <Link to="/">
                <Icon name="store" size={18} />
                Voir la boutique
              </Link>
              <button
                type="button"
                onClick={() => {
                  forgetAdminToken();
                  setSignedIn(false);
                }}
              >
                <Icon name="signOut" size={18} />
                Se déconnecter
              </button>
            </div>
          </aside>
          <main className={styles.content}>
            {tab === 'products' && <ProductsPanel />}
            {tab === 'orders' && <OrdersPanel />}
            {tab === 'customers' && <CustomersPanel />}
            {!['products', 'orders', 'customers'].includes(tab) && <OverviewPanel open={open} />}
          </main>
        </div>
      )}
      <ServerStatus />
    </ToastProvider>
  );
}
