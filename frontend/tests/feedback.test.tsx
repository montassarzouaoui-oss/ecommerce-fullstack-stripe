import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authApi from '../src/api/auth';
import { ApiError } from '../src/api/errors';
import * as productsApi from '../src/api/products';
import { SHOW_AFTER } from '../src/components/BackToTop';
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
async function choose(list: HTMLElement, option: string) {
  await userEvent.click(list);
  await userEvent.click(screen.getByRole('option', { name: option }));
}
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

    await choose(await screen.findByRole('combobox', { name: 'Quantité' }), '3');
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

    await choose(screen.getByRole('combobox', { name: 'Rayon de recherche' }), 'Écrans');
    await userEvent.type(screen.getByRole('searchbox'), 'oled{Enter}');

    expect(location()).toBe('/?search=oled&category=monitors');
  });
});

describe('category bar', () => {
  const link = (name: string) =>
    within(screen.getByRole('navigation', { name: 'Rayons' })).getByRole('link', { name });
  const current = () =>
    within(screen.getByRole('navigation', { name: 'Rayons' }))
      .queryAllByRole('link', { current: 'page' })
      .map((item) => item.textContent);

  it('highlights what is being browsed', async () => {
    renderApp('/');
    expect(current()).toEqual(['Accueil']);

    await userEvent.click(link('Écrans'));
    expect(current()).toEqual(['Écrans']);

    await userEvent.click(link('Promotions'));
    expect(current()).toEqual(['Promotions']);
  });

  it('highlights nothing away from the catalog', () => {
    renderApp('/cart');

    expect(current()).toEqual([]);
  });
});

describe('catalog filters', () => {
  const slider = (name: string) => screen.getByRole('slider', { name });
  const move = (name: string, dinars: number) =>
    fireEvent.change(slider(name), { target: { value: String(dinars) } });
  const release = (name: string) => fireEvent.pointerUp(slider(name));

  it('sorts and limits the price, sending millimes to the API', async () => {
    renderApp('/?inStock=true');

    await choose(screen.getByRole('combobox', { name: 'Trier par' }), 'Prix décroissant');
    move('Prix minimum', 20);
    release('Prix minimum');
    move('Prix maximum', 200);
    release('Prix maximum');

    await waitFor(() =>
      expect(listProducts).toHaveBeenLastCalledWith({
        sort: 'price_desc',
        minPrice: 20000,
        maxPrice: 200000,
        inStock: true,
        page: 1,
      }),
    );
  });

  it('applies the price only when the handle is released', () => {
    renderApp('/');

    move('Prix minimum', 300);
    expect(slider('Prix minimum')).toHaveAttribute('aria-valuetext', '300 DT');
    expect(location()).toBe('/');

    release('Prix minimum');
    expect(location()).toBe('/?min=300');
  });

  it('works with the keyboard and keeps the focus on the handle', () => {
    renderApp('/');
    slider('Prix maximum').focus();

    move('Prix maximum', 1500);
    fireEvent.keyUp(slider('Prix maximum'), { key: 'ArrowLeft' });

    expect(location()).toBe('/?max=1500');
    expect(slider('Prix maximum')).toHaveFocus();
  });

  it('never lets the handles cross', () => {
    renderApp('/?max=300');

    move('Prix minimum', 3000);
    release('Prix minimum');

    expect(location()).toBe('/?max=300&min=299');
  });

  it('follows the address when the price filter is removed', async () => {
    renderApp('/?min=300&max=1500');
    expect(slider('Prix maximum')).toHaveValue('1500');

    await userEvent.click(button('Retirer le filtre 300 DT à 1500 DT'));

    expect(location()).toBe('/?view=all');
    expect(slider('Prix minimum')).toHaveValue('0');
    expect(slider('Prix maximum')).toHaveValue('9000');
  });

  const field = (name: string) => screen.getByRole('textbox', { name });

  it('moves by single dinars on the slider', () => {
    renderApp('/');

    move('Prix minimum', 137);
    release('Prix minimum');

    expect(slider('Prix minimum')).toHaveAttribute('step', '1');
    expect(location()).toBe('/?min=137');
  });

  it('adjusts a limit one dinar at a time with its buttons', async () => {
    renderApp('/?min=100');
    expect(button('Augmenter le prix maximum de 1 DT')).toBeDisabled();

    await userEvent.click(button('Augmenter le prix minimum de 1 DT'));
    expect(location()).toBe('/?min=101');

    await userEvent.click(button('Diminuer le prix maximum de 1 DT'));
    expect(location()).toBe('/?min=101&max=8999');

    await userEvent.click(button('Augmenter le prix maximum de 1 DT'));
    expect(location()).toBe('/?min=101');
  });

  it('stops the buttons before the limits cross', () => {
    renderApp('/?min=299&max=300');

    expect(button('Augmenter le prix minimum de 1 DT')).toBeDisabled();
    expect(button('Diminuer le prix maximum de 1 DT')).toBeDisabled();
  });

  it('applies amounts typed by hand, exactly as written', async () => {
    renderApp('/');
    const user = userEvent.setup();

    await user.type(field('Saisir le prix minimum'), '1a35');
    await user.type(field('Saisir le prix maximum'), '12345678{Enter}');

    expect(location()).toBe('/?min=135&max=12345');
    expect(slider('Prix minimum')).toHaveAttribute('aria-valuetext', '135 DT');
    expect(field('Saisir le prix maximum')).toHaveValue('12345');
  });

  it('applies a typed amount when its field is left', async () => {
    renderApp('/?max=300');
    const user = userEvent.setup();

    await user.clear(field('Saisir le prix maximum'));
    await user.type(field('Saisir le prix maximum'), '455');
    await user.tab();

    expect(location()).toBe('/?max=455');
  });

  it('refuses typed amounts in the wrong order', async () => {
    renderApp('/?max=100');
    const user = userEvent.setup();

    await user.type(field('Saisir le prix minimum'), '500{Enter}');

    expect(screen.getByText('Le minimum dépasse le maximum.')).toBeInTheDocument();
    expect(location()).toBe('/?max=100');
  });

  it('places a hand-written limit on the closest position', () => {
    renderApp('/?min=310&max=abc');

    expect(slider('Prix minimum')).toHaveValue('310');
    expect(slider('Prix maximum')).toHaveAttribute('aria-valuetext', 'Sans limite');
  });
});

