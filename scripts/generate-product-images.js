// Draws one illustration per product into frontend/public/products/<slug>.svg.
// Original artwork made for this project: no external images and no brand logos.
//   node scripts/generate-product-images.js
const fs = require('node:fs');
const path = require('node:path');
const products = require('../backend/src/utils/seed-data');

const OUTPUT = path.join(__dirname, '..', 'frontend', 'public', 'products');

const BACKGROUNDS = {
  laptops: ['#eef0ff', '#d9dbf8'],
  monitors: ['#e8f3ff', '#cfe4fa'],
  peripherals: ['#f3ecff', '#e2d5f8'],
  components: ['#e9f7f3', '#cdeae1'],
  accessories: ['#fff3e8', '#f8dfc8'],
};

const rect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const circle = (cx, cy, r, fill, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d, color, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const shadow = (cx, cy, rx) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="12" fill="#1f1f3d" opacity="0.12"/>`;

/** What is shown on a screen: a soft abstract wallpaper. */
const wallpaper = (x, y, w, h) =>
  rect(x, y, w, h, 4, 'url(#screen)') +
  `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 60" preserveAspectRatio="none">` +
  shape('M0 44 C25 24 45 58 70 36 S100 30 100 30 V60 H0Z', '#ffffff', 'opacity="0.16"') +
  shape('M0 52 C30 38 55 62 100 42 V60 H0Z', '#ffffff', 'opacity="0.2"') +
  '</svg>';

function laptop({ width = 320, lid = 'url(#metal)' } = {}) {
  const x = 300 - width / 2;
  return (
    shadow(300, 318, width / 2 + 50) +
    rect(x, 82, width, 200, 14, lid) +
    wallpaper(x + 12, 94, width - 24, 172) +
    shape(`M${x - 38} 286 H${x + width + 38} L${x + width + 22} 306 H${x - 22}Z`, 'url(#metal)') +
    rect(262, 286, 76, 7, 3, '#8a8da6')
  );
}

function monitor({ width, height, curved = false }) {
  const x = 300 - width / 2;
  const y = 196 - height / 2 - 20;
  const bottom = y + height;
  const frame = curved
    ? shape(
        `M${x} ${y} Q300 ${y + 28} ${x + width} ${y} V${bottom} Q300 ${bottom - 28} ${x} ${bottom}Z`,
        'url(#dark)',
      ) +
      shape(
        `M${x + 10} ${y + 12} Q300 ${y + 38} ${x + width - 10} ${y + 12} V${bottom - 12} Q300 ${bottom - 38} ${x + 10} ${bottom - 12}Z`,
        'url(#screen)',
      )
    : rect(x, y, width, height, 10, 'url(#dark)') +
      wallpaper(x + 9, y + 9, width - 18, height - 22);
  const neck = curved ? bottom - 30 : bottom;
  return (
    shadow(300, 342, 130) +
    rect(285, neck - 4, 30, 336 - neck, 4, 'url(#metal)') +
    rect(222, 328, 156, 12, 6, 'url(#metal)') +
    frame
  );
}

const keyboard = () =>
  shadow(300, 300, 240) +
  rect(70, 140, 460, 150, 16, 'url(#dark)') +
  repeat(4, (row) =>
    repeat(12 - (row % 2), (key) =>
      rect(
        86 + key * 36 + (row % 2) * 18,
        155 + row * 26,
        30,
        21,
        5,
        row === 0 && key === 0 ? '#7f85f5' : '#e9eaf6',
      ),
    ),
  ) +
  rect(86, 261, 68, 19, 5, '#cfd1e6') +
  rect(160, 261, 250, 19, 5, '#e9eaf6') +
  rect(416, 261, 98, 19, 5, '#7f85f5');

const mouse = () =>
  shadow(305, 322, 110) +
  shape(
    'M300 70 C370 70 392 150 388 215 C384 285 350 318 300 318 C244 318 214 280 216 215 C218 140 240 70 300 70Z',
    'url(#dark)',
  ) +
  line('M300 78 V168', '#7d80a0', 3) +
  rect(290, 105, 20, 42, 10, '#7f85f5') +
  line('M226 190 C262 205 340 205 380 190', '#7d80a0', 3) +
  rect(222, 218, 16, 34, 8, '#9ea2ff');

const headset = () =>
  shadow(300, 332, 140) +
  line('M200 232 V190 C200 60 400 60 400 190 V232', '#34344e', 20) +
  rect(165, 200, 62, 112, 28, 'url(#dark)') +
  rect(373, 200, 62, 112, 28, 'url(#dark)') +
  rect(215, 216, 20, 80, 10, '#7f85f5') +
  rect(365, 216, 20, 80, 10, '#7f85f5') +
  line('M190 296 C190 340 232 336 268 322', '#34344e', 8) +
  rect(262, 308, 38, 20, 10, '#7f85f5');

const webcam = () =>
  shadow(300, 332, 120) +
  shape('M250 300 L272 248 H328 L350 300 H318 L300 276 L282 300Z', 'url(#metal)') +
  rect(180, 112, 240, 140, 68, 'url(#dark)') +
  circle(300, 182, 56, '#4a4b6a') +
  circle(300, 182, 38, 'url(#screen)') +
  circle(300, 182, 16, '#17172b') +
  circle(286, 168, 9, '#ffffff', 'opacity="0.8"') +
  circle(216, 182, 5, '#9ea2ff') +
  circle(384, 182, 5, '#9ea2ff');

const processor = () =>
  shadow(300, 336, 130) +
  repeat(9, (i) =>
    [
      rect(206 + i * 23, 62, 7, 22, 2, '#c9a94f'),
      rect(206 + i * 23, 306, 7, 22, 2, '#c9a94f'),
      rect(168, 101 + i * 22, 22, 7, 2, '#c9a94f'),
      rect(410, 101 + i * 22, 22, 7, 2, '#c9a94f'),
    ].join(''),
  ) +
  rect(186, 80, 228, 230, 14, '#2f6f5e') +
  rect(214, 108, 172, 174, 10, 'url(#metal)') +
  rect(262, 158, 76, 76, 8, '#5b5fc7') +
  line('M280 196 H320 M300 176 V216', '#ffffff', 6, 'opacity="0.85"') +
  shape('M200 292 L200 270 L222 292Z', '#e6c768');

const graphicsCard = () =>
  shadow(300, 318, 250) +
  rect(62, 112, 20, 190, 4, 'url(#metal)') +
  rect(82, 130, 456, 148, 18, 'url(#dark)') +
  [210, 390]
    .map(
      (cx) =>
        circle(cx, 204, 62, '#17172b') +
        repeat(
          9,
          (i) =>
            `<path d="M${cx} 204 Q${cx + 30} 178 ${cx + 12} 150" fill="none" stroke="#6f73a8" stroke-width="12" stroke-linecap="round" transform="rotate(${i * 40} ${cx} 204)"/>`,
        ) +
        circle(cx, 204, 17, '#7f85f5'),
    )
    .join('') +
  rect(120, 278, 220, 20, 3, '#c9a94f') +
  rect(470, 150, 48, 8, 4, '#7f85f5');

const memory = () =>
  shadow(300, 320, 220) +
  [0, 1]
    .map((i) => {
      const y = 108 + i * 108;
      return (
        rect(90, y, 420, 74, 8, '#2f6f5e') +
        rect(98, y + 8, 404, 38, 8, 'url(#dark)') +
        rect(250, y + 20, 100, 12, 6, '#7f85f5') +
        repeat(36, (p) => rect(100 + p * 11.2, y + 58, 6, 22, 1, '#d9b958'))
      );
    })
    .join('');

const ssd = () =>
  shadow(300, 290, 230) +
  rect(78, 148, 444, 108, 8, '#26433c') +
  repeat(10, (i) => rect(62, 154 + i * 10, 20, 6, 1, '#d9b958')) +
  rect(104, 164, 72, 76, 6, 'url(#dark)') +
  rect(194, 164, 190, 76, 6, 'url(#metal)') +
  rect(214, 188, 110, 10, 5, '#5b5fc7') +
  rect(214, 208, 70, 8, 4, '#8a8da6') +
  rect(404, 164, 78, 76, 6, 'url(#dark)') +
  circle(506, 202, 9, '#e9f7f3');

const powerSupply = () =>
  shadow(300, 332, 190) +
  rect(150, 96, 300, 228, 18, 'url(#dark)') +
  circle(272, 210, 92, '#17172b') +
  repeat(4, (i) => circle(272, 210, 22 + i * 22, 'none', 'stroke="#8286b0" stroke-width="4"')) +
  line('M180 210 H364 M272 118 V302', '#8286b0', 4) +
  circle(272, 210, 16, '#7f85f5') +
  rect(390, 128, 36, 50, 6, '#0f0f1f') +
  rect(396, 198, 24, 36, 5, '#7f85f5') +
  line('M450 150 C505 150 480 90 540 92', '#34344e', 10) +
  line('M450 190 C520 190 495 270 545 262', '#34344e', 10);

const dock = () =>
  shadow(300, 288, 220) +
  line('M132 190 C80 190 100 110 50 112', '#34344e', 9) +
  rect(112, 164, 376, 108, 22, 'url(#metal)') +
  rect(126, 180, 348, 76, 14, 'url(#dark)') +
  repeat(3, (i) => rect(150 + i * 52, 206, 38, 16, 4, '#d9dbf8')) +
  repeat(2, (i) => rect(316 + i * 46, 208, 32, 12, 6, '#7f85f5')) +
  rect(414, 200, 32, 30, 4, '#d9dbf8') +
  circle(458, 192, 4, '#6fe3a5');

const bag = () =>
  shadow(300, 342, 140) +
  line('M250 96 C250 40 350 40 350 96', '#34344e', 16) +
  rect(180, 82, 240, 256, 52, 'url(#dark)') +
  rect(208, 200, 184, 112, 26, '#4b4d78') +
  line('M226 222 H374', '#9ea2ff', 5) +
  rect(290, 222, 20, 34, 6, '#9ea2ff') +
  line('M214 152 C250 128 350 128 386 152', '#9ea2ff', 5);

const stand = () =>
  shadow(300, 330, 190) +
  shape('M190 320 L262 214 L290 214 L232 320Z', 'url(#metal)') +
  shape('M410 320 L338 214 L310 214 L368 320Z', 'url(#metal)') +
  rect(160, 314, 280, 14, 7, 'url(#metal)') +
  shape('M150 228 L206 104 H430 L452 228Z', 'url(#metal)') +
  repeat(4, (i) => line(`M${232 + i * 52} 132 L${222 + i * 56} 200`, '#8a8da6', 10)) +
  rect(144, 224, 314, 14, 7, '#8a8da6');

const mousePad = () =>
  shadow(300, 300, 240) +
  shape('M110 122 H490 L542 280 Q546 292 532 292 H68 Q54 292 58 280Z', 'url(#dark)') +
  line('M124 138 H476 L520 274 H80Z', '#7f85f5', 4, 'stroke-dasharray="9 9"') +
  shape(
    'M388 160 C426 160 440 204 436 230 C432 258 412 268 392 268 C366 268 354 250 356 224 C358 190 366 160 388 160Z',
    '#e9eaf6',
  ) +
  line('M392 166 V204', '#8a8da6', 4);

const DRAWINGS = {
  'portable-bureautique-14': () => laptop({ width: 290 }),
  'portable-polyvalent-15': () => laptop({ width: 330 }),
  'portable-gamer-16': () => laptop({ width: 350, lid: 'url(#dark)' }),
  'ultrabook-13-pro': () => laptop({ width: 270 }),
  'ecran-24-full-hd': () => monitor({ width: 320, height: 200 }),
  'ecran-27-qhd-165hz': () => monitor({ width: 360, height: 220 }),
  'ecran-32-4k': () => monitor({ width: 410, height: 244 }),
  'ecran-34-ultrawide': () => monitor({ width: 480, height: 220, curved: true }),
  'clavier-mecanique-azerty': keyboard,
  'souris-sans-fil-ergonomique': mouse,
  'casque-micro-usb': headset,
  'webcam-full-hd': webcam,
  'processeur-8-coeurs': processor,
  'carte-graphique-12-go': graphicsCard,
  'ram-ddr5-32-go': memory,
  'ssd-nvme-1-to': ssd,
  'alimentation-750w': powerSupply,
  'station-accueil-usb-c': dock,
  'sac-ordinateur-15': bag,
  'support-portable-aluminium': stand,
  'tapis-souris-xl': mousePad,
};

function illustration({ slug, category }) {
  const [top, bottom] = BACKGROUNDS[category];
  const gradient = (id, from, to) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">',
    '<defs>',
    gradient('background', top, bottom),
    gradient('metal', '#e4e5f1', '#a9abc4'),
    gradient('dark', '#4a4b6e', '#20203a'),
    gradient('screen', '#7f85f5', '#3d3e78'),
    '</defs>',
    rect(0, 0, 600, 400, 0, 'url(#background)'),
    circle(512, 70, 110, '#ffffff', 'opacity="0.35"'),
    circle(76, 356, 90, '#ffffff', 'opacity="0.3"'),
    DRAWINGS[slug](),
    '</svg>\n',
  ].join('');
}

fs.mkdirSync(OUTPUT, { recursive: true });
for (const product of products) {
  if (!DRAWINGS[product.slug]) throw new Error(`No drawing for ${product.slug}`);
  fs.writeFileSync(path.join(OUTPUT, `${product.slug}.svg`), illustration(product));
}
process.stdout.write(`${products.length} illustrations written to ${OUTPUT}\n`);
