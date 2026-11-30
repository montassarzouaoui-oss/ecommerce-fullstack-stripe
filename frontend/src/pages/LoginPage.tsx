import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import * as authApi from '../api/auth';
import { errorMessage } from '../api/errors';
import GoogleButton from '../components/GoogleButton';
import Icon from '../components/Icon';
import { ErrorMessage, Loading } from '../components/Status';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import type { AuthSession } from '../types';
import { rememberGuest, safeNextPath } from '../utils/session';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { status, config, user, signIn } = useAuth();
  const { itemCount } = useCart();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [registering, setRegistering] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const next = safeNextPath(params.get('next'));

  if (status === 'loading') return <Loading />;
  if (user) return <Navigate to={next} replace />;

  async function start(request: () => Promise<AuthSession>) {
    setSending(true);
    setError(null);
    try {
      await signIn(await request());
      // Once signed in, the redirect above takes over.
    } catch (reason) {
      setError(errorMessage(reason));
    }
    setSending(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '');

    void start(() =>
      registering
        ? authApi.register(field('name'), field('email'), field('password'))
        : authApi.login(field('email'), field('password')),
    );
  }

  /** Skips sign-in and goes where a guest can actually continue. */
  function continueAsGuest() {
    rememberGuest();
    // The account page needs an account: sending a guest there would bounce back here.
    const asked = next === '/account' ? '/' : next;
    // With products waiting in the cart, go straight on with the order.
    navigate(asked === '/' && itemCount > 0 ? '/checkout' : asked);
  }

  return (
    <div className={`card ${styles.page}`}>
      <span className={styles.logo}>
        <Icon name="box" size={28} />
      </span>
      <h1>{registering ? 'Créer un compte' : 'Se connecter'}</h1>

      {!config.enabled && <p>La connexion à un compte n’est pas disponible pour le moment.</p>}

      {config.enabled && (
        <>
          {error && <ErrorMessage message={error} />}

          <form onSubmit={submit} className={styles.form}>
            {registering && (
              <label>
                Nom
                <input name="name" autoComplete="name" required maxLength={80} />
              </label>
            )}
            <label>
              Adresse e-mail
              <input name="email" type="email" autoComplete="email" required />
            </label>
            <label>
              Mot de passe
              <input
                name="password"
                type="password"
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 8 : undefined}
                required
              />
              {registering && <small>Au moins 8 caractères.</small>}
            </label>
            <button type="submit" className="button primary" disabled={sending}>
              {registering ? 'Créer mon compte' : 'Connexion'}
            </button>
          </form>

          <button
            type="button"
            className={styles.switch}
            onClick={() => {
              setRegistering(!registering);
              setError(null);
            }}
          >
            {registering ? 'J’ai déjà un compte' : 'Créer un compte'}
          </button>

          {config.googleClientId && (
            <GoogleButton
              clientId={config.googleClientId}
              onCredential={(credential) => void start(() => authApi.loginWithGoogle(credential))}
            />
          )}
        </>
      )}

      <p className={styles.or}>ou</p>
      <button type="button" className="button" onClick={continueAsGuest}>
        Continuer en tant qu’invité
      </button>
    </div>
  );
}
