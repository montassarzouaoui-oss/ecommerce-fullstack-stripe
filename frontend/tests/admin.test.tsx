import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as adminApi from '../src/api/admin';
import { ApiError } from '../src/api/errors';
import type { AdminCustomer, AdminOrder, AdminOverview, AdminProduct } from '../src/types';
import { ADMIN_SIGNED_OUT, DEMO_ADMIN, readAdminToken } from '../src/utils/adminSession';
import { validateProduct } from '../src/utils/productDraft';
import { installFakeCart } from './helpers/fakeCartApi';
import { makeOrder, makePage, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/admin');

const admin = jest.mocked(adminApi);

const product: AdminProduct = {
  ...makeProduct({ name: 'Clavier', imageUrl: '/products/clavier.svg' }),
  oldPrice: null,
  trending: false,
};
const order: AdminOrder = {
  ...makeOrder({ id: 'abc123def456' }),
  customer: {
    name: 'Amina B.',
    email: 'am•••@example.com',
    phone: '••• 456',
    city: 'Tunis',
    country: 'Tunisie',
  },
};
const overview: AdminOverview = {
  products: 211,
  soldOut: 3,
  lowStock: 7,
  customers: 2,
  orders: { pending: 1, confirmed: 2, paid: 4, failed: 0, cancelled: 0 },
  revenue: 1500000,
  currency: 'tnd',
  recentOrders: [order],
  restock: [{ ...product, stock: 0 }],
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });

beforeEach(() => {
  jest.resetAllMocks();
  installFakeCart([]);
  admin.adminLogin.mockResolvedValue('admin-token');
  admin.getOverview.mockResolvedValue(overview);
  admin.listAdminProducts.mockResolvedValue(makePage([product]));
  admin.listAdminOrders.mockResolvedValue(makePage<AdminOrder>([]));
  admin.listCustomers.mockResolvedValue(makePage<AdminCustomer>([]));
});

async function openAdmin(path = '/admin') {
  renderApp(path);
  await userEvent.click(button('Se connecter'));
}

describe('back office sign-in', () => {
  it('is filled in: one click connects', async () => {
    renderApp('/admin');

    expect(screen.getByLabelText('Identifiant')).toHaveValue(DEMO_ADMIN.username);
    expect(screen.getByLabelText('Mot de passe')).toHaveValue(DEMO_ADMIN.password);
    await userEvent.click(button('Se connecter'));

    expect(admin.adminLogin).toHaveBeenCalledWith(DEMO_ADMIN.username, DEMO_ADMIN.password);
    expect(await screen.findByRole('heading', { name: 'Tableau de bord' })).toBeInTheDocument();
  });

  it('stands apart from the shop and its customer session', async () => {
    await openAdmin();

    expect(screen.queryByRole('navigation', { name: 'Rayons' })).not.toBeInTheDocument();
    expect(readAdminToken()).toBe('admin-token');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('shows why it was refused', async () => {
    admin.adminLogin.mockRejectedValue(new ApiError('INVALID_CREDENTIALS', 401));
    await openAdmin();

    expect(await screen.findByRole('alert')).toHaveTextContent('incorrect');
    expect(readAdminToken()).toBeNull();
  });

  it('signs out, by choice or when the session ends', async () => {
    await openAdmin();
    await userEvent.click(button('Se déconnecter'));
    expect(readAdminToken()).toBeNull();

    await userEvent.click(button('Se connecter'));
    await screen.findByRole('navigation', { name: 'Administration' });
    act(() => {
      window.dispatchEvent(new Event(ADMIN_SIGNED_OUT));
    });
    expect(button('Se connecter')).toBeInTheDocument();
  });
});

describe('dashboard', () => {
  it('shows the figures, recent orders and products to restock', async () => {
    await openAdmin();

    expect(await screen.findByText(/1\s500,000\sDT/)).toBeInTheDocument();
    const recent = screen.getByRole('region', { name: 'Dernières commandes' });
    expect(within(recent).getByText('Amina B.')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'À réapprovisionner' })).toHaveTextContent('Épuisé');
  });
});

