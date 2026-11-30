import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/** Only reachable through RequireAuth. */
export default function AccountPage() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  return (
    <>
      <h1>Mon compte</h1>
      <p>
        Nom : <strong>{user.name}</strong>
        <br />
        Adresse e-mail : <strong>{user.email}</strong>
      </p>
      <p>
        <Link to="/orders">Voir mes commandes</Link>
      </p>
      <button type="button" className="button" onClick={signOut}>
        Se déconnecter
      </button>
    </>
  );
}
