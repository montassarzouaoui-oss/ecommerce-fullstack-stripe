import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../src/api/auth';
import * as checkoutApi from '../src/api/checkout';
import { ApiError } from '../src/api/errors';
import * as ordersApi from '../src/api/orders';
import * as productsApi from '../src/api/products';
import { safeNextPath, SESSION_EXPIRED } from '../src/utils/session';
import { installFakeCart } from './helpers/fakeCartApi';
import { makeCart, makeProduct } from './helpers/fixtures';
import { renderApp } from './helpers/renderApp';

jest.mock('../src/api/cart');
jest.mock('../src/api/checkout');
jest.mock('../src/api/orders');
jest.mock('../src/api/products');
jest.mock('@stripe/react-stripe-js', () => require('./helpers/fakeStripe').reactStripe);
jest.mock('@stripe/stripe-js/pure', () => ({ loadStripe: jest.fn(async () => ({})) }));

const auth = jest.mocked(authApi);
const keyboard = makeProduct();
const user = { id: 'u1', name: 'Amina', email: 'amina@example.com', role: 'customer' as const };
const session = { token: 'token-1', user };

const location = () => screen.getByTestId('location').textContent;
const button = (name: string) => screen.getByRole('button', { name });
const field = (label: RegExp) => screen.getByLabelText(label);

beforeEach(() => {
  jest.resetAllMocks();
  delete window.google;
  installFakeCart([keyboard], [[keyboard, 1]]);
  // Some tests pass by the catalog: it stays loading.
  jest.mocked(productsApi.listProducts).mockReturnValue(new Promise(() => {}));
  auth.getAuthConfig.mockResolvedValue({ enabled: true, googleClientId: null });
  auth.mergeCart.mockResolvedValue(makeCart([[keyboard, 1]], 'cart-1'));
});

async function fillLogin() {
  await userEvent.type(await screen.findByLabelText(/Adresse e-mail/), 'amina@example.com');
  await userEvent.type(field(/^Mot de passe/), 'correct horse 1');
}

describe('login page', () => {
  it('signs in, merges the guest cart and goes to the requested page', async () => {
    auth.login.mockResolvedValue(session);
    renderApp('/login?next=/cart');

    await fillLogin();
    await userEvent.click(button('Connexion'));

    await waitFor(() => expect(location()).toBe('/cart'));
    expect(auth.login).toHaveBeenCalledWith('amina@example.com', 'correct horse 1');
    expect(auth.mergeCart).toHaveBeenCalledWith('cart-1');
    expect(localStorage.getItem('token')).toBe('token-1');
    expect(screen.getByRole('link', { name: 'Bonjour Amina' })).toBeInTheDocument();
  });

  it('shows why sign-in failed', async () => {
    auth.login.mockRejectedValue(new ApiError('INVALID_CREDENTIALS', 401));
    renderApp('/login');

    await fillLogin();
    await userEvent.click(button('Connexion'));

    expect(await screen.findByRole('alert')).toHaveTextContent('mot de passe incorrect');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('creates an account', async () => {
    auth.register.mockResolvedValue(session);
    renderApp('/login');

    await userEvent.click(await screen.findByRole('button', { name: 'Créer un compte' }));
    await userEvent.type(field(/^Nom/), 'Amina');
    await fillLogin();
    await userEvent.type(field(/Confirmer le mot de passe/), 'correct horse 1');
    await userEvent.click(button('Créer mon compte'));

    await waitFor(() =>
      expect(auth.register).toHaveBeenCalledWith('Amina', 'amina@example.com', 'correct horse 1'),
    );
  });

  it('lets the visitor continue as a guest', async () => {
    renderApp('/login?next=/cart');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Continuer en tant qu’invité' }),
    );

    expect(location()).toBe('/cart');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it.each(['/login', '/login?next=/account'])(
    'takes a guest with a full cart from %s to the order, without asking again',
    async (path) => {
      renderApp(path);
      await screen.findByRole('link', { name: 'Panier, 1 article(s)' });

      await userEvent.click(button('Continuer en tant qu’invité'));

      expect(location()).toBe('/checkout');
      expect(await screen.findByLabelText('Nom complet')).toBeInTheDocument();
    },
  );

  it('offers only the guest option when accounts are unavailable', async () => {
    auth.getAuthConfig.mockRejectedValue(new ApiError('NETWORK_ERROR'));
    renderApp('/login');

    expect(await screen.findByText(/n’est pas disponible/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Mot de passe/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Se connecter' })).not.toBeInTheDocument();
  });

  it('signs in with the credential given by the Google button', async () => {
    let answer: (response: { credential: string }) => void = () => {};
    const identity = {
      initialize: jest.fn((options) => (answer = options.callback)),
      renderButton: jest.fn(),
    };
    window.google = { accounts: { id: identity } };
    auth.getAuthConfig.mockResolvedValue({ enabled: true, googleClientId: 'client-id' });
    auth.loginWithGoogle.mockResolvedValue(session);
    renderApp('/login');
    await waitFor(() => expect(identity.renderButton).toHaveBeenCalled());
    expect(identity.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'client-id' }),
    );
    // Not "large": Google would then show the visitor's name and email on the button.
    expect(identity.renderButton).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ size: 'medium' }),
    );

    await act(async () => answer({ credential: 'google-token' }));

    expect(auth.loginWithGoogle).toHaveBeenCalledWith('google-token');
    expect(await screen.findByRole('link', { name: 'Bonjour Amina' })).toBeInTheDocument();
  });
});

