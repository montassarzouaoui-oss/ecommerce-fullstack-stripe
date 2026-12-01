import { useEffect, useState } from 'react';
import { useServerStatus, type ServerPhase } from '../hooks/useServerStatus';
import { formatDuration } from '../utils/format';
import Icon from './Icon';
import styles from './ServerStatus.module.css';

/** How long the "ready" message stays open after a wait. */
export const READY_MESSAGE_MS = 6000;

const TITLES: Record<ServerPhase, string> = {
  checking: 'Connexion au serveur…',
  waking: 'Le serveur se réveille…',
  online: 'Serveur en ligne',
  degraded: 'Base de données indisponible',
  offline: 'Serveur injoignable',
  asleep: 'Serveur probablement en veille',
};

/** Phases that open the panel by themselves: the visitor should know why it is slow. */
const ALERTS: ServerPhase[] = ['waking', 'degraded', 'offline'];

/** A small floating widget: is the API awake, and if not, how long is left? */
export default function ServerStatus() {
  const { phase, health, elapsed, estimate, wokeIn, check } = useServerStatus();
  // Opened by the visitor: stays open until they close it.
  const [pinned, setPinned] = useState(false);
  // An automatic message the visitor closed, or that has been shown long enough.
  const [dismissed, setDismissed] = useState(false);
  const [shownPhase, setShownPhase] = useState(phase);

  // Each new phase may speak again.
  if (shownPhase !== phase) {
    setShownPhase(phase);
    setDismissed(false);
  }

  const justWoke = phase === 'online' && wokeIn !== undefined;

  useEffect(() => {
    if (!justWoke) return;
    const timer = window.setTimeout(() => setDismissed(true), READY_MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [justWoke]);

  const open = pinned || (!dismissed && (ALERTS.includes(phase) || justWoke));
  const setOpen = (value: boolean) => {
    setPinned(value);
    setDismissed(!value);
  };

  const remaining = estimate - elapsed;
  // Never full before the server really answers.
  const progress = Math.min(95, Math.round((elapsed / estimate) * 100));

  return (
    <section className={styles.widget} aria-label="État du serveur" data-phase={phase}>
      {open && (
        <div className={styles.panel}>
          <div className={styles.heading}>
            <p aria-live="polite">{justWoke ? 'Serveur prêt' : TITLES[phase]}</p>
            <button type="button" aria-label="Réduire" onClick={() => setOpen(false)}>
              <Icon name="close" size={16} />
            </button>
          </div>

          {phase === 'waking' && (
            <>
              <p>
                L’hébergement gratuit met le serveur en veille après 15 minutes sans visite. Il
                redémarre maintenant.
              </p>
              <div
                className={styles.track}
                role="progressbar"
                aria-label="Réveil du serveur"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div style={{ width: `${progress}%` }} />
              </div>
              <p className={styles.timing}>
                <span>Attente : {formatDuration(elapsed)}</span>
                <span>
                  {remaining > 0
                    ? `Encore environ ${formatDuration(remaining)}`
                    : 'Plus long que d’habitude…'}
                </span>
              </p>
            </>
          )}

          {justWoke && <p>Réveillé en {formatDuration(wokeIn)}. Vous pouvez continuer.</p>}
          {phase === 'degraded' && (
            <p>Le serveur répond, mais pas sa base de données. Nouvel essai automatique.</p>
          )}
          {phase === 'offline' && <p>Aucune réponse. Vérifiez votre connexion, puis réessayez.</p>}
          {phase === 'asleep' && (
            <p>Aucune activité depuis 15 minutes. La prochaine action le réveillera.</p>
          )}

          {health && (phase === 'online' || phase === 'asleep') && (
            <dl className={styles.details}>
              <dt>Version déployée</dt>
              <dd>{health.version ?? 'locale'}</dd>
              <dt>Base de données</dt>
              <dd>{health.database === 'connected' ? 'connectée' : 'déconnectée'}</dd>
              {phase === 'online' && (
                <>
                  <dt>Durée de marche</dt>
                  <dd>{formatDuration(health.uptime)}</dd>
                </>
              )}
            </dl>
          )}

          {['online', 'offline', 'asleep'].includes(phase) && (
            <button type="button" className={styles.action} onClick={check}>
              {phase === 'online' ? 'Vérifier à nouveau' : 'Réveiller le serveur'}
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        className={styles.pill}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.dot} aria-hidden="true" />
        {TITLES[phase]}
        {phase === 'waking' && <span aria-hidden="true">{formatDuration(elapsed)}</span>}
      </button>
    </section>
  );
}
