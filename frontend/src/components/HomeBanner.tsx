import { Link } from 'react-router-dom';
import { listPacks, listTrending } from '../api/home';
import type { Category } from '../types';
import { CATEGORY_LABELS } from '../utils/format';
import HomeShelf from './HomeShelf';
import styles from './HomeBanner.module.css';

// Invented for this demonstration shop.
const BRANDS = ['Ardesa', 'Kordan', 'Nexion', 'Orvex', 'Pixora', 'Veltra', 'Zelto'];

// One representative illustration per category.
const TILES: [Category, string][] = [
  ['laptops', 'portable-gamer-16'],
  ['monitors', 'ecran-34-ultrawide'],
  ['peripherals', 'clavier-mecanique-azerty'],
  ['components', 'carte-graphique-12-go'],
  ['accessories', 'sac-ordinateur-15'],
];

const DIGITAL = ['carte-google-play-25', 'carte-apple-25', 'carte-steam-20'];

/** Welcome area of the home page: a banner and shortcuts to the categories. */
export default function HomeBanner() {
  return (
    <>
      <section className={styles.hero} aria-label="Bienvenue">
        <div>
          <p className={styles.eyebrow}>Informatique et accessoires</p>
          <p className={styles.title}>Équipez-vous pour travailler, créer et jouer.</p>
          <Link to="/?category=laptops" className="button primary">
            Voir les ordinateurs portables
          </Link>
        </div>
        <img src="/products/portable-gamer-16.svg" alt="" width="600" height="400" />
      </section>

      <HomeShelf title="Tendances" subtitle="La sélection du moment" load={listTrending} />
      <HomeShelf
        title="Packs"
        subtitle="Moins chers ensemble que séparément"
        load={listPacks}
        more={{ to: '/?category=packs', label: 'Voir tous les packs' }}
      />

      <ul className={styles.tiles}>
        {TILES.map(([category, slug]) => (
          <li key={category}>
            <Link to={`/?category=${category}`} className={`card ${styles.tile}`}>
              <strong>{CATEGORY_LABELS[category]}</strong>
              <img src={`/products/${slug}.svg`} alt="" width="600" height="400" />
              <span>Découvrir</span>
            </Link>
          </li>
        ))}
      </ul>

      <Link to="/digital" className={styles.digital}>
        <div>
          <strong>Cartes cadeaux et abonnements</strong>
          <span>Google Play, Apple, Steam, PlayStation, Netflix, Spotify et d’autres</span>
        </div>
        {DIGITAL.map((slug) => (
          <img key={slug} src={`/products/${slug}.svg`} alt="" width="600" height="400" />
        ))}
      </Link>

      <nav aria-label="Marques" className={`card ${styles.brands}`}>
        <strong>Nos marques</strong>
        {BRANDS.map((brand) => (
          <Link key={brand} to={`/?brand=${brand}`}>
            {brand}
          </Link>
        ))}
      </nav>
    </>
  );
}
