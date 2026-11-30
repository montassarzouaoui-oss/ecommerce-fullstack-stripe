import type { Product } from '../types';
import ProductCard from './ProductCard';
import styles from './ProductList.module.css';

export default function ProductList({ products }: { products: Product[] }) {
  return (
    <ul className={styles.grid}>
      {products.map((product) => (
        <li key={product.id} className={styles.item}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
