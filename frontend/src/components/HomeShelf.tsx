import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useApiData } from '../hooks/useApiData';
import type { Paginated, Product } from '../types';
import Icon from './Icon';
import ProductCard from './ProductCard';
import styles from './HomeShelf.module.css';

interface HomeShelfProps {
  title: string;
  subtitle: string;
  load: () => Promise<Paginated<Product>>;
  more?: { to: string; label: string };
}

/**
 * A titled row of products that scrolls sideways. It is a bonus of the home page:
 * with nothing to show (loading, error, empty) it takes no place at all.
 */
export default function HomeShelf({ title, subtitle, load, more }: HomeShelfProps) {
  const { data } = useApiData(`shelf|${title}`, async () => load());
  const row = useRef<HTMLUListElement>(null);

  if (!data || data.data.length === 0) return null;

  /** Moves the row by most of what is visible. */
  const slide = (direction: 1 | -1) =>
    row.current?.scrollBy({
      left: direction * row.current.clientWidth * 0.8,
      behavior: 'smooth',
    });

  return (
    <section className={styles.shelf} aria-label={title}>
      <div className={styles.heading}>
        <div>
          <p className={styles.title}>{title}</p>
          <p className={styles.subtitle}>{subtitle}</p>
        </div>
        {more && <Link to={more.to}>{more.label}</Link>}
        <button type="button" aria-label={`${title} : précédents`} onClick={() => slide(-1)}>
          <span className={styles.left}>
            <Icon name="chevron" size={18} />
          </span>
        </button>
        <button type="button" aria-label={`${title} : suivants`} onClick={() => slide(1)}>
          <span className={styles.right}>
            <Icon name="chevron" size={18} />
          </span>
        </button>
      </div>
      <ul ref={row} className={styles.row}>
        {data.data.map((product) => (
          <li key={product.id}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </section>
  );
}