describe('brands and categories', () => {
  beforeEach(() => {
    jest.mocked(productsApi.getFacets).mockImplementation(async (category) => ({
      brands: (category === 'monitors' ? ['Pixora'] : ['Kordan', 'Pixora']).map((value) => ({
        value,
        count: 1,
      })),
      specs: [],
    }));
  });

  it('unticks a brand that the chosen category does not sell, and keeps the others', async () => {
    renderApp('/?brand=Kordan,Pixora');
    await screen.findByRole('checkbox', { name: /Kordan/ });

    await userEvent.click(
      within(screen.getByRole('group', { name: 'Catégorie' })).getByRole('button', {
        name: 'Écrans',
      }),
    );

    await waitFor(() => expect(location()).toBe('/?brand=Pixora&category=monitors'));
    expect(
      screen.queryByRole('button', { name: 'Retirer le filtre Kordan' }),
    ).not.toBeInTheDocument();
    expect(await screen.findByRole('checkbox', { name: /Pixora/ })).toBeChecked();
  });

  it('keeps the choice while the brands cannot be loaded', async () => {
    jest.mocked(productsApi.getFacets).mockRejectedValue(new ApiError('NETWORK_ERROR'));
    renderApp('/?brand=Kordan&category=monitors');

    expect(await screen.findByRole('link', { name: 'Clavier' })).toBeInTheDocument();
    expect(location()).toBe('/?brand=Kordan&category=monitors');
  });
});

describe('results header', () => {
  const title = () => screen.getByRole('heading', { level: 1 }).textContent;

  it('names what is being browsed and counts the products', async () => {
    renderApp('/?category=monitors');

    expect(title()).toBe('Écrans');
    expect(await screen.findByText('produit', { exact: false, selector: 'p' })).toHaveTextContent(
      '1 produit',
    );
    expect(screen.queryByRole('button', { name: 'Tout effacer' })).not.toBeInTheDocument();
  });

  it('removes every filter at once', async () => {
    renderApp('/?search=clavier&inStock=true');
    expect(title()).toBe('« clavier »');

    await userEvent.click(button('Tout effacer'));

    expect(location()).toBe('/?view=all');
    expect(title()).toBe('Catalogue');
  });
});

