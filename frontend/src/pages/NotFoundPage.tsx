import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <>
      <h1>Page introuvable</h1>
      <p>
        <Link to="/">Retour au catalogue</Link>
      </p>
    </>
  );
}
