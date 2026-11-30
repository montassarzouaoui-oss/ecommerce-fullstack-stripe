import { Link, useParams } from 'react-router-dom';
import { ApiError, errorMessage } from '../api/errors';
import { getProduct } from '../api/products';
import AddToCartButton from '../components/AddToCartButton';
import Icon from '../components/Icon';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import StockBadge from '../components/StockBadge';
import { useApiData } from '../hooks/useApiData';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';
import styles from './ProductPage.module.css';

/** An unknown or malformed id: retrying would not help. */
const isMissing = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

export default function ProductPage() {
  const { id = '' } = useParams();
  const { data: product, error, loading, reload } = useApiData(id, () => getProduct(id));

  return (
    <>
      <Link to="/" className={`button subtle ${styles.back}`}>
        <Icon name="back" size={16} />
        Retour au catalogue
      </Link>

      {loading && <Loading label="Chargement du produit…" />}
      {isMissing(error) && <EmptyState title="Ce produit n’existe pas." />}
      {!!error && !isMissing(error) && (
        <ErrorMessage message={errorMessage(error)} onRetry={reload} />
      )}

      {product && (
        <article className={`card ${styles.product}`}>
          <img src={product.imageUrl} alt="" width="600" height="400" className={styles.image} />
          <div className={styles.details}>
            <p className={styles.category}>{CATEGORY_LABELS[product.category]}</p>
            <h1>{product.name}</h1>
            <StockBadge stock={product.stock} />
            <p>{product.description}</p>
            <p className={styles.price}>{formatPrice(product.price)}</p>
            <p className={styles.stock}>
              {product.stock > 0 ? `En stock : ${product.stock}` : 'Rupture de stock'}
            </p>
            <AddToCartButton key={product.id} product={product} />
            <p className={styles.secure}>
              <Icon name="lock" size={16} />
              Paiement sécurisé par Stripe (mode test)
            </p>
          </div>
        </article>
      )}
    </>
  );
}
