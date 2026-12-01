import { passwordChecks } from '../utils/validation';
import Icon from './Icon';
import styles from './PasswordChecklist.module.css';

/** The password rules, ticked off while typing. */
export default function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className={styles.list} aria-label="Règles du mot de passe">
      {passwordChecks(password).map(({ label, met }) => (
        <li key={label} className={met ? styles.met : undefined}>
          <Icon name={met ? 'check' : 'minus'} size={14} />
          {label}
          <span className="visually-hidden">{met ? ' : respecté' : ' : à respecter'}</span>
        </li>
      ))}
    </ul>
  );
}
