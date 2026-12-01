import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Icon, { type IconName } from '../components/Icon';
import { ToastContext, type ToastKind, type ToastOptions } from './toastContext';
import styles from './ToastProvider.module.css';

export const TOAST_DURATION_MS = 5000;
const MAX_VISIBLE = 3;

const ICONS: Record<ToastKind, IconName> = { success: 'check', error: 'warning', info: 'info' };

interface Toast extends ToastOptions {
  id: number;
}

/** Short notifications in a corner of the screen. They leave by themselves. */
export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  const dismiss = useCallback(
    (id: number) => setToasts((list) => list.filter((toast) => toast.id !== id)),
    [],
  );

  const show = useCallback(
    (options: ToastOptions) => {
      nextId.current += 1;
      const id = nextId.current;
      // The same message is not stacked twice.
      setToasts((list) =>
        [...list.filter((toast) => toast.message !== options.message), { ...options, id }].slice(
          -MAX_VISIBLE,
        ),
      );
      timers.current.add(setTimeout(() => dismiss(id), TOAST_DURATION_MS));
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Always present, so that screen readers announce what is added to it. */}
      <div className={styles.stack} role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map(({ id, message, kind = 'success', action }) => (
          <div key={id} className={`${styles.toast} ${styles[kind]}`}>
            <span className={styles.icon}>
              <Icon name={ICONS[kind]} size={16} />
            </span>
            <p>{message}</p>
            {action && (
              <button
                type="button"
                className={styles.action}
                onClick={() => {
                  dismiss(id);
                  action.run();
                }}
              >
                {action.label}
              </button>
            )}
            <button
              type="button"
              className={styles.close}
              aria-label="Fermer la notification"
              onClick={() => dismiss(id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
