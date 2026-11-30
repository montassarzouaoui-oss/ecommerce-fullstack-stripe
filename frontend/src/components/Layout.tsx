import { Outlet } from 'react-router-dom';
import { useCart } from '../hooks/useCart';
import Header from './Header';

/** Common frame of every page. */
export default function Layout() {
  const { itemCount } = useCart();

  return (
    <>
      <Header cartItemCount={itemCount} />
      <main className="content">
        <Outlet />
      </main>
    </>
  );
}
