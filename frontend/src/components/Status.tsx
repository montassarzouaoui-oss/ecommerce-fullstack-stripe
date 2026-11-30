// Shared loading, error and empty states.
import type { ReactNode } from 'react';
import Icon, { type IconName } from './Icon';
import styles from './Status.module.css';

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <p role="status" className={styles.loading}>
      <span className={styles.spinner} aria-hidden="true" />
      {label}
    </p>
  );
}

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div role="alert" className={styles.error}>
      <Icon name="warning" />
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  icon?: IconName;
  children?: ReactNode;
}

export function EmptyState({ title, icon = 'box', children }: EmptyStateProps) {
  return (
    <div className={`card ${styles.empty}`}>
      <span className={styles.emptyIcon}>
        <Icon name={icon} size={28} />
      </span>
      <p>
        <strong>{title}</strong>
      </p>
      {children}
    </div>
  );
}
