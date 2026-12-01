// Sample catalog. Prices are written in dinars and stored in millimes.

const digital = require('./seed-digital');
const extra = require('./seed-extra');
const packs = require('./seed-packs');
const sheets = require('./seed-specs');

// Running promotions: slug -> price in dinars before the reduction.
const promotions = {
  'portable-polyvalent-15': 2999,
  'portable-etudiant-14': 1349,
  'ecran-24-full-hd': 459,
  'ecran-34-ultrawide': 1690,
  'clavier-mecanique-azerty': 319,
  'souris-gaming-rgb': 109.9,
  'casque-micro-usb': 159,
  'carte-graphique-8-go': 1390,
  'ssd-nvme-1-to': 299,
  'ram-ddr4-16-go': 179,
  'routeur-wifi-6': 389,
  'sac-ordinateur-15': 99,
  'portable-bureautique-15': 1799,
  'portable-gamer-15': 3990,
  'ecran-27-full-hd': 579,
  'ecran-32-qhd': 1290,
  'casque-gaming-7-1': 199,
  'souris-productivite': 189.9,
  'enceintes-2-1': 279,
  'ssd-nvme-2-to': 579,
  'ram-ddr5-16-go': 249,
  'alimentation-650w': 319,
  'cle-usb-256-go': 89,
  'support-ecran-bras': 179,
};
const newArrivals = [
  'portable-convertible-13',
  'portable-creation-17',
  'ecran-27-4k-usb-c',
  'ecran-portable-15',
  'microphone-usb',
  'tablette-graphique',
  'carte-mere-atx',
  'adaptateur-usb-c-hdmi',
  'portable-ultra-leger-13',
  'ecran-34-incurve-175hz',
  'webcam-4k',
  'manette-pro',
  'processeur-12-coeurs',
  'ventirad-liquide-240',
  'station-accueil-double-ecran',
];

// Shown in the "Tendances" row of the home page.
const trending = [
  'portable-gamer-16',
  'ecran-27-qhd-165hz',
  'clavier-mecanique-azerty',
  'carte-graphique-12-go',
  'souris-gaming-rgb',
  'ssd-nvme-1-to',
  'ecran-34-ultrawide',
  'manette-pro',
  'webcam-full-hd',
  'portable-ultra-leger-13',
];

// Illustrations served by the frontend (scripts/generate-product-images.js).
const image = (slug) => `/products/${slug}.svg`;

/** e.g. ("Orvex", "portable-bureautique-14") -> "ORV-PB14" */
const reference = (brand, slug) => {
  const code = slug
    .split('-')
    .map((word) => (/\d/.test(word) ? word : word[0]))
    .join('');
  return `${brand.slice(0, 3)}-${code}`.toUpperCase();
};

const product = (
  category,
  slug,
  name,
  dinars,
  stock,
  description,
  { incoming = false, sheet = sheets[slug] } = {},
) => ({
  category,
  slug,
  name,
  price: Math.round(dinars * 1000),
  // Written every time, so that a promotion also ends when the catalog is updated.
  oldPrice: promotions[slug] ? Math.round(promotions[slug] * 1000) : null,
  newArrival: newArrivals.includes(slug),
  trending: trending.includes(slug),
  stock,
  incoming,
  description,
  imageUrl: image(slug),
  ...sheet,
  reference: reference(sheet.brand, slug),
});

const more = extra.map(([category, slug, name, brand, dinars, stock, specs, description]) =>
  product(category, slug, name, dinars, stock === 'incoming' ? 0 : stock, description, {
    incoming: stock === 'incoming',
    sheet: { brand, specs: Object.entries(specs).map(([key, value]) => ({ name: key, value })) },
  }),
);

// A code is never out of stock.
const DIGITAL_STOCK = 500;

const codes = digital.map(({ slug, name, brand, dinars, specs, description }) =>
  product('digital', slug, name, dinars, DIGITAL_STOCK, description, {
    sheet: { brand, specs },
  }),
);

