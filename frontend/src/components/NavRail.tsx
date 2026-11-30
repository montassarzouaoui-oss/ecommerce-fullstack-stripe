import { NavLink } from 'react-router-dom';
import Icon, { type IconName } from './Icon';
import styles from './NavRail.module.css';

interface Item {
  to: string;
  label: string;
  icon: IconName;
  accessibleName?: string;
  badge?: number;
}

/** Main navigation: a rail on the left, a tab bar at the bottom of small screens. */
export default function NavRail({ cartItemCount }: { cartItemCount: number }) {
  const items: Item[] = [
    { to: '/', label: 'Catalogue', icon: 'store' },
    { to: '/orders', label: 'Mes commandes', icon: 'orders' },
    {
      to: '/cart',
      label: 'Panier',
      icon: 'cart',
      accessibleName: `Panier, ${cartItemCount} article(s)`,
      badge: cartItemCount,
    },
  ];

  return (
    <nav aria-label="Navigation principale" className={styles.rail}>
      {items.map(({ to, label, icon, accessibleName, badge }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          aria-label={accessibleName}
          className={({ isActive }) => (isActive ? `${styles.item} ${styles.active}` : styles.item)}
        >
          <span className={styles.icon}>
            <Icon name={icon} size={22} />
            {!!badge && (
              <span className={styles.badge} aria-hidden="true">
                {badge > 99 ? '99+' : badge}
              </span>
            )}
          </span>
          <span className={styles.label}>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
