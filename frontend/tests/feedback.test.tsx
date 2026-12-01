import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../src/api/auth';
import { ApiError } from '../src/api/errors';
import * as productsApi from '../src/api/products';
import { TOAST_DURATION_MS } from '../src/context/ToastProvider';
import { api as cartApi, installFakeCart } from './helpers/fakeCartApi';
import { makePage, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/products');

const listProducts = jest.mocked(productsApi.listProducts);
const auth = jest.mocked(authApi);
const keyboard = makeProduct();
const location = () => screen.getByTestId('location').textContent;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const notifications = () => screen.getByRole('region', { name: 'Notifications' });

beforeEach(() => {
  jest.resetAllMocks();
  installFakeCart([keyboard]);
  listProducts.mockResolvedValue(makePage([keyboard]));
  auth.getAuthConfig.mockResolvedValue({ enabled: true, googleClientId: null });
});

afterEach(() => jest.useRealTimers());

describe('notifications', () => {
  async function addKeyboard() {
    renderApp('/');
    await userEvent.click(await screen.findByRole('button', { name: /: Clavier/ }));
    await screen.findByText('Clavier ajouté au panier.');
  }

  it('leads to the cart', async () => {
    await addKeyboard();

    await userEvent.click(button('Voir le panier'));

    expect(location()).toBe('/cart');
    expect(screen.queryByText('Clavier ajouté au panier.')).not.toBeInTheDocument();
  });

  it('can be closed', async () => {
    await addKeyboard();

    await userEvent.click(button('Fermer la notification'));

    expect(notifications()).toBeEmptyDOMElement();
  });

  it('leaves by itself', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    await addKeyboard();

    act(() => jest.advanceTimersByTime(TOAST_DURATION_MS));

    expect(notifications()).toBeEmptyDOMElement();
  });

  it('can undo the removal of a cart line', async () => {
    installFakeCart([keyboard], [[keyboard, 2]]);
    renderApp('/cart');

    await userEvent.click(await screen.findByRole('button', { name: 'Retirer Clavier du panier' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Annuler' }));

    await waitFor(() => expect(cartApi.addCartItem).toHaveBeenCalledWith('cart-1', 'p1', 2));
    expect(await screen.findByRole('link', { name: 'Panier, 2 article(s)' })).toBeInTheDocument();
  });
});

describe('buy box', () => {
  beforeEach(() => jest.mocked(productsApi.getProduct).mockResolvedValue(keyboard));

  it('adds the chosen quantity', async () => {
    renderApp('/products/p1');

    await userEvent.selectOptions(await screen.findByLabelText('Quantité'), '3');
    await userEvent.click(button(/Ajouter au panier : Clavier/));

    expect(await screen.findByRole('link', { name: 'Panier, 3 article(s)' })).toBeInTheDocument();
  });

  it('can go straight to the checkout', async () => {
    renderApp('/products/p1');

    await userEvent.click(await screen.findByRole('button', { name: 'Acheter maintenant' }));

    await waitFor(() => expect(location()).toBe('/checkout'));
  });
});

describe('search suggestions', () => {
  it('suggests products without caring about accents, and opens one', async () => {
    const screen27 = makeProduct({ id: 'p2', name: 'Écran 27 pouces' });
    listProducts.mockResolvedValue(makePage([keyboard, screen27]));
    jest.mocked(productsApi.getProduct).mockResolvedValue(screen27);
    renderApp('/cart');

    await userEvent.type(screen.getByRole('searchbox'), 'ecran');
    await userEvent.click(await screen.findByRole('link', { name: /Écran 27 pouces/ }));

    expect(location()).toBe('/products/p2');
    expect(listProducts).toHaveBeenCalledWith({ limit: 100 });
  });

  it('searches in the chosen category', async () => {
    renderApp('/cart');

    await userEvent.selectOptions(screen.getByLabelText('Rayon de recherche'), 'monitors');
    await userEvent.type(screen.getByRole('searchbox'), 'oled{Enter}');

    expect(location()).toBe('/?search=oled&category=monitors');
  });
});

describe('catalog filters', () => {
  it('sorts and limits the price, sending cents to the API', async () => {
    renderApp('/?inStock=true');
    const user = userEvent.setup();

    await user.selectOptions(screen.getByLabelText('Trier par'), 'price_desc');
    await user.type(screen.getByLabelText('Prix minimum'), '10a');
    await user.type(screen.getByLabelText('Prix maximum'), '200{Enter}');

    await waitFor(() =>
      expect(listProducts).toHaveBeenLastCalledWith({
        sort: 'price_desc',
        minPrice: 1000,
        maxPrice: 20000,
        inStock: true,
        page: 1,
      }),
    );
  });

  it('refuses a reversed price range', async () => {
    renderApp('/');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Prix minimum'), '500');
    await user.type(screen.getByLabelText('Prix maximum'), '100');

    expect(screen.getByText('Le minimum dépasse le maximum.')).toBeInTheDocument();
    expect(button('OK')).toBeDisabled();
  });
});

describe('form checks', () => {
  it('explains a wrong field when it is left, then clears the message once corrected', async () => {
    renderApp('/login');
    const user = userEvent.setup();
    const email = await screen.findByLabelText('Adresse e-mail');

    await user.type(email, 'amina');
    expect(email).not.toHaveAttribute('aria-invalid');
    await user.tab();
    expect(email).toHaveAccessibleDescription(/e-mail valide/);

    await user.type(email, '@example.com');
    expect(email).not.toHaveAttribute('aria-invalid');
  });

  it('sends nothing while the form is invalid, and focuses the first wrong field', async () => {
    renderApp('/login');

    await userEvent.click(await screen.findByRole('button', { name: 'Connexion' }));

    expect(screen.getByLabelText('Adresse e-mail')).toHaveFocus();
    expect(screen.getByText('Le mot de passe est obligatoire.')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('shows or hides the password', async () => {
    renderApp('/login');
    const password = await screen.findByLabelText('Mot de passe');

    await userEvent.click(button('Afficher la saisie'));
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(button('Masquer la saisie'));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('marks an email already used on the field itself', async () => {
    auth.register.mockRejectedValue(new ApiError('EMAIL_TAKEN', 409));
    renderApp('/login');
    const user = userEvent.setup();

    await user.click(await screen.findByRole('button', { name: 'Créer un compte' }));
    await user.type(screen.getByLabelText('Nom'), 'Amina4');
    expect(screen.getByLabelText('Nom')).toHaveValue('Amina');
    await user.type(screen.getByLabelText('Adresse e-mail'), 'amina@example.com');
    await user.type(screen.getByLabelText('Mot de passe'), 'secret12');
    await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'secret12');
    await user.click(button('Créer mon compte'));

    await waitFor(() =>
      expect(screen.getByLabelText('Adresse e-mail')).toHaveAccessibleDescription(/utilise déjà/),
    );
  });
});
