import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, errorMessage } from '../api/errors';
import { getProduct } from '../api/products';
import AddToCartButton from '../components/AddToCartButton';
import Dropdown from '../components/Dropdown';
import Icon from '../components/Icon';
import Price from '../components/Price';
import ProductBadges from '../components/ProductBadges';
import RelatedProducts from '../components/RelatedProducts';
import { EmptyState, ErrorMessage, Loading } from '../components/Status';
import StockBadge from '../components/StockBadge';
import { useApiData } from '../hooks/useApiData';
import { useCart } from '../hooks/useCart';
import type { Product } from '../types';
import { categoryPath } from '../utils/categories';
import { CATEGORY_LABELS, formatPrice } from '../utils/format';
import styles from './ProductPage.module.css';

const MAX_PER_ADD = 10;

/** An unknown or malformed id: retrying would not help. */
const isMissing = (error: unknown) =>
  error instanceof ApiError && (error.status === 404 || error.status === 400);

/** Price, availability, quantity and the buttons to buy. */
function BuyBox({ product }: { product: Product }) {
  const { cart } = useCart();
  const [chosen, setChosen] = useState(1);

  const inCart = cart?.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
  const available = Math.max(0, Math.min(MAX_PER_ADD, product.stock - inCart));
  const quantity = Math.min(chosen, Math.max(1, available));

  return (
    <aside className={`card ${styles.buyBox}`} aria-label="Acheter">
      <Price product={product} large />
      {product.oldPrice && (
        <p className={styles.saving}>
          Vous économisez {formatPrice(product.oldPrice - product.price)}
        </p>
      )}
      {product.category === 'digital' ? (
        <p className={styles.note}>Boutique de démonstration : aucun code n’est délivré.</p>
      ) : product.incoming ? (
        <p className={styles.incoming}>En arrivage : bientôt disponible</p>
      ) : (
        <p className={product.stock > 0 ? styles.inStock : styles.outOfStock}>
          {product.stock > 0 ? `En stock : ${product.stock}` : 'Rupture de stock'}
        </p>
      )}
      {inCart > 0 && <p className={styles.note}>Déjà {inCart} dans votre panier.</p>}
      {available > 1 && (
        <div className={styles.quantity}>
          <label htmlFor="quantity">Quantité</label>
          <Dropdown
            id="quantity"
            variant="inline"
            value={String(quantity)}
            options={Array.from({ length: available }, (_, index) => ({
              value: String(index + 1),
              label: String(index + 1),
            }))}
            onChange={(value) => setChosen(Number(value))}
          />
        </div>
      )}
      <AddToCartButton product={product} quantity={quantity} buyNow />
      <p className={styles.note}>
        <Icon name="lock" size={16} />
        Paiement sécurisé par Stripe (mode test)
      </p>
    </aside>
  );
}

export default function ProductPage() {
  const { id = '' } = useParams();
  const { data: product, error, loading, reload } = useApiData(id, () => getProduct(id));

  return (
    <>
      <nav aria-label="Fil d’Ariane" className={styles.breadcrumb}>
        <Link to="/">← Retour au catalogue</Link>
        {product && (
          <>
            <span aria-hidden="true">›</span>
            <Link to={categoryPath(product.category)}>{CATEGORY_LABELS[product.category]}</Link>
          </>
        )}
      </nav>

      {loading && <Loading label="Chargement du produit…" />}
      {isMissing(error) && <EmptyState title="Ce produit n’existe pas." />}
      {!!error && !isMissing(error) && (
        <ErrorMessage message={errorMessage(error)} onRetry={reload} />
      )}

      {product && (
        <>
          <article className={styles.product}>
            <div className={styles.media}>
              <ProductBadges product={product} />
              <img
                src={product.imageUrl}
                alt=""
                width="600"
                height="400"
                className={styles.image}
              />
            </div>
            <div className={`card ${styles.details}`}>
              <h1>{product.name}</h1>
              {product.brand && (
                <p className={styles.identity}>
                  Marque :{' '}
                  <Link
                    to={
                      product.category === 'digital'
                        ? `/digital?service=${encodeURIComponent(product.brand)}`
                        : `/?brand=${encodeURIComponent(product.brand)}`
                    }
                  >
                    {product.brand}
                  </Link>
                  {product.reference && <> · Réf. {product.reference}</>}
                </p>
              )}
              <StockBadge stock={product.stock} incoming={product.incoming} />
              <h2>À propos de ce produit</h2>
              <p>{product.description}</p>
              {product.specs.length > 0 && (
                <table className={styles.specs}>
                  <caption>Fiche technique</caption>
                  <tbody>
                    {product.specs.map(({ name, value }) => (
                      <tr key={name}>
                        <th scope="row">{name}</th>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <BuyBox key={product.id} product={product} />
          </article>
          <RelatedProducts product={product} />
        </>
      )}
    </>
  );
}
