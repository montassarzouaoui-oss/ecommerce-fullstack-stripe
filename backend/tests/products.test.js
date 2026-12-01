const request = require('supertest');
const app = require('../src/app');
const Product = require('../src/models/product.model');
const { seedProducts } = require('../src/utils/seed');
const seedData = require('../src/utils/seed-data');
const { useDatabase, createProduct } = require('./helpers/db');

useDatabase();

const list = async (query = '') => (await request(app).get(`/api/products${query}`)).body;
const names = (body) => body.data.map((product) => product.name);

describe('GET /api/products', () => {
  beforeEach(async () => {
    await createProduct({ name: 'Écran incurvé', category: 'monitors' });
    await createProduct({ name: 'Clavier', category: 'peripherals', description: 'Pour écran' });
    await createProduct({ name: 'Souris', category: 'peripherals' });
  });

  it('lists products alphabetically with pagination details', async () => {
    const response = await request(app).get('/api/products');

    expect(response.status).toBe(200);
    expect(names(response.body)).toEqual(['Clavier', 'Souris', 'Écran incurvé']);
    expect(response.body.pagination).toEqual({ page: 1, limit: 12, total: 3, totalPages: 1 });
  });

  it('exposes an id and no database internals', async () => {
    const [product] = (await list()).data;

    expect(product.id).toMatch(/^[a-f\d]{24}$/);
    expect(product).not.toHaveProperty('_id');
    expect(product).not.toHaveProperty('__v');
  });

  it('paginates', async () => {
    const body = await list('?page=2&limit=2');

    expect(names(body)).toEqual(['Écran incurvé']);
    expect(body.pagination).toMatchObject({ page: 2, total: 3, totalPages: 2 });
  });

  it('sorts by price in both directions', async () => {
    await Product.updateOne({ name: 'Clavier' }, { price: 3000 });
    await Product.updateOne({ name: 'Souris' }, { price: 1000 });
    await Product.updateOne({ name: 'Écran incurvé' }, { price: 2000 });

    expect(names(await list('?sort=price_asc'))).toEqual(['Souris', 'Écran incurvé', 'Clavier']);
    expect(names(await list('?sort=price_desc'))).toEqual(['Clavier', 'Écran incurvé', 'Souris']);
  });

  it('filters by price range, limits included', async () => {
    await Product.updateOne({ name: 'Clavier' }, { price: 3000 });
    await Product.updateOne({ name: 'Souris' }, { price: 1000 });
    await Product.updateOne({ name: 'Écran incurvé' }, { price: 2000 });

    expect(names(await list('?minPrice=2000'))).toEqual(['Clavier', 'Écran incurvé']);
    expect(names(await list('?maxPrice=2000'))).toEqual(['Souris', 'Écran incurvé']);
    expect(names(await list('?minPrice=1500&maxPrice=2500'))).toEqual(['Écran incurvé']);
  });

  it('can hide what is out of stock', async () => {
    await Product.updateOne({ name: 'Souris' }, { stock: 0 });

    expect(names(await list('?inStock=true'))).not.toContain('Souris');
    expect(names(await list('?inStock=false'))).toContain('Souris');
  });

  it.each(['sort=random', 'minPrice=-1', 'maxPrice=abc', 'inStock=yes'])(
    'rejects %s',
    async (query) => {
      expect((await request(app).get(`/api/products?${query}`)).status).toBe(400);
    },
  );

  it('marks and filters the products on their way', async () => {
    await Product.updateOne({ name: 'Souris' }, { stock: 0, incoming: true });

    const body = await list('?incoming=true');

    expect(names(body)).toEqual(['Souris']);
    expect(body.data[0].incoming).toBe(true);
    expect(names(await list('?incoming=true&inStock=true'))).toEqual([]);
    expect(names(await list('?incoming=false'))).toHaveLength(3);
  });

  it('no longer calls a product incoming once it has stock', async () => {
    await Product.updateOne({ name: 'Souris' }, { stock: 2, incoming: true });

    expect(names(await list('?incoming=true'))).toEqual([]);
    expect((await list()).data.every((product) => product.incoming === false)).toBe(true);
  });

  it('lists only real reductions as promotions, with their former price', async () => {
    await Product.updateOne({ name: 'Souris' }, { price: 1000, oldPrice: 1500 });
    // Not a reduction: the "former" price is lower than today's.
    await Product.updateOne({ name: 'Clavier' }, { price: 2000, oldPrice: 1500 });

    const body = await list('?promo=true');

    expect(names(body)).toEqual(['Souris']);
    expect(body.data[0]).toMatchObject({ price: 1000, oldPrice: 1500, newArrival: false });
    expect(names(await list('?promo=false'))).toHaveLength(3);
    const keyboard = (await list()).data.find((product) => product.name === 'Clavier');
    expect(keyboard).not.toHaveProperty('oldPrice');
  });

  it('combines promotions with the other filters', async () => {
    await Product.updateOne({ name: 'Souris' }, { price: 1000, oldPrice: 1500 });

    expect(names(await list('?promo=true&category=peripherals&maxPrice=1200'))).toEqual(['Souris']);
    expect(names(await list('?promo=true&category=monitors'))).toEqual([]);
  });

  it('filters by category', async () => {
    expect(names(await list('?category=peripherals'))).toEqual(['Clavier', 'Souris']);
  });

  it('searches without accents and ranks name matches first', async () => {
    expect(names(await list('?search=ecran'))).toEqual(['Écran incurvé', 'Clavier']);
  });

  it('combines search and category', async () => {
    expect(names(await list('?search=ecran&category=peripherals'))).toEqual(['Clavier']);
  });

  it('returns an empty list when nothing matches', async () => {
    const body = await list('?search=imprimante');

    expect(body).toMatchObject({ data: [], pagination: { total: 0, totalPages: 0 } });
  });
});

