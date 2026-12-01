import { useState } from 'react';
import { listCustomers } from '../../api/admin';
import { useApiData } from '../../hooks/useApiData';
import { formatDateTime } from '../../utils/format';
import { Loaded, Pages } from './shared';
import styles from './Admin.module.css';

export default function CustomersPanel() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useApiData(`customers|${page}`, () =>
    listCustomers(page),
  );

  return (
    <>
      <h1>Clients</h1>
      <p className={styles.note}>
        Cette administration est ouverte : les coordonnées sont masquées en partie.
      </p>
      <Loaded loading={loading} error={error} reload={reload}>
        {data && (
          <>
            <p className={styles.count}>{data.pagination.total} client(s)</p>
            {data.data.length === 0 ? (
              <p className={styles.empty}>Aucun compte pour le moment.</p>
            ) : (
              <div className={styles.scroll}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th scope="col">Nom</th>
                      <th scope="col">E-mail</th>
                      <th scope="col">Connexion</th>
                      <th scope="col">Commandes</th>
                      <th scope="col">Inscription</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.data.map((customer) => (
                      <tr key={customer.id}>
                        <td>{customer.name}</td>
                        <td>{customer.email}</td>
                        <td>{customer.google ? 'Google' : 'Mot de passe'}</td>
                        <td className={styles.number}>{customer.orders}</td>
                        <td>{formatDateTime(customer.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pages pagination={data.pagination} onChange={setPage} />
          </>
        )}
      </Loaded>
    </>
  );
}