describe('the "Tout" filter', () => {
  const categories = () => screen.getByRole('group', { name: 'Catégorie' });
  const choose = (name: string) =>
    userEvent.click(within(categories()).getByRole('button', { name }));
  const home = () => screen.queryByRole('region', { name: 'Bienvenue' });

  it('lists everything on the same page instead of going home', async () => {
    renderApp('/?category=monitors');

    await choose('Tout');

    expect(location()).toBe('/?view=all');
    expect(home()).not.toBeInTheDocument();
    const bar = screen.getByRole('navigation', { name: 'Rayons' });
    expect(within(bar).getByRole('link', { name: 'Accueil' })).not.toHaveAttribute('aria-current');
    await waitFor(() => expect(listProducts).toHaveBeenLastCalledWith({ page: 1 }));
  });

  it('leaves the home page for the list, then narrows it', async () => {
    renderApp('/');
    expect(home()).toBeInTheDocument();

    await choose('Tout');
    expect(home()).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Effacer les filtres' })).not.toBeInTheDocument();

    await choose('Écrans');
    expect(location()).toBe('/?category=monitors');
  });
});

describe('back to top button', () => {
  const scrollTo = (y: number) =>
    act(() => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    });

  it('appears once the page is scrolled and goes back up', async () => {
    window.scrollTo = jest.fn();
    renderApp('/cart');
    expect(screen.queryByRole('button', { name: 'Retour en haut' })).not.toBeInTheDocument();

    scrollTo(SHOW_AFTER + 1);
    await userEvent.click(button('Retour en haut'));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    scrollTo(0);
    expect(screen.queryByRole('button', { name: 'Retour en haut' })).not.toBeInTheDocument();
  });
});

describe('products on their way', () => {
  const coming = makeProduct({ id: 'p9', name: 'Écran OLED', stock: 0, incoming: true });

  it('are announced and cannot be bought yet', async () => {
    jest.mocked(productsApi.getProduct).mockResolvedValue(coming);
    renderApp('/products/p9');

    expect(await screen.findByText('En arrivage : bientôt disponible')).toBeInTheDocument();
    expect(button(/En arrivage : Écran OLED/)).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Acheter maintenant' })).not.toBeInTheDocument();
  });

  it('can be listed alone, instead of what is in stock', async () => {
    renderApp('/?inStock=true');

    await userEvent.click(screen.getByRole('checkbox', { name: 'En arrivage uniquement' }));

    expect(location()).toBe('/?incoming=true');
    await waitFor(() => expect(listProducts).toHaveBeenLastCalledWith({ incoming: true, page: 1 }));
    await userEvent.click(button('Retirer le filtre En arrivage'));
    expect(location()).toBe('/?view=all');
  });

  it('have their own entry in the category bar', async () => {
    renderApp('/cart');
    const bar = screen.getByRole('navigation', { name: 'Rayons' });

    await userEvent.click(within(bar).getByRole('link', { name: 'En arrivage' }));

    expect(location()).toBe('/?incoming=true');
    expect(within(bar).getByRole('link', { current: 'page' })).toHaveTextContent('En arrivage');
  });
});

