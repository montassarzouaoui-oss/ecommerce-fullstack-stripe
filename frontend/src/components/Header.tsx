import { Link, NavLink } from 'react-router-dom';

export default function Header({ cartItemCount }: { cartItemCount: number }) {
  return (
    <header className="header">
      <Link to="/" className="brand">
        Boutique informatique
      </Link>
      <nav aria-label="Navigation principale">
        <NavLink to="/" end>
          Catalogue
        </NavLink>
        <NavLink to="/orders">Mes commandes</NavLink>
        <NavLink to="/cart" aria-label={`Panier, ${cartItemCount} article(s)`}>
          Panier <span className="badge">{cartItemCount}</span>
        </NavLink>
      </nav>
    </header>
  );
}
