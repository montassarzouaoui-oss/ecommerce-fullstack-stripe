import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Header({ cartItemCount }: { cartItemCount: number }) {
  const { config, user } = useAuth();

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
        {user && <NavLink to="/account">Bonjour {user.name}</NavLink>}
        {!user && config.enabled && <NavLink to="/login">Se connecter</NavLink>}
      </nav>
    </header>
  );
}
