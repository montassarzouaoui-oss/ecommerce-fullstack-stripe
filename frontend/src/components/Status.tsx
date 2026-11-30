// Shared loading, error and empty states.
import type { ReactNode } from 'react';
import styles from './Status.module.css';

export function Loading({ label = 'Chargement…' }: { label?: string }) {
  return (
    <p role="status" className={styles.box}>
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
    <div role="alert" className={`${styles.box} ${styles.error}`}>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Réessayer
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className={styles.box}>
      <p>
        <strong>{title}</strong>
      </p>
      {children}
    </div>
  );
}
