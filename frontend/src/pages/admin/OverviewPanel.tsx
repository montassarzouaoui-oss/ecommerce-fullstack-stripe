import { getOverview } from '../../api/admin';
import Icon, { type IconName } from '../../components/Icon';
import { useApiData } from '../../hooks/useApiData';
import type { AdminOverview } from '../../types';
import { formatPrice } from '../../utils/format';
import { Loaded, OrderTable } from './shared';
import styles from './Admin.module.css';

const figures = (data: AdminOverview): { label: string; value: string; icon: IconName }[] => [
  {
    label: 'Revenu encaissé en dinars',
    value: formatPrice(data.revenue, data.currency),
    icon: 'tag',
  },
  { label: 'Commandes payées', value: String(data.orders.paid), icon: 'check' },
  { label: 'En attente', value: String(data.orders.pending), icon: 'orders' },
  { label: 'À la livraison', value: String(data.orders.confirmed ?? 0), icon: 'truck' },
  { label: 'Produits', value: String(data.products), icon: 'box' },
  { label: 'Épuisés', value: String(data.soldOut), icon: 'warning' },
  { label: 'Stock faible', value: String(data.lowStock), icon: 'info' },
  { label: 'Clients inscrits', value: String(data.customers), icon: 'person' },
];

export default function OverviewPanel({ open }: { open: (tab: string) => void }) {
  const { data, error, loading, reload } = useApiData('admin|overview', getOverview);

  return (
    <>
      <h1>Tableau de bord</h1>
      <Loaded loading={loading} error={error} reload={reload}>
        {data && (
          <>
            <ul className={styles.figures}>
              {figures(data).map(({ label, value, icon }) => (
                <li key={label}>
                  <span className={styles.figureIcon}>
                    <Icon name={icon} size={20} />
                  </span>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </li>
              ))}
            </ul>

            <section className={styles.block} aria-label="Dernières commandes">
              <div className={styles.blockTitle}>
                <h2>Dernières commandes</h2>
                <button type="button" className="button subtle" onClick={() => open('orders')}>
                  Tout voir
                </button>
              </div>
              <OrderTable orders={data.recentOrders} />
            </section>

            <section className={styles.block} aria-label="À réapprovisionner">
              <div className={styles.blockTitle}>
                <h2>À réapprovisionner</h2>
                <button type="button" className="button subtle" onClick={() => open('products')}>
                  Gérer les produits
                </button>
              </div>
              {data.restock.length === 0 ? (
                <p className={styles.empty}>Tous les stocks sont suffisants.</p>
              ) : (
                <ul className={styles.restock}>
                  {data.restock.map((product) => (
                    <li key={product.id}>
                      <img src={product.imageUrl} alt="" width="600" height="400" />
                      <span>{product.name}</span>
                      <strong>
                        {product.stock === 0 ? 'Épuisé' : `${product.stock} restant(s)`}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </Loaded>
    </>
  );
}