const firstProducts = [
  product(
    'laptops',
    'portable-bureautique-14',
    'Portable bureautique 14"',
    1849,
    12,
    'Ordinateur portable léger, processeur 6 cœurs, 8 Go de RAM et SSD de 512 Go.',
  ),
  product(
    'laptops',
    'portable-polyvalent-15',
    'Portable polyvalent 15,6"',
    2649.5,
    8,
    'Écran Full HD, 16 Go de RAM et SSD de 512 Go pour travailler et étudier.',
  ),
  product(
    'laptops',
    'portable-gamer-16',
    'Portable gamer 16"',
    4989,
    2,
    'Carte graphique dédiée, écran 165 Hz, 16 Go de RAM et SSD de 1 To.',
  ),
  product(
    'laptops',
    'ultrabook-13-pro',
    'Ultrabook 13" Pro',
    3879,
    0,
    'Châssis en aluminium de 1,2 kg avec une longue autonomie.',
    { incoming: true },
  ),
  product(
    'monitors',
    'ecran-24-full-hd',
    'Écran 24" Full HD',
    389.9,
    25,
    'Dalle IPS 75 Hz aux bords fins, entrées HDMI et DisplayPort.',
  ),
  product(
    'monitors',
    'ecran-27-qhd-165hz',
    'Écran 27" QHD 165 Hz',
    879,
    14,
    'Définition 2560 × 1440, temps de réponse de 1 ms et pied réglable.',
  ),
  product(
    'monitors',
    'ecran-32-4k',
    'Écran 32" 4K',
    1329,
    5,
    'Très grande surface de travail en 3840 × 2160 avec USB-C.',
  ),
  product(
    'monitors',
    'ecran-34-ultrawide',
    'Écran 34" incurvé ultra-large',
    1465.5,
    4,
    'Format 21:9 incurvé, idéal pour le multitâche et le jeu.',
  ),
  product(
    'peripherals',
    'clavier-mecanique-azerty',
    'Clavier mécanique AZERTY',
    264.9,
    30,
    'Interrupteurs tactiles, rétroéclairage et câble détachable.',
  ),
  product(
    'peripherals',
    'souris-sans-fil-ergonomique',
    'Souris sans fil ergonomique',
    89.9,
    40,
    'Prise en main verticale, six boutons et batterie rechargeable.',
  ),
  product(
    'peripherals',
    'casque-micro-usb',
    'Casque-micro USB',
    129.5,
    22,
    'Micro antibruit et coussinets confortables pour la visioconférence.',
  ),
  product(
    'peripherals',
    'webcam-full-hd',
    'Webcam Full HD',
    134.9,
    18,
    'Image 1080p, double micro et cache de confidentialité.',
  ),
  product(
    'components',
    'processeur-8-coeurs',
    'Processeur 8 cœurs',
    985,
    10,
    'Processeur de bureau 8 cœurs et 16 fils pour le jeu et la création.',
  ),
  product(
    'components',
    'carte-graphique-12-go',
    'Carte graphique 12 Go',
    1879,
    3,
    'Carte dédiée avec 12 Go de mémoire et refroidissement à deux ventilateurs.',
  ),
  product(
    'components',
    'ram-ddr5-32-go',
    'Mémoire DDR5 32 Go',
    372.5,
    20,
    'Kit de deux barrettes de 16 Go à 6000 MT/s.',
  ),
  product(
    'components',
    'ssd-nvme-1-to',
    'SSD NVMe 1 To',
    245,
    35,
    'Stockage M.2 rapide, jusqu’à 5000 Mo/s en lecture.',
  ),
  product(
    'components',
    'alimentation-750w',
    'Alimentation 750 W',
    338.9,
    15,
    'Bloc modulaire certifié 80 Plus Gold et silencieux.',
  ),
  product(
    'accessories',
    'station-accueil-usb-c',
    "Station d'accueil USB-C",
    298.5,
    16,
    'Double sortie vidéo, Ethernet, ports USB et recharge 100 W.',
  ),
  product(
    'accessories',
    'sac-ordinateur-15',
    'Sac pour ordinateur 15,6"',
    74.9,
    50,
    'Sac à dos résistant à l’eau avec compartiment rembourré.',
  ),
  product(
    'accessories',
    'support-portable-aluminium',
    'Support portable en aluminium',
    59.5,
    28,
    'Support pliable et réglable qui améliore la posture et la ventilation.',
  ),
  product(
    'accessories',
    'tapis-souris-xl',
    'Tapis de souris XL',
    29.9,
    0,
    'Grande surface en tissu de 90 × 40 cm à base antidérapante.',
  ),
  product(
    'laptops',
    'portable-etudiant-14',
    'Portable étudiant 14"',
    1189,
    18,
    'Compact et autonome : processeur 4 cœurs, 8 Go de RAM et SSD de 256 Go.',
  ),
  product(
    'laptops',
    'portable-creation-17',
    'Portable création 17"',
    6290,
    1,
    'Grand écran QHD, 32 Go de RAM et carte graphique dédiée pour le montage.',
  ),
  product(
    'laptops',
    'portable-convertible-13',
    'Portable convertible tactile 13"',
    3049,
    7,
    'Écran tactile pivotant à 360 degrés avec stylet inclus.',
  ),
  product(
    'monitors',
    'ecran-22-bureautique',
    'Écran 22" bureautique',
    259,
    30,
    'Dalle Full HD antireflet, idéale pour le bureau et les études.',
  ),
  product(
    'monitors',
    'ecran-27-4k-usb-c',
    'Écran 27" 4K USB-C',
    1149.9,
    9,
    'Image 4K précise et un seul câble pour l’affichage et la recharge.',
  ),
  product(
    'monitors',
    'ecran-49-super-large',
    'Écran 49" incurvé super-large',
    3390,
    2,
    'Format 32:9 qui remplace deux écrans, taux de rafraîchissement de 120 Hz.',
  ),
  product(
    'monitors',
    'ecran-portable-15',
    'Écran portable 15,6"',
    545,
    15,
    'Second écran fin et léger, alimenté en USB-C, avec béquille intégrée.',
  ),
  product(
    'peripherals',
    'clavier-sans-fil-compact',
    'Clavier sans fil compact',
    119.9,
    26,
    'Format réduit, Bluetooth sur trois appareils et touches silencieuses.',
  ),
  product(
    'peripherals',
    'souris-gaming-rgb',
    'Souris gaming RGB',
    79.9,
    33,
    'Capteur de 16 000 points par pouce, légère et rétroéclairée.',
  ),
  product(
    'peripherals',
    'enceintes-bureau',
    'Enceintes de bureau 2.0',
    139,
    21,
    'Son stéréo clair avec réglage du volume en façade.',
  ),
  product(
    'peripherals',
    'microphone-usb',
    'Microphone USB de studio',
    249.5,
    12,
    'Capsule à condensateur pour la voix, branchement direct sans pilote.',
  ),
  product(
    'peripherals',
    'manette-sans-fil',
    'Manette sans fil',
    189,
    17,
    'Compatible PC, vibrations et vingt heures d’autonomie.',
  ),
  product(
    'peripherals',
    'imprimante-multifonction',
    'Imprimante multifonction Wi-Fi',
    459,
    8,
    'Imprime, copie et numérise, recto verso automatique.',
  ),
  product(
    'peripherals',
    'tablette-graphique',
    'Tablette graphique',
    319.9,
    4,
    'Surface A5 et stylet sensible à 8192 niveaux de pression.',
  ),
  product(
    'components',
    'boitier-moyen-tour',
    'Boîtier moyen tour',
    279,
    11,
    'Panneau vitré, trois ventilateurs inclus et rangement des câbles.',
  ),
  product(
    'components',
    'ventirad-processeur',
    'Ventirad pour processeur',
    149.9,
    19,
    'Quatre caloducs et ventilateur de 120 mm silencieux.',
  ),
  product(
    'components',
    'carte-mere-atx',
    'Carte mère ATX',
    665,
    9,
    'Quatre emplacements DDR5, deux ports M.2 et Wi-Fi intégré.',
  ),
  product(
    'components',
    'ssd-sata-2-to',
    'SSD SATA 2 To',
    394.5,
    14,
    'Format 2,5 pouces pour accélérer un ordinateur existant.',
  ),
  product(
    'components',
    'carte-graphique-8-go',
    'Carte graphique 8 Go',
    1199,
    6,
    'Jeu fluide en Full HD avec une faible consommation.',
  ),
  product(
    'components',
    'ram-ddr4-16-go',
    'Mémoire DDR4 16 Go',
    139.9,
    28,
    'Kit de deux barrettes de 8 Go à 3200 MT/s.',
  ),
  product(
    'accessories',
    'cle-usb-128-go',
    'Clé USB 128 Go',
    36.5,
    60,
    'Boîtier métallique et transferts rapides en USB 3.2.',
  ),
  product(
    'accessories',
    'routeur-wifi-6',
    'Routeur Wi-Fi 6',
    329,
    13,
    'Réseau double bande pour de nombreux appareils connectés.',
  ),
  product(
    'accessories',
    'onduleur-850va',
    'Onduleur 850 VA',
    365,
    7,
    'Protège l’ordinateur des coupures et des surtensions.',
  ),
  product(
    'accessories',
    'cable-hdmi-2m',
    'Câble HDMI 2.1 de 2 m',
    18.9,
    75,
    'Gaine tressée, compatible 4K à 120 Hz.',
  ),
  product(
    'laptops',
    'portable-gamer-18',
    'Portable gamer 18"',
    8999,
    0,
    'Très grand écran 240 Hz, 32 Go de RAM et carte graphique haut de gamme.',
    { incoming: true },
  ),
  product(
    'monitors',
    'ecran-oled-27',
    'Écran OLED 27" 240 Hz',
    2790,
    0,
    'Noirs profonds et temps de réponse quasi nul pour le jeu.',
    { incoming: true },
  ),
  product(
    'peripherals',
    'casque-sans-fil-bluetooth',
    'Casque sans fil à réduction de bruit',
    449.9,
    0,
    'Réduction de bruit active et trente heures d’autonomie.',
    { incoming: true },
  ),
  product(
    'components',
    'processeur-16-coeurs',
    'Processeur 16 cœurs',
    1899.5,
    0,
    'Puissance de calcul pour le montage vidéo et la compilation.',
    { incoming: true },
  ),
  product(
    'components',
    'carte-graphique-16-go',
    'Carte graphique 16 Go',
    3690,
    0,
    'Pour jouer en 4K et accélérer les logiciels de création.',
    { incoming: true },
  ),
  product(
    'components',
    'ssd-nvme-4-to',
    'SSD NVMe 4 To',
    1089,
    0,
    'Grande capacité et lecture jusqu’à 7000 Mo/s.',
    { incoming: true },
  ),
  product(
    'peripherals',
    'souris-filaire',
    'Souris filaire USB',
    14.9,
    90,
    'Souris optique simple et fiable, câble de 1,5 m.',
  ),
  product(
    'accessories',
    'spray-nettoyant-ecran',
    'Kit de nettoyage pour écran',
    9.9,
    120,
    'Spray sans alcool et chiffon en microfibre.',
  ),
  product(
    'accessories',
    'pate-thermique',
    'Pâte thermique 4 g',
    22.5,
    45,
    'Améliore le refroidissement du processeur.',
  ),
  product(
    'accessories',
    'adaptateur-usb-c-hdmi',
    'Adaptateur USB-C vers HDMI',
    44.9,
    38,
    'Relie un ordinateur récent à un écran ou un projecteur.',
  ),
];