describe('GET /api/products/:id', () => {
  it('returns one product', async () => {
    const product = await createProduct({ name: 'Webcam', price: 3990 });

    const response = await request(app).get(`/api/products/${product.id}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: product.id, name: 'Webcam', price: 3990 });
  });

  it('returns 404 for an unknown id', async () => {
    const response = await request(app).get('/api/products/0123456789abcdef01234567');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});

describe('gift cards and subscriptions', () => {
  beforeEach(async () => {
    await createProduct({ name: 'Clavier', brand: 'Kordan', category: 'peripherals' });
    await createProduct({ name: 'Carte cadeau Steam', brand: 'Steam', category: 'digital' });
  });

  it('are left out of the general catalog and of its filters', async () => {
    const facets = await request(app).get('/api/products/facets');

    expect(names(await list())).toEqual(['Clavier']);
    expect(facets.body.brands.map((brand) => brand.value)).toEqual(['Kordan']);
  });

  it('are listed in their category', async () => {
    expect(names(await list('?category=digital'))).toEqual(['Carte cadeau Steam']);
  });

  it('are found by a search', async () => {
    expect(names(await list('?search=steam'))).toEqual(['Carte cadeau Steam']);
  });
});

describe('home page selections', () => {
  it('lists the trending products alone', async () => {
    await createProduct({ name: 'Clavier', trending: true });
    await createProduct({ name: 'Souris' });

    expect(names(await list('?trending=true'))).toEqual(['Clavier']);
  });

  it('sells each pack for less than its contents bought separately', () => {
    const packs = seedData.filter((product) => product.category === 'packs');

    expect(packs.length).toBeGreaterThanOrEqual(4);
    for (const pack of packs) {
      const contents = pack.specs
        .filter((spec) => spec.name.startsWith('Article'))
        .map((spec) => seedData.find((product) => product.name === spec.value));
      expect(pack.oldPrice).toBe(contents.reduce((total, item) => total + item.price, 0));
      expect(pack.price).toBeLessThan(pack.oldPrice);
    }
  });
});

describe('seedProducts', () => {
  it('can run twice without duplicates or new ids', async () => {
    const first = await seedProducts();
    const ids = (await Product.find().sort({ slug: 1 })).map((p) => p.id);
    const second = await seedProducts();

    expect(first).toEqual({ created: seedData.length, matched: 0 });
    expect(second).toEqual({ created: 0, matched: seedData.length });
    expect((await Product.find().sort({ slug: 1 })).map((p) => p.id)).toEqual(ids);
  });

  it('writes nothing if one product is invalid', async () => {
    const invalid = { ...seedData[1], price: 9.99 };

    await expect(seedProducts([seedData[0], invalid])).rejects.toThrow('price');
    expect(await Product.countDocuments()).toBe(0);
  });
});
