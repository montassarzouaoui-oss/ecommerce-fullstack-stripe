import { useEffect, useState } from 'react';
import Icon from './Icon';
import styles from './BackToTop.module.css';

/** Scrolled further than this, in pixels, the button appears. */
export const SHOW_AFTER = 400;

/** A floating button, bottom right, that goes back to the top of a long page. */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className={styles.button}
      aria-label="Retour en haut"
      title="Retour en haut"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    >
      <Icon name="arrowUp" size={22} />
    </button>
  );
}