const bySlug = new Map([...firstProducts, ...more].map((item) => [item.slug, item]));

// The price of a pack follows the prices of its contents.
const bundles = packs.map(({ slug, name, reduction, stock, contents, description }) => {
  const items = contents.map((content) => bySlug.get(content));
  const separately = items.reduce((total, item) => total + item.price, 0);

  return {
    category: 'packs',
    slug,
    name,
    // Rounded to 100 millimes, like every price of the catalog.
    price: Math.round((separately * (100 - reduction)) / 10000) * 100,
    oldPrice: separately,
    newArrival: false,
    trending: false,
    stock,
    incoming: false,
    description,
    imageUrl: image(slug),
    brand: '',
    specs: [
      { name: 'Contenu', value: `${items.length} articles` },
      ...items.map((item, index) => ({ name: `Article ${index + 1}`, value: item.name })),
      { name: 'Garantie', value: '1 an' },
    ],
    reference: slug.toUpperCase(),
  };
});

/** Two slugs can share their initials: the later reference gets a number. */
function withUniqueReferences(list) {
  const seen = new Map();
  return list.map((item) => {
    const count = (seen.get(item.reference) ?? 0) + 1;
    seen.set(item.reference, count);
    return count === 1 ? item : { ...item, reference: `${item.reference}-${count}` };
  });
}

module.exports = withUniqueReferences([...firstProducts, ...more, ...codes, ...bundles]);