describe('product management', () => {
  const open = async () => {
    await openAdmin('/admin?tab=products');
    await screen.findByText('Clavier');
  };

  it('changes a price, typed in dinars and sent in millimes', async () => {
    admin.updateProduct.mockResolvedValue(product);
    await open();

    await userEvent.click(button('Modifier Clavier'));
    const price = screen.getByLabelText('Prix (DT)');
    await userEvent.clear(price);
    await userEvent.type(price, '39,5');
    await userEvent.click(button('Enregistrer'));

    expect(admin.updateProduct).toHaveBeenCalledWith(
      product.id,
      expect.objectContaining({ name: 'Clavier', price: 39500, oldPrice: null }),
    );
    expect(await screen.findByText('Produit mis à jour.')).toBeInTheDocument();
  });

  it('adds a product once the form is valid', async () => {
    admin.createProduct.mockResolvedValue(product);
    await open();
    await userEvent.click(button(/Nouveau produit/));

    await userEvent.click(button('Enregistrer'));
    expect(screen.getByText('Au moins 2 caractères.')).toBeInTheDocument();
    expect(admin.createProduct).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText(/^Nom/), 'Souris');
    await userEvent.type(screen.getByLabelText(/^Prix/), '20');
    await userEvent.click(button('Enregistrer'));

    expect(admin.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Souris', price: 20000, stock: 0 }),
    );
  });

  it('asks before deleting', async () => {
    await open();

    await userEvent.click(button('Supprimer Clavier'));
    await userEvent.click(button('Garder'));
    expect(admin.deleteProduct).not.toHaveBeenCalled();

    await userEvent.click(button('Supprimer Clavier'));
    await userEvent.click(button('Confirmer'));
    expect(admin.deleteProduct).toHaveBeenCalledWith(product.id);
  });

  it('searches', async () => {
    await open();

    await userEvent.type(screen.getByLabelText('Chercher un produit'), 'souris{Enter}');

    await waitFor(() =>
      expect(admin.listAdminProducts).toHaveBeenLastCalledWith({
        page: 1,
        search: 'souris',
        category: undefined,
        status: undefined,
      }),
    );
  });

  it('filters by stock state', async () => {
    await open();

    await userEvent.click(screen.getByRole('combobox', { name: 'État du stock' }));
    await userEvent.click(screen.getByRole('option', { name: 'Épuisé' }));

    await waitFor(() =>
      expect(admin.listAdminProducts).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, status: 'soldOut' }),
      ),
    );
  });
});

describe('orders and customers', () => {
  it('cancels an unpaid order after a confirmation, and cannot mark one paid', async () => {
    admin.listAdminOrders.mockResolvedValue(makePage([order]));
    admin.cancelOrder.mockResolvedValue({ ...order, status: 'cancelled' });
    await openAdmin('/admin?tab=orders');

    await userEvent.click(await screen.findByRole('button', { name: /Annuler la commande/ }));
    await userEvent.click(button('Confirmer'));

    expect(admin.cancelOrder).toHaveBeenCalledWith(order.id);
    expect(screen.queryByRole('button', { name: /payée/i })).not.toBeInTheDocument();
  });

  it('moves a paid order to its next delivery step', async () => {
    admin.listAdminOrders.mockResolvedValue(
      makePage<AdminOrder>([{ ...order, status: 'paid', delivery: 'preparing' }]),
    );
    admin.advanceOrder.mockResolvedValue({ ...order, status: 'paid', delivery: 'shipped' });
    await openAdmin('/admin?tab=orders');

    await userEvent.click(await screen.findByRole('button', { name: 'Passer à « Expédiée »' }));

    expect(admin.advanceOrder).toHaveBeenCalledWith(order.id);
    expect(await screen.findByText('Commande : Expédiée.')).toBeInTheDocument();
  });

  it('lets a cash order move forward or be cancelled while unpaid', async () => {
    admin.listAdminOrders.mockResolvedValue(
      makePage<AdminOrder>([{ ...order, status: 'confirmed', paymentMethod: 'cod' }]),
    );
    await openAdmin('/admin?tab=orders');

    expect(
      await screen.findByRole('button', { name: 'Passer à « En préparation »' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Annuler la commande/ })).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: /Espèces.*À payer à la livraison/ }),
    ).toBeInTheDocument();
  });

  it('lists the accounts', async () => {
    admin.listCustomers.mockResolvedValue(
      makePage([
        {
          id: 'u1',
          name: 'Amina B.',
          email: 'am•••@example.com',
          google: true,
          orders: 2,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ]),
    );
    await openAdmin('/admin?tab=customers');

    expect(await screen.findByRole('row', { name: /Amina B\..*Google 2/ })).toBeInTheDocument();
  });
});

describe('product form rules', () => {
  const draft = {
    name: 'Souris',
    category: 'peripherals',
    brand: '',
    price: '20',
    oldPrice: '',
    stock: '1',
    description: '',
    imageUrl: '',
    newArrival: false,
    trending: false,
    incoming: false,
  };

  it('accepts a correct product', () => {
    expect(validateProduct(draft)).toEqual({});
  });

  it.each([
    [{ price: 'abc' }, 'price'],
    [{ oldPrice: '10' }, 'oldPrice'],
    [{ stock: '1,5' }, 'stock'],
    [{ incoming: true }, 'incoming'],
    [{ imageUrl: 'https://elsewhere.test/a.png' }, 'imageUrl'],
  ])('refuses %p', (change, field) => {
    expect(validateProduct({ ...draft, ...change })).toHaveProperty(field);
  });
});
