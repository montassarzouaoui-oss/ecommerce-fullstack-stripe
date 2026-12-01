// Brand and technical sheet of each sample product, by slug.
// The brands are invented for this project: no real manufacturer is described.

/** Names are the ones shoppers can filter on (see FILTERABLE_SPECS) or plain details. */
const sheet = (brand, specs) => ({
  brand,
  specs: Object.entries(specs).map(([name, value]) => ({ name, value })),
});

const laptop = (brand, processor, ram, storage, screen, weight, warranty = '1 an') =>
  sheet(brand, {
    Processeur: processor,
    RAM: ram,
    Stockage: storage,
    Écran: screen,
    Poids: weight,
    Garantie: warranty,
  });

const monitor = (brand, screen, resolution, rate, panel, warranty = '2 ans') =>
  sheet(brand, {
    Écran: screen,
    Définition: resolution,
    Fréquence: rate,
    Dalle: panel,
    Garantie: warranty,
  });

module.exports = {
  'portable-bureautique-14': laptop('Orvex', '6 cœurs', '8 Go', '512 Go', '14"', '1,4 kg'),
  'portable-polyvalent-15': laptop('Veltra', '8 cœurs', '16 Go', '512 Go', '15,6"', '1,7 kg'),
  'portable-gamer-16': laptop('Zelto', '8 cœurs', '16 Go', '1 To', '16"', '2,4 kg', '2 ans'),
  'ultrabook-13-pro': laptop('Orvex', '8 cœurs', '16 Go', '1 To', '13"', '1,2 kg', '2 ans'),
  'portable-etudiant-14': laptop('Veltra', '4 cœurs', '8 Go', '256 Go', '14"', '1,5 kg'),
  'portable-creation-17': laptop('Zelto', '16 cœurs', '32 Go', '1 To', '17"', '2,6 kg', '2 ans'),
  'portable-convertible-13': laptop('Orvex', '8 cœurs', '16 Go', '512 Go', '13"', '1,3 kg'),
  'portable-gamer-18': laptop('Zelto', '16 cœurs', '32 Go', '2 To', '18"', '3,1 kg', '3 ans'),

  'ecran-24-full-hd': monitor('Pixora', '24"', 'Full HD', '75 Hz', 'IPS'),
  'ecran-27-qhd-165hz': monitor('Pixora', '27"', 'QHD', '165 Hz', 'IPS'),
  'ecran-32-4k': monitor('Veltra', '32"', '4K', '60 Hz', 'VA', '3 ans'),
  'ecran-34-ultrawide': monitor('Zelto', '34"', 'UWQHD', '144 Hz', 'VA'),
  'ecran-22-bureautique': monitor('Veltra', '22"', 'Full HD', '75 Hz', 'VA', '1 an'),
  'ecran-27-4k-usb-c': monitor('Pixora', '27"', '4K', '60 Hz', 'IPS', '3 ans'),
  'ecran-49-super-large': monitor('Zelto', '49"', 'DQHD', '120 Hz', 'VA'),
  'ecran-portable-15': monitor('Orvex', '15,6"', 'Full HD', '60 Hz', 'IPS', '1 an'),
  'ecran-oled-27': monitor('Pixora', '27"', 'QHD', '240 Hz', 'OLED', '3 ans'),

  'clavier-mecanique-azerty': sheet('Kordan', {
    Connexion: 'Filaire',
    Disposition: 'AZERTY',
    Type: 'Mécanique',
    Garantie: '2 ans',
  }),
  'souris-sans-fil-ergonomique': sheet('Kordan', {
    Connexion: 'Sans fil',
    Boutons: '6',
    Garantie: '1 an',
  }),
  'casque-micro-usb': sheet('Ardesa', { Connexion: 'Filaire', Port: 'USB', Garantie: '1 an' }),
  'webcam-full-hd': sheet('Ardesa', {
    Connexion: 'Filaire',
    Définition: 'Full HD',
    Garantie: '1 an',
  }),
  'clavier-sans-fil-compact': sheet('Veltra', {
    Connexion: 'Sans fil',
    Disposition: 'AZERTY',
    Garantie: '1 an',
  }),
  'souris-gaming-rgb': sheet('Zelto', {
    Connexion: 'Filaire',
    Sensibilité: '16 000 ppp',
    Garantie: '2 ans',
  }),
  'enceintes-bureau': sheet('Ardesa', { Connexion: 'Filaire', Canaux: '2.0', Garantie: '1 an' }),
  'microphone-usb': sheet('Ardesa', { Connexion: 'Filaire', Port: 'USB', Garantie: '2 ans' }),
  'manette-sans-fil': sheet('Kordan', {
    Connexion: 'Sans fil',
    Autonomie: '20 h',
    Garantie: '1 an',
  }),
  'imprimante-multifonction': sheet('Veltra', {
    Connexion: 'Sans fil',
    Fonctions: 'Impression, copie, numérisation',
    Garantie: '1 an',
  }),
  'tablette-graphique': sheet('Pixora', {
    Connexion: 'Filaire',
    Format: 'A5',
    Pression: '8192 niveaux',
    Garantie: '1 an',
  }),
  'casque-sans-fil-bluetooth': sheet('Ardesa', {
    Connexion: 'Sans fil',
    Autonomie: '30 h',
    Garantie: '2 ans',
  }),
  'souris-filaire': sheet('Veltra', { Connexion: 'Filaire', Câble: '1,5 m', Garantie: '1 an' }),

  'processeur-8-coeurs': sheet('Nexion', {
    Processeur: '8 cœurs',
    Fils: '16',
    Garantie: '3 ans',
  }),
  'processeur-16-coeurs': sheet('Nexion', {
    Processeur: '16 cœurs',
    Fils: '32',
    Garantie: '3 ans',
  }),
  'carte-graphique-12-go': sheet('Zelto', {
    'Mémoire vidéo': '12 Go',
    Ventilateurs: '2',
    Garantie: '2 ans',
  }),
  'carte-graphique-8-go': sheet('Zelto', {
    'Mémoire vidéo': '8 Go',
    Ventilateurs: '2',
    Garantie: '2 ans',
  }),
  'carte-graphique-16-go': sheet('Nexion', {
    'Mémoire vidéo': '16 Go',
    Ventilateurs: '2',
    Garantie: '3 ans',
  }),
  'ram-ddr5-32-go': sheet('Kordan', { RAM: '32 Go', Type: 'DDR5', Garantie: '3 ans' }),
  'ram-ddr4-16-go': sheet('Kordan', { RAM: '16 Go', Type: 'DDR4', Garantie: '3 ans' }),
  'ssd-nvme-1-to': sheet('Orvex', { Stockage: '1 To', Format: 'M.2 NVMe', Garantie: '3 ans' }),
  'ssd-nvme-4-to': sheet('Orvex', { Stockage: '4 To', Format: 'M.2 NVMe', Garantie: '3 ans' }),
  'ssd-sata-2-to': sheet('Veltra', { Stockage: '2 To', Format: '2,5" SATA', Garantie: '2 ans' }),
  'alimentation-750w': sheet('Nexion', {
    Puissance: '750 W',
    Certification: '80 Plus Gold',
    Garantie: '3 ans',
  }),
  'boitier-moyen-tour': sheet('Nexion', {
    Format: 'Moyen tour',
    Ventilateurs: '3',
    Garantie: '1 an',
  }),
  'ventirad-processeur': sheet('Nexion', {
    Ventilateur: '120 mm',
    Caloducs: '4',
    Garantie: '2 ans',
  }),
  'carte-mere-atx': sheet('Orvex', { Format: 'ATX', Mémoire: 'DDR5', Garantie: '3 ans' }),

  'station-accueil-usb-c': sheet('Orvex', { Port: 'USB-C', Recharge: '100 W', Garantie: '2 ans' }),
  'sac-ordinateur-15': sheet('Veltra', { Taille: '15,6"', Garantie: '1 an' }),
  'support-portable-aluminium': sheet('Veltra', { Matière: 'Aluminium', Garantie: '1 an' }),
  'tapis-souris-xl': sheet('Kordan', { Dimensions: '90 × 40 cm', Garantie: '6 mois' }),
  'cle-usb-128-go': sheet('Orvex', { Stockage: '128 Go', Port: 'USB 3.2', Garantie: '2 ans' }),
  'routeur-wifi-6': sheet('Nexion', { Connexion: 'Sans fil', Norme: 'Wi-Fi 6', Garantie: '2 ans' }),
  'onduleur-850va': sheet('Nexion', { Puissance: '850 VA', Prises: '4', Garantie: '2 ans' }),
  'cable-hdmi-2m': sheet('Ardesa', { Longueur: '2 m', Norme: 'HDMI 2.1', Garantie: '1 an' }),
  'spray-nettoyant-ecran': sheet('Ardesa', { Contenu: 'Spray et chiffon', Garantie: '6 mois' }),
  'pate-thermique': sheet('Nexion', { Quantité: '4 g', Garantie: '6 mois' }),
  'adaptateur-usb-c-hdmi': sheet('Ardesa', { Port: 'USB-C', Norme: 'HDMI', Garantie: '1 an' }),
};
