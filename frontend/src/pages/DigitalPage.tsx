import { useSearchParams } from 'react-router-dom';
import { listProducts } from '../api/products';
import ProductGridSkeleton from '../components/ProductGridSkeleton';
import ProductList from '../components/ProductList';
import { ErrorMessage } from '../components/Status';
import { errorMessage } from '../api/errors';
import { useApiData } from '../hooks/useApiData';
import type { Product } from '../types';
import styles from './DigitalPage.module.css';

/** The values of the "Offre" specification, with the label of their button. */
const OFFERS = [
  { value: '', label: 'Tout' },
  { value: 'Carte cadeau', label: 'Cartes cadeaux' },
  { value: 'Abonnement', label: 'Abonnements' },
];

const UNIVERSES = [
  'Boutiques d’applications',
  'Jeux vidéo',
  'Vidéo et musique',
  'Logiciels et sécurité',
];
const OTHER = 'Autres offres';

const spec = (product: Product, name: string) =>
  product.specs.find((item) => item.name === name)?.value;

const universeOf = (product: Product) => {
  const universe = spec(product, 'Univers');
  return universe && UNIVERSES.includes(universe) ? universe : OTHER;
};

/** Gift cards and subscriptions, apart from the computer products. */
export default function DigitalPage() {
  const [params, setParams] = useSearchParams();
  const offer = params.get('offer') ?? '';
  const service = params.get('service') ?? '';
  // There are few of them: one request, then filtered here without waiting.
  const { data, error, loading, reload } = useApiData('digital', () =>
    listProducts({ category: 'digital', limit: 100 }),
  );

  const all = data?.data ?? [];
  const services = [...new Set(all.map((product) => product.brand))].sort((a, b) =>
    a.localeCompare(b, 'fr'),
  );
  const shown = all.filter(
    (product) =>
      (!offer || spec(product, 'Offre') === offer) && (!service || product.brand === service),
  );

  const choose = (name: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  };

  return (
    <>
      <div className={styles.hero}>
        <h1>Cartes cadeaux et abonnements</h1>
        <p>Jeux, applications, musique, vidéo et logiciels.</p>
        <p className={styles.notice}>
          Boutique de démonstration, sans lien avec ces services : aucun code n’est délivré.
        </p>
      </div>

      <div className={styles.filters}>
        <div role="group" aria-label="Type d’offre">
          {OFFERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={offer === value}
              onClick={() => choose('offer', value)}
            >
              {label}
            </button>
          ))}
        </div>
        {services.length > 0 && (
          <div role="group" aria-label="Service">
            {['', ...services].map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={service === name}
                onClick={() => choose('service', name)}
              >
                {name || 'Tous les services'}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && <ProductGridSkeleton label="Chargement des offres…" />}
      {Boolean(error) && <ErrorMessage message={errorMessage(error)} onRetry={reload} />}
      {data && shown.length === 0 && <p role="status">Aucune offre ne correspond.</p>}

      {[...UNIVERSES, OTHER].map((universe) => {
        // By name, with 5 $ before 10 $.
        const products = shown
          .filter((product) => universeOf(product) === universe)
          .sort((x, y) => x.name.localeCompare(y.name, 'fr', { numeric: true }));
        if (products.length === 0) return null;
        return (
          <section key={universe} aria-label={universe} className={styles.section}>
            <p className={styles.title}>
              {universe} <span>{products.length}</span>
            </p>
            <ProductList products={products} />
          </section>
        );
      })}
    </>
  );
}
