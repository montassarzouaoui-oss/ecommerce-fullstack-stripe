// Gift cards and subscriptions. The service names are real ones, but this is a
// demonstration: the shop is not affiliated with them and delivers no code.

const STORES = 'Boutiques d’applications';
const GAMES = 'Jeux vidéo';
const MEDIA = 'Vidéo et musique';
const SOFTWARE = 'Logiciels et sécurité';

const NOTICE = 'Produit de démonstration : aucun code n’est délivré.';

const digital = (slug, name, brand, dinars, specs) => ({
  slug,
  name,
  brand,
  dinars,
  specs,
});

/** One gift card per value, e.g. cards('Steam', 'steam', GAMES, [[10, 38]]). */
const cards = (brand, key, universe, values) =>
  values.map(([value, dinars]) =>
    digital(`carte-${key}-${value}`, `Carte cadeau ${brand} ${value}\u00a0$`, brand, dinars, {
      Offre: 'Carte cadeau',
      Valeur: `${value}\u00a0$`,
      Univers: universe,
    }),
  );

/** One subscription of a given length. */
const plan = (slug, name, brand, universe, duration, dinars) =>
  digital(`abonnement-${slug}`, `${name} – ${duration}`, brand, dinars, {
    Offre: 'Abonnement',
    Durée: duration,
    Univers: universe,
  });

module.exports = [
  ...cards('Google Play', 'google-play', STORES, [
    [5, 19.9],
    [10, 38.5],
    [25, 92],
    [50, 179],
  ]),
  ...cards('Apple', 'apple', STORES, [
    [5, 20.5],
    [10, 39.5],
    [25, 94],
    [50, 182],
  ]),
  ...cards('Amazon', 'amazon', STORES, [
    [10, 39],
    [25, 93],
    [50, 181],
  ]),
  ...cards('Steam', 'steam', GAMES, [
    [5, 20],
    [10, 38],
    [20, 75.5],
    [50, 183],
  ]),
  ...cards('PlayStation', 'playstation', GAMES, [
    [10, 40],
    [20, 76],
    [50, 185],
  ]),
  ...cards('Xbox', 'xbox', GAMES, [
    [10, 39.9],
    [25, 95],
  ]),
  ...cards('Nintendo', 'nintendo', GAMES, [
    [15, 58],
    [25, 94.5],
  ]),
  ...cards('Roblox', 'roblox', GAMES, [
    [10, 41],
    [25, 96.5],
  ]),

  plan('playstation-plus-1', 'PlayStation Plus Essential', 'PlayStation', GAMES, '1 mois', 33),
  plan('playstation-plus-12', 'PlayStation Plus Essential', 'PlayStation', GAMES, '12 mois', 269),
  plan('game-pass-1', 'Xbox Game Pass Ultimate', 'Xbox', GAMES, '1 mois', 55),
  plan('game-pass-3', 'Xbox Game Pass Ultimate', 'Xbox', GAMES, '3 mois', 155),
  plan('switch-online-12', 'Nintendo Switch Online', 'Nintendo', GAMES, '12 mois', 79),
  plan('ea-play-1', 'EA Play', 'EA', GAMES, '1 mois', 17.5),

  plan('netflix-standard-1', 'Netflix Standard', 'Netflix', MEDIA, '1 mois', 47.5),
  plan('netflix-premium-1', 'Netflix Premium', 'Netflix', MEDIA, '1 mois', 66),
  plan('spotify-1', 'Spotify Premium', 'Spotify', MEDIA, '1 mois', 22.9),
  plan('spotify-3', 'Spotify Premium', 'Spotify', MEDIA, '3 mois', 64),
  plan('spotify-12', 'Spotify Premium', 'Spotify', MEDIA, '12 mois', 229),
  plan('youtube-premium-1', 'YouTube Premium', 'YouTube', MEDIA, '1 mois', 27),
  plan('disney-plus-1', 'Disney+', 'Disney+', MEDIA, '1 mois', 31.5),
  plan('disney-plus-12', 'Disney+', 'Disney+', MEDIA, '12 mois', 299),
  plan('apple-music-1', 'Apple Music', 'Apple', MEDIA, '1 mois', 23.5),
  plan('apple-tv-1', 'Apple TV+', 'Apple', MEDIA, '1 mois', 29.5),
  plan('crunchyroll-1', 'Crunchyroll', 'Crunchyroll', MEDIA, '1 mois', 25),

  plan('microsoft-365-perso', 'Microsoft 365 Personnel', 'Microsoft', SOFTWARE, '12 mois', 249),
  plan('microsoft-365-famille', 'Microsoft 365 Famille', 'Microsoft', SOFTWARE, '12 mois', 349),
  plan('icloud-200', 'iCloud+ 200 Go', 'Apple', SOFTWARE, '1 mois', 10.5),
  plan('google-one-100', 'Google One 100 Go', 'Google', SOFTWARE, '12 mois', 69),
  plan('adobe-cc-1', 'Adobe Creative Cloud', 'Adobe', SOFTWARE, '1 mois', 189),
  plan('canva-pro-1', 'Canva Pro', 'Canva', SOFTWARE, '1 mois', 45),
  plan('norton-360-12', 'Norton 360', 'Norton', SOFTWARE, '12 mois', 99),
  plan('kaspersky-12', 'Kaspersky Standard', 'Kaspersky', SOFTWARE, '12 mois', 89),
  plan('nordvpn-12', 'NordVPN', 'NordVPN', SOFTWARE, '12 mois', 199),
].map((item) => ({
  ...item,
  specs: Object.entries(item.specs).map(([name, value]) => ({ name, value })),
  description:
    item.specs.Offre === 'Carte cadeau'
      ? `Crédit de ${item.specs.Valeur} à utiliser sur un compte ${item.brand}. ${NOTICE}`
      : `Accès au service pendant ${item.specs.Durée}. ${NOTICE}`,
}));