describe('destination after sign-in', () => {
  it.each([
    ['/checkout', '/checkout'],
    [null, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
  ])('turns %p into %s', (next, expected) => {
    expect(safeNextPath(next)).toBe(expected);
  });
});

describe('checkout', () => {
  beforeEach(() => {
    jest.mocked(checkoutApi.createPaymentIntent).mockReturnValue(new Promise(() => {}));
  });

  it('asks to sign in or continue as a guest before creating a payment', async () => {
    renderApp('/checkout');

    expect(
      await screen.findByRole('link', { name: 'Se connecter ou créer un compte' }),
    ).toHaveAttribute('href', '/login?next=/checkout');
    expect(checkoutApi.createPaymentIntent).not.toHaveBeenCalled();

    await userEvent.click(button('Continuer en tant qu’invité'));

    expect(screen.getByRole('heading', { name: 'Vos coordonnées' })).toBeInTheDocument();
    expect(localStorage.getItem('continueAsGuest')).toBe('yes');
  });

  it('goes straight to payment for a signed-in user', async () => {
    localStorage.setItem('token', 'token-1');
    auth.getMe.mockResolvedValue(user);
    renderApp('/checkout');

    expect(await screen.findByLabelText('Nom complet')).toHaveValue('Amina');
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('amina@example.com');
    expect(screen.queryByText(/Comment souhaitez-vous commander/)).not.toBeInTheDocument();
  });
});

describe('signed-in visitor', () => {
  beforeEach(() => {
    localStorage.setItem('token', 'token-1');
    auth.getMe.mockResolvedValue(user);
  });

  it('can open the account page and sign out', async () => {
    renderApp('/account');
    expect(await screen.findByText('amina@example.com')).toBeInTheDocument();

    await userEvent.click(button('Se déconnecter'));

    await waitFor(() => expect(location()).toBe('/login?next=%2Faccount'));
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('cartId')).toBeNull();
    expect(screen.getByRole('link', { name: 'Panier, 0 article(s)' })).toBeInTheDocument();
  });

  it('sees the orders of the account', async () => {
    jest.mocked(ordersApi.listOrders).mockResolvedValue([]);
    renderApp('/orders');

    await waitFor(() => expect(ordersApi.listOrders).toHaveBeenCalledWith());
  });

  it('gets the account cart on a device that has none', async () => {
    localStorage.removeItem('cartId');
    renderApp('/');

    expect(await screen.findByRole('link', { name: 'Panier, 1 article(s)' })).toBeInTheDocument();
    expect(auth.mergeCart).toHaveBeenCalledWith(undefined);
  });

  it('is signed out when the session expires', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Bonjour Amina' });

    act(() => void window.dispatchEvent(new Event(SESSION_EXPIRED)));

    expect(await screen.findByRole('link', { name: 'Se connecter' })).toBeInTheDocument();
  });
});

describe('protected route', () => {
  it('sends a guest to the login page and back afterwards', async () => {
    auth.login.mockResolvedValue(session);
    renderApp('/account');

    await fillLogin();
    expect(location()).toBe('/login?next=%2Faccount');
    await userEvent.click(button('Connexion'));

    await waitFor(() => expect(location()).toBe('/account'));
  });
});
