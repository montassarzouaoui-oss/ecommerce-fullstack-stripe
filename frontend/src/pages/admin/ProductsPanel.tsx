import { useState, type FormEvent } from 'react';
import { deleteProduct, listAdminProducts } from '../../api/admin';
import { errorMessage } from '../../api/errors';
import Dropdown from '../../components/Dropdown';
import Icon from '../../components/Icon';
import { useApiData } from '../../hooks/useApiData';
import { useToast } from '../../hooks/useToast';
import type { AdminProduct } from '../../types';
import { categoryOptions } from '../../utils/categories';
import { CATEGORY_LABELS, formatPrice } from '../../utils/format';
import ProductForm from './ProductForm';
import { Loaded, Pages } from './shared';
import styles from './Admin.module.css';

const CATEGORIES = categoryOptions('Tous les rayons');

// The states the shop shows on a product, with the same words.
const STATUSES = [
  { value: '', label: 'Tous les états' },
  { value: 'available', label: 'Disponible' },
  { value: 'low', label: 'Stock faible' },
  { value: 'soldOut', label: 'Épuisé' },
  { value: 'incoming', label: 'En arrivage' },
];

export default function ProductsPanel() {
  const toast = useToast();
  const [typed, setTyped] = useState('');
  const [query, setQuery] = useState({ page: 1, search: '', category: '', status: '' });
  // The product being edited, "new" for a new one.
  const [editing, setEditing] = useState<AdminProduct | 'new'>();
  const [removing, setRemoving] = useState('');
  const { data, error, loading, reload } = useApiData(JSON.stringify(query), () =>
    listAdminProducts({
      page: query.page,
      search: query.search || undefined,
      category: query.category || undefined,
      status: query.status || undefined,
    }),
  );

  function search(event: FormEvent) {
    event.preventDefault();
    setQuery({ ...query, search: typed.trim(), page: 1 });
  }

  async function remove(product: AdminProduct) {
    try {
      await deleteProduct(product.id);
      toast({ message: `${product.name} supprimé.` });
      reload();
    } catch (failure) {
      toast({ message: errorMessage(failure), kind: 'error' });
    }
    setRemoving('');
  }

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? undefined : editing}
        onSaved={() => {
          setEditing(undefined);
          reload();
        }}
        onCancel={() => setEditing(undefined)}
      />
    );
  }

  return (
    <>
      <div className={styles.title}>
        <h1>Produits</h1>
        <button type="button" className="button primary" onClick={() => setEditing('new')}>
          <Icon name="plus" size={16} />
          Nouveau produit
        </button>
      </div>

      <div className={styles.tools}>
        <form onSubmit={search} role="search">
          <input
            aria-label="Chercher un produit"
            placeholder="Nom, marque ou référence"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />
          <button type="submit" className="button">
            Chercher
          </button>
        </form>
        <Dropdown
          aria-label="Rayon"
          variant="inline"
          options={CATEGORIES}
          value={query.category}
          onChange={(category) => setQuery({ ...query, category, page: 1 })}
        />
        <Dropdown
          aria-label="État du stock"
          variant="inline"
          options={STATUSES}
          value={query.status}
          onChange={(status) => setQuery({ ...query, status, page: 1 })}
        />
      </div>

      <Loaded loading={loading} error={error} reload={reload}>
        {data && (
          <>
            <p className={styles.count}>{data.pagination.total} produit(s)</p>
            <div className={styles.scroll}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">Produit</th>
                    <th scope="col">Prix</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className={styles.product}>
                          <img src={product.imageUrl} alt="" width="600" height="400" />
                          <div>
                            <strong>{product.name}</strong>
                            <small>
                              {CATEGORY_LABELS[product.category]}
                              {product.reference && ` · ${product.reference}`}
                              {product.trending && ' · Tendance'}
                              {product.newArrival && ' · Nouveau'}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td className={styles.number}>
                        {formatPrice(product.price)}
                        {product.oldPrice && (
                          <small>au lieu de {formatPrice(product.oldPrice)}</small>
                        )}
                      </td>
                      <td className={styles.number}>
                        {product.incoming ? 'En arrivage' : product.stock}
                      </td>
                      <td>
                        {removing === product.id ? (
                          <div className={styles.actions}>
                            <button
                              type="button"
                              className={`button ${styles.danger}`}
                              onClick={() => remove(product)}
                            >
                              Confirmer
                            </button>
                            <button
                              type="button"
                              className="button"
                              onClick={() => setRemoving('')}
                            >
                              Garder
                            </button>
                          </div>
                        ) : (
                          <div className={styles.actions}>
                            <button
                              type="button"
                              className="button"
                              aria-label={`Modifier ${product.name}`}
                              onClick={() => setEditing(product)}
                            >
                              Modifier
                            </button>
                            <button
                              type="button"
                              className="button icon-only danger"
                              aria-label={`Supprimer ${product.name}`}
                              onClick={() => setRemoving(product.id)}
                            >
                              <Icon name="trash" size={16} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pages pagination={data.pagination} onChange={(page) => setQuery({ ...query, page })} />
          </>
        )}
      </Loaded>
    </>
  );
}
