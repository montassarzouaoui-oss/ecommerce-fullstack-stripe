import { Outlet } from 'react-router-dom';
import { useCartItemCount } from '../hooks/useCartItemCount';
import Header from './Header';

/** Common frame of every page. */
export default function Layout() {
  const cartItemCount = useCartItemCount();

  return (
    <>
      <Header cartItemCount={cartItemCount} />
      <main className="content">
        <Outlet />
      </main>
    </>
  );
}
