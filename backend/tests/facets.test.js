const request = require('supertest');
const app = require('../src/app');
const sheets = require('../src/utils/seed-specs');
const seedData = require('../src/utils/seed-data');
const { useDatabase, createProduct } = require('./helpers/db');

useDatabase();

const spec = (values) => Object.entries(values).map(([name, value]) => ({ name, value }));

beforeEach(async () => {
  const laptop = (name, brand, ram, storage) =>
    createProduct({
      name,
      brand,
      category: 'laptops',
      specs: spec({ RAM: ram, Stockage: storage, Garantie: '1 an' }),
    });
  await laptop('Portable A', 'Orvex', '8 Go', '1 To');
  await laptop('Portable B', 'Orvex', '16 Go', '512 Go');
  await laptop('Portable C', 'Zelto', '16 Go', '1 To');
  await createProduct({ name: 'Souris', brand: 'Kordan', category: 'peripherals' });
});

const get = (path) => request(app).get(`/api/products${path}`);
const names = async (query) =>
  (await get(`?${new URLSearchParams(query)}`)).body.data.map((product) => product.name);

describe('brand and specification filters', () => {
  it('keeps any of the chosen brands', async () => {
    expect(await names({ brand: 'Zelto,Kordan' })).toEqual(['Portable C', 'Souris']);
  });

  it('widens within a specification and narrows across them', async () => {
    expect(await names({ specs: 'RAM:8 Go|RAM:16 Go' })).toHaveLength(3);
    expect(await names({ specs: 'RAM:16 Go|Stockage:1 To' })).toEqual(['Portable C']);
    expect(await names({ specs: 'RAM:16 Go', brand: 'Orvex' })).toEqual(['Portable B']);
  });

  it('understands a brand typed in the search', async () => {
    expect(await names({ search: 'orvex' })).toEqual(['Portable A', 'Portable B']);
    expect(await names({ search: 'zelto portable' })).toEqual(['Portable C']);
    expect(await names({ search: 'orvex', brand: 'Zelto' })).toEqual([]);
  });

  it.each(['RAM', 'RAM:', ':8 Go', 'RAM:8 Go|'])('rejects specs written %p', async (specs) => {
    expect((await get(`?${new URLSearchParams({ specs })}`)).status).toBe(400);
  });
});

describe('GET /api/products/facets', () => {
  it('counts the brands and sorts values by size', async () => {
    const { body, status } = await get('/facets?category=laptops');

    expect(status).toBe(200);
    expect(body.brands).toEqual([
      { value: 'Orvex', count: 2 },
      { value: 'Zelto', count: 1 },
    ]);
    expect(body.specs).toEqual([
      {
        name: 'RAM',
        values: [
          { value: '8 Go', count: 1 },
          { value: '16 Go', count: 2 },
        ],
      },
      {
        name: 'Stockage',
        values: [
          { value: '512 Go', count: 1 },
          { value: '1 To', count: 2 },
        ],
      },
    ]);
  });

  it('covers the whole catalog without a category, and refuses an unknown one', async () => {
    expect((await get('/facets')).body.brands).toHaveLength(3);
    expect((await get('/facets?category=furniture')).status).toBe(400);
  });

  it('gives a sheet and a unique reference to every sample product', () => {
    const slugs = seedData.map((p) => p.slug);
    // No sheet is left without its product.
    expect(slugs).toEqual(expect.arrayContaining(Object.keys(sheets)));
    expect(new Set(seedData.map((p) => p.reference)).size).toBe(seedData.length);
    for (const product of seedData) {
      // A pack gathers several brands.
      if (product.category !== 'packs') expect(product.brand).not.toBe('');
      const names = product.specs.map((s) => s.name);
      expect(names).toContain(product.category === 'digital' ? 'Offre' : 'Garantie');
    }
  });
});
