import { useEffect, useRef, useState } from 'react';
import { loadGoogleIdentity } from '../utils/google';

interface GoogleButtonProps {
  clientId: string;
  /** Receives the ID token that proves who signed in. */
  onCredential: (credential: string) => void;
}

/** Google's own sign-in button. The password is typed on Google's page, never here. */
export default function GoogleButton({ clientId, onCredential }: GoogleButtonProps) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let active = true;
    loadGoogleIdentity().then(
      (identity) => {
        if (!active || !container.current) return;
        identity.initialize({
          client_id: clientId,
          callback: ({ credential }) => callback.current(credential),
        });
        identity.renderButton(container.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          locale: 'fr',
        });
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [clientId]);

  if (failed) return <p role="alert">La connexion Google est indisponible pour le moment.</p>;
  return <div ref={container} data-testid="google-button" />;
}
