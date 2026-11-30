import { Outlet } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import Header from './Header';
import NavRail from './NavRail';
import styles from './Layout.module.css';

/** Common frame of every page: title bar, navigation rail and content. */
export default function Layout() {
  const { itemCount } = useCart();

  return (
    <>
      <Header />
      <div className={styles.body}>
        <NavRail cartItemCount={itemCount} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </>
  );
}