describe('brands and specifications', () => {
  const laptop = makeProduct({
    name: 'Portable',
    brand: 'Orvex',
    reference: 'ORV-P1',
    specs: [
      { name: 'RAM', value: '16 Go' },
      { name: 'Garantie', value: '2 ans' },
    ],
  });

  beforeEach(() => {
    jest.mocked(productsApi.getFacets).mockResolvedValue({
      brands: [
        { value: 'Orvex', count: 2 },
        { value: 'Zelto', count: 1 },
      ],
      specs: [{ name: 'RAM', values: [{ value: '16 Go', count: 2 }] }],
    });
    listProducts.mockResolvedValue(makePage([laptop]));
  });

  const box = (name: RegExp) => screen.findByRole('checkbox', { name });

  it('filters by several brands and removes them one by one', async () => {
    renderApp('/');

    await userEvent.click(await box(/Orvex/));
    await userEvent.click(await box(/Zelto/));
    await waitFor(() =>
      expect(listProducts).toHaveBeenLastCalledWith({ brand: 'Orvex,Zelto', page: 1 }),
    );
    // Technical filters wait for a category.
    expect(screen.queryByRole('group', { name: 'RAM' })).not.toBeInTheDocument();

    await userEvent.click(button('Retirer le filtre Orvex'));
    expect(location()).toBe('/?brand=Zelto');
    await userEvent.click(await box(/Zelto/));
    expect(location()).toBe('/?view=all');
  });

  it('filters by specification inside a category, and drops it with the category', async () => {
    renderApp('/?category=laptops');

    await userEvent.click(await box(/16 Go/));
    await waitFor(() =>
      expect(listProducts).toHaveBeenLastCalledWith({
        category: 'laptops',
        specs: 'RAM:16 Go',
        page: 1,
      }),
    );
    expect(button('Retirer le filtre RAM : 16 Go')).toBeInTheDocument();

    await userEvent.click(button('Écrans'));
    expect(location()).toBe('/?category=monitors');
  });

  it('removes a specification and ignores a malformed one in the address', async () => {
    renderApp('/?category=laptops&specs=RAM%3A16+Go%7Cbroken');

    await userEvent.click(await screen.findByRole('button', { name: /RAM : 16 Go/ }));

    expect(location()).toBe('/?category=laptops');
  });

  it('shows the brand, reference and technical sheet of a product', async () => {
    jest.mocked(productsApi.getProduct).mockResolvedValue(laptop);
    renderApp('/products/p1');

    const table = await screen.findByRole('table', { name: 'Fiche technique' });
    expect(within(table).getByRole('row', { name: 'RAM 16 Go' })).toBeInTheDocument();
    expect(screen.getByText(/Réf\. ORV-P1/)).toBeInTheDocument();
    // The brand also appears on the similar products: the link is in the details.
    expect(screen.getByRole('link', { name: 'Orvex' })).toHaveAttribute('href', '/?brand=Orvex');
  });

  it('leads from the home page to a brand', async () => {
    renderApp('/');

    await userEvent.click(
      within(screen.getByRole('navigation', { name: 'Marques' })).getByRole('link', {
        name: 'Zelto',
      }),
    );

    expect(location()).toBe('/?brand=Zelto');
  });
});

describe('promotions', () => {
  const reduced = makeProduct({ price: 85000, oldPrice: 100000, newArrival: true });
  const plain = (text: string | null) => (text ?? '').replace(/\s/g, ' ');

  it('show the reduction, the former price and the new badge on the card', async () => {
    listProducts.mockResolvedValue(makePage([reduced]));
    renderApp('/?promo=true');

    expect(await screen.findByText('−15 %')).toBeInTheDocument();
    expect(screen.getByText('Nouveau')).toBeInTheDocument();
    expect(plain(screen.getByText('Ancien prix :').parentElement!.textContent)).toBe(
      'Ancien prix : 100,000 DT',
    );
    expect(listProducts).toHaveBeenCalledWith({ promo: true, page: 1 });
  });

  it('say what is saved on the product page', async () => {
    jest.mocked(productsApi.getProduct).mockResolvedValue(reduced);
    renderApp('/products/p1');

    expect(await screen.findByText(/Vous économisez 15,000\sDT/)).toBeInTheDocument();
  });

  it('show nothing special on a product at its normal price', async () => {
    renderApp('/');
    await screen.findByRole('link', { name: 'Clavier' });

    expect(screen.queryByText('Nouveau')).not.toBeInTheDocument();
    expect(screen.queryByText('Ancien prix :')).not.toBeInTheDocument();
  });

  it('can be filtered with a switch, then removed', async () => {
    renderApp('/');

    await userEvent.click(screen.getByRole('checkbox', { name: 'En promotion' }));
    expect(location()).toBe('/?promo=true');
    await userEvent.click(button('Retirer le filtre En promotion'));

    expect(location()).toBe('/?view=all');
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
