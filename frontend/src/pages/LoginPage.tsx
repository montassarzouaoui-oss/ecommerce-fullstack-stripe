import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import * as authApi from '../api/auth';
import { ApiError, errorMessage } from '../api/errors';
import FormField from '../components/FormField';
import GoogleButton from '../components/GoogleButton';
import Icon from '../components/Icon';
import PasswordChecklist from '../components/PasswordChecklist';
import { ErrorMessage, Loading } from '../components/Status';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { useForm } from '../hooks/useForm';
import { useToast } from '../hooks/useToast';
import type { AuthSession } from '../types';
import { rememberGuest, safeNextPath } from '../utils/session';
import { accountErrors, type AccountValues } from '../utils/validation';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const { status, config, user, signIn } = useAuth();
  const { itemCount } = useCart();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [registering, setRegistering] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [takenEmail, setTakenEmail] = useState<string>();
  const form = useForm<AccountValues>(
    { name: '', email: '', password: '', confirmation: '' },
    (values) => {
      const errors = accountErrors(values, registering);
      // Reported by the API: shown on the field until the address changes.
      if (registering && takenEmail && values.email.trim() === takenEmail) {
        errors.email = 'Un compte utilise déjà cette adresse e-mail.';
      }
      return errors;
    },
  );

  const next = safeNextPath(params.get('next'));

  if (status === 'loading') return <Loading />;
  if (user) return <Navigate to={next} replace />;

  async function start(request: () => Promise<AuthSession>, email = '') {
    setSending(true);
    setError(null);
    try {
      const session = await request();
      await signIn(session);
      toast({ message: `Bienvenue, ${session.user.name} !` });
      // Once signed in, the redirect above takes over.
    } catch (reason) {
      if (reason instanceof ApiError && reason.code === 'EMAIL_TAKEN') setTakenEmail(email);
      else setError(errorMessage(reason));
    }
    setSending(false);
  }

  const send = form.submit((values) => {
    void start(
      () =>
        registering
          ? authApi.register(values.name, values.email, values.password)
          : authApi.login(values.email, values.password),
      values.email,
    );
  });

  /** Skips sign-in and goes where a guest can actually continue. */
  function continueAsGuest() {
    rememberGuest();
    // The account page needs an account: sending a guest there would bounce back here.
    const asked = next === '/account' ? '/' : next;
    toast({ message: 'Vous continuez en tant qu’invité.', kind: 'info' });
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

          <form onSubmit={send} className={styles.form} noValidate>
            {registering && (
              <FormField
                {...form.field('name')}
                label="Nom"
                autoComplete="name"
                maxLength={80}
                filter={(value) => value.replace(/[0-9_@#$%^&*()+=[\]{};:"\\|<>/?!]/g, '')}
              />
            )}
            <FormField
              {...form.field('email')}
              label="Adresse e-mail"
              type="email"
              autoComplete="email"
              maxLength={120}
            />
            <FormField
              {...form.field('password')}
              label="Mot de passe"
              type="password"
              autoComplete={registering ? 'new-password' : 'current-password'}
              maxLength={72}
            >
              {registering && <PasswordChecklist password={form.values.password} />}
            </FormField>
            {registering && (
              <FormField
                {...form.field('confirmation')}
                label="Confirmer le mot de passe"
                type="password"
                autoComplete="new-password"
                maxLength={72}
              />
            )}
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
              form.reset();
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
