// Draws one illustration per product into frontend/public/products/<slug>.svg.
// Original artwork made for this project: no external images and no brand logos.
//   node scripts/generate-product-images.js
const fs = require('node:fs');
const path = require('node:path');
const products = require('../backend/src/utils/seed-data');

const OUTPUT = path.join(__dirname, '..', 'frontend', 'public', 'products');

const BACKGROUNDS = {
  laptops: ['#ffffff', '#eef2f5'],
  monitors: ['#ffffff', '#eef2f5'],
  peripherals: ['#ffffff', '#eef2f5'],
  components: ['#ffffff', '#eef2f5'],
  accessories: ['#ffffff', '#eef2f5'],
  digital: ['#ffffff', '#eef2f5'],
  packs: ['#fff8e6', '#ffe9c2'],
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
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="12" fill="#10243e" opacity="0.12"/>`;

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
    rect(262, 286, 76, 7, 3, '#8a9bae')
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

const keyboard = ({ keys = 12, accent = '#47a0f0' } = {}) =>
  shadow(300, 300, 240) +
  rect(300 - (keys * 36 + 28) / 2, 140, keys * 36 + 28, 150, 16, 'url(#dark)') +
  repeat(4, (row) =>
    repeat(keys - (row % 2), (key) =>
      rect(
        300 - (keys * 36 - 4) / 2 + key * 36 + (row % 2) * 18,
        155 + row * 26,
        30,
        21,
        5,
        row === 0 && key === 0 ? accent : '#e8eef5',
      ),
    ),
  ) +
  rect(300 - (keys * 36 - 4) / 2, 261, 68, 19, 5, '#cbd7e4') +
  rect(374 - (keys * 36 - 4) / 2, 261, keys * 36 - 182, 19, 5, '#e8eef5') +
  rect(300 + (keys * 36 - 4) / 2 - 98, 261, 98, 19, 5, accent);

const mouse = ({ accent = '#47a0f0', side = '#7cc0ff' } = {}) =>
  shadow(305, 322, 110) +
  shape(
    'M300 70 C370 70 392 150 388 215 C384 285 350 318 300 318 C244 318 214 280 216 215 C218 140 240 70 300 70Z',
    'url(#dark)',
  ) +
  line('M300 78 V168', '#6b829b', 3) +
  rect(290, 105, 20, 42, 10, accent) +
  line('M226 190 C262 205 340 205 380 190', '#6b829b', 3) +
  rect(222, 218, 16, 34, 8, side);

const headset = () =>
  shadow(300, 332, 140) +
  line('M200 232 V190 C200 60 400 60 400 190 V232', '#22344a', 20) +
  rect(165, 200, 62, 112, 28, 'url(#dark)') +
  rect(373, 200, 62, 112, 28, 'url(#dark)') +
  rect(215, 216, 20, 80, 10, '#47a0f0') +
  rect(365, 216, 20, 80, 10, '#47a0f0') +
  line('M190 296 C190 340 232 336 268 322', '#22344a', 8) +
  rect(262, 308, 38, 20, 10, '#47a0f0');

const webcam = () =>
  shadow(300, 332, 120) +
  shape('M250 300 L272 248 H328 L350 300 H318 L300 276 L282 300Z', 'url(#metal)') +
  rect(180, 112, 240, 140, 68, 'url(#dark)') +
  circle(300, 182, 56, '#33485e') +
  circle(300, 182, 38, 'url(#screen)') +
  circle(300, 182, 16, '#0b1520') +
  circle(286, 168, 9, '#ffffff', 'opacity="0.8"') +
  circle(216, 182, 5, '#7cc0ff') +
  circle(384, 182, 5, '#7cc0ff');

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
  rect(262, 158, 76, 76, 8, '#0f6cbd') +
  line('M280 196 H320 M300 176 V216', '#ffffff', 6, 'opacity="0.85"') +
  shape('M200 292 L200 270 L222 292Z', '#e6c768');

const graphicsCard = () =>
  shadow(300, 318, 250) +
  rect(62, 112, 20, 190, 4, 'url(#metal)') +
  rect(82, 130, 456, 148, 18, 'url(#dark)') +
  [210, 390]
    .map(
      (cx) =>
        circle(cx, 204, 62, '#0b1520') +
        repeat(
          9,
          (i) =>
            `<path d="M${cx} 204 Q${cx + 30} 178 ${cx + 12} 150" fill="none" stroke="#5b7fa6" stroke-width="12" stroke-linecap="round" transform="rotate(${i * 40} ${cx} 204)"/>`,
        ) +
        circle(cx, 204, 17, '#47a0f0'),
    )
    .join('') +
  rect(120, 278, 220, 20, 3, '#c9a94f') +
  rect(470, 150, 48, 8, 4, '#47a0f0');

const memory = () =>
  shadow(300, 320, 220) +
  [0, 1]
    .map((i) => {
      const y = 108 + i * 108;
      return (
        rect(90, y, 420, 74, 8, '#2f6f5e') +
        rect(98, y + 8, 404, 38, 8, 'url(#dark)') +
        rect(250, y + 20, 100, 12, 6, '#47a0f0') +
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
  rect(214, 188, 110, 10, 5, '#0f6cbd') +
  rect(214, 208, 70, 8, 4, '#8a9bae') +
  rect(404, 164, 78, 76, 6, 'url(#dark)') +
  circle(506, 202, 9, '#e9f7f3');

const powerSupply = () =>
  shadow(300, 332, 190) +
  rect(150, 96, 300, 228, 18, 'url(#dark)') +
  circle(272, 210, 92, '#0b1520') +
  repeat(4, (i) => circle(272, 210, 22 + i * 22, 'none', 'stroke="#6d8fb0" stroke-width="4"')) +
  line('M180 210 H364 M272 118 V302', '#6d8fb0', 4) +
  circle(272, 210, 16, '#47a0f0') +
  rect(390, 128, 36, 50, 6, '#081018') +
  rect(396, 198, 24, 36, 5, '#47a0f0') +
  line('M450 150 C505 150 480 90 540 92', '#22344a', 10) +
  line('M450 190 C520 190 495 270 545 262', '#22344a', 10);

const dock = () =>
  shadow(300, 288, 220) +
  line('M132 190 C80 190 100 110 50 112', '#22344a', 9) +
  rect(112, 164, 376, 108, 22, 'url(#metal)') +
  rect(126, 180, 348, 76, 14, 'url(#dark)') +
  repeat(3, (i) => rect(150 + i * 52, 206, 38, 16, 4, '#d6e6f7')) +
  repeat(2, (i) => rect(316 + i * 46, 208, 32, 12, 6, '#47a0f0')) +
  rect(414, 200, 32, 30, 4, '#d6e6f7') +
  circle(458, 192, 4, '#6fe3a5');

const bag = () =>
  shadow(300, 342, 140) +
  line('M250 96 C250 40 350 40 350 96', '#22344a', 16) +
  rect(180, 82, 240, 256, 52, 'url(#dark)') +
  rect(208, 200, 184, 112, 26, '#35506c') +
  line('M226 222 H374', '#7cc0ff', 5) +
  rect(290, 222, 20, 34, 6, '#7cc0ff') +
  line('M214 152 C250 128 350 128 386 152', '#7cc0ff', 5);

const stand = () =>
  shadow(300, 330, 190) +
  shape('M190 320 L262 214 L290 214 L232 320Z', 'url(#metal)') +
  shape('M410 320 L338 214 L310 214 L368 320Z', 'url(#metal)') +
  rect(160, 314, 280, 14, 7, 'url(#metal)') +
  shape('M150 228 L206 104 H430 L452 228Z', 'url(#metal)') +
  repeat(4, (i) => line(`M${232 + i * 52} 132 L${222 + i * 56} 200`, '#8a9bae', 10)) +
  rect(144, 224, 314, 14, 7, '#8a9bae');

const mousePad = () =>
  shadow(300, 300, 240) +
  shape('M110 122 H490 L542 280 Q546 292 532 292 H68 Q54 292 58 280Z', 'url(#dark)') +
  line('M124 138 H476 L520 274 H80Z', '#47a0f0', 4, 'stroke-dasharray="9 9"') +
  shape(
    'M388 160 C426 160 440 204 436 230 C432 258 412 268 392 268 C366 268 354 250 356 224 C358 190 366 160 388 160Z',
    '#e8eef5',
  ) +
  line('M392 166 V204', '#8a9bae', 4);

const convertible = () =>
  shadow(300, 330, 190) +
  shape('M150 322 L230 262 H470 L420 322Z', 'url(#metal)') +
  rect(196, 62, 270, 196, 14, 'url(#dark)') +
  wallpaper(208, 74, 246, 172) +
  line('M486 120 L452 292', '#22344a', 10) +
  circle(450, 300, 5, '#47a0f0');

const portableScreen = () =>
  shadow(300, 326, 200) +
  shape('M390 150 L452 318 H420 L366 170Z', 'url(#metal)') +
  rect(108, 92, 372, 226, 12, 'url(#dark)') +
  wallpaper(118, 102, 352, 204) +
  line('M100 250 C50 250 70 330 40 336', '#22344a', 8);

const speakers = () =>
  shadow(300, 330, 220) +
  [180, 420]
    .map(
      (cx) =>
        rect(cx - 66, 80, 132, 246, 20, 'url(#dark)') +
        circle(cx, 140, 26, '#0b1520') +
        circle(cx, 140, 10, 'url(#metal)') +
        circle(cx, 236, 48, '#0b1520') +
        circle(cx, 236, 30, 'url(#screen)') +
        circle(cx, 236, 10, '#0b1520'),
    )
    .join('') +
  circle(180, 304, 7, '#47a0f0');

const microphone = () =>
  shadow(300, 342, 110) +
  rect(222, 322, 156, 16, 8, 'url(#metal)') +
  rect(290, 262, 20, 66, 6, 'url(#metal)') +
  line('M216 172 V190 C216 300 384 300 384 190 V172', '#22344a', 12) +
  rect(240, 50, 120, 200, 60, 'url(#dark)') +
  repeat(6, (i) => line(`M256 ${86 + i * 18} H344`, '#6d8fb0', 4)) +
  circle(300, 222, 8, '#47a0f0');

const gamepad = () =>
  shadow(300, 322, 190) +
  shape(
    'M196 118 H404 C470 118 512 250 494 296 C478 336 430 310 390 258 H210 C170 310 122 336 106 296 C88 250 130 118 196 118Z',
    'url(#dark)',
  ) +
  rect(180, 168, 20, 62, 5, '#e8eef5') +
  rect(159, 189, 62, 20, 5, '#e8eef5') +
  [
    [410, 172],
    [410, 226],
    [383, 199],
    [437, 199],
  ]
    .map(([x, y]) => circle(x, y, 12, '#47a0f0'))
    .join('') +
  circle(262, 224, 22, '#0b1520', 'stroke="#6d8fb0" stroke-width="4"') +
  circle(338, 224, 22, '#0b1520', 'stroke="#6d8fb0" stroke-width="4"') +
  rect(272, 142, 56, 12, 6, '#6d8fb0');

const printer = () =>
  shadow(300, 334, 230) +
  rect(196, 62, 208, 110, 8, '#ffffff', 'stroke="#a8b6c6" stroke-width="3"') +
  repeat(4, (i) => rect(220, 84 + i * 18, 160 - (i % 2) * 40, 6, 3, '#a8b6c6')) +
  rect(106, 150, 388, 150, 22, 'url(#metal)') +
  rect(130, 174, 220, 34, 8, 'url(#dark)') +
  rect(382, 174, 82, 34, 6, 'url(#screen)') +
  rect(160, 262, 280, 18, 6, '#0b1520') +
  rect(184, 272, 232, 54, 6, '#ffffff', 'stroke="#a8b6c6" stroke-width="3"') +
  rect(206, 296, 120, 8, 4, '#47a0f0');

const drawingTablet = () =>
  shadow(300, 322, 230) +
  rect(92, 96, 400, 222, 22, 'url(#dark)') +
  rect(164, 118, 306, 178, 8, '#22344a') +
  repeat(4, (i) => circle(128, 140 + i * 44, 11, '#6d8fb0')) +
  line('M200 250 C240 150 300 280 340 200 S420 170 436 150', '#47a0f0', 7) +
  line('M520 60 L426 190', 'url(#metal)', 18) +
  circle(424, 194, 6, '#47a0f0');

const tower = () =>
  shadow(300, 346, 150) +
  rect(176, 52, 248, 290, 18, 'url(#dark)') +
  rect(196, 74, 168, 236, 8, '#0b1520') +
  repeat(
    3,
    (i) =>
      circle(280, 112 + i * 80, 34, 'none', 'stroke="#47a0f0" stroke-width="6"') +
      circle(280, 112 + i * 80, 9, '#7cc0ff'),
  ) +
  circle(394, 82, 9, '#47a0f0') +
  repeat(3, (i) => rect(382, 108 + i * 18, 24, 7, 3, '#6d8fb0')) +
  rect(196, 342, 36, 8, 3, '#22344a') +
  rect(368, 342, 36, 8, 3, '#22344a');

const cooler = () =>
  shadow(300, 342, 160) +
  repeat(13, (i) => rect(330, 78 + i * 19, 112, 11, 3, 'url(#metal)')) +
  repeat(3, (i) => line(`M${352 + i * 32} 70 V330`, '#c9a94f', 9)) +
  rect(150, 70, 200, 260, 24, 'url(#dark)') +
  circle(250, 200, 86, '#0b1520') +
  repeat(
    7,
    (i) =>
      `<path d="M250 200 Q296 172 276 124" fill="none" stroke="#47a0f0" stroke-width="22" stroke-linecap="round" transform="rotate(${i * 51.4} 250 200)"/>`,
  ) +
  circle(250, 200, 26, 'url(#metal)');

const motherboard = () =>
  shadow(300, 344, 190) +
  rect(150, 48, 300, 292, 12, '#26433c') +
  rect(196, 82, 104, 104, 8, 'url(#metal)') +
  rect(222, 108, 52, 52, 6, 'url(#dark)') +
  repeat(4, (i) => rect(332 + i * 24, 72, 12, 142, 4, i % 2 ? '#0b1520' : '#47a0f0')) +
  repeat(2, (i) => rect(178, 224 + i * 48, 220, 18, 5, '#0b1520')) +
  repeat(2, (i) => rect(178, 250 + i * 48, 150, 10, 4, '#c9a94f')) +
  rect(364, 296, 62, 28, 6, 'url(#metal)') +
  [
    [168, 66],
    [432, 66],
    [168, 322],
    [432, 322],
  ]
    .map(([x, y]) => circle(x, y, 8, '#d9b958'))
    .join('');

const sataDrive = () =>
  shadow(300, 322, 190) +
  rect(150, 78, 300, 232, 18, 'url(#dark)') +
  rect(176, 104, 248, 120, 10, 'url(#metal)') +
  rect(200, 128, 150, 16, 8, '#0f6cbd') +
  rect(200, 160, 96, 10, 5, '#8a9bae') +
  rect(200, 186, 60, 10, 5, '#8a9bae') +
  repeat(11, (i) => rect(196 + i * 16, 292, 9, 18, 2, '#d9b958')) +
  [
    [170, 98],
    [430, 98],
    [170, 290],
    [430, 290],
  ]
    .map(([x, y]) => circle(x, y, 7, '#6d8fb0'))
    .join('');

const usbKey = () =>
  shadow(300, 300, 210) +
  rect(96, 158, 96, 84, 8, 'url(#metal)') +
  rect(116, 176, 26, 18, 3, '#22344a') +
  rect(116, 208, 26, 18, 3, '#22344a') +
  rect(186, 134, 280, 132, 34, 'url(#dark)') +
  rect(238, 188, 130, 22, 11, '#47a0f0') +
  circle(430, 200, 17, 'none', 'stroke="#e8eef5" stroke-width="7"');

const router = () =>
  shadow(300, 318, 220) +
  [150, 262, 374, 450]
    .map((x, i) => line(`M${x} 220 L${x + (i < 2 ? -24 : 24)} 70`, '#22344a', 14))
    .join('') +
  rect(104, 214, 392, 92, 24, 'url(#dark)') +
  repeat(5, (i) => circle(190 + i * 34, 262, 7, i === 4 ? '#6fe3a5' : '#47a0f0')) +
  rect(382, 254, 82, 16, 8, '#6d8fb0') +
  line('M262 130 C282 108 318 108 338 130 M240 104 C272 70 328 70 360 104', '#47a0f0', 7);

const powerBackup = () =>
  shadow(300, 342, 160) +
  rect(180, 66, 240, 268, 24, 'url(#dark)') +
  rect(218, 96, 164, 74, 10, 'url(#screen)') +
  line('M290 108 L274 136 H298 L284 160', '#ffffff', 7) +
  repeat(2, (row) =>
    repeat(
      2,
      (column) =>
        rect(222 + column * 86, 192 + row * 60, 70, 46, 10, '#0b1520') +
        circle(244 + column * 86, 215 + row * 60, 5, '#6d8fb0') +
        circle(270 + column * 86, 215 + row * 60, 5, '#6d8fb0'),
    ),
  );

const cable = () =>
  shadow(300, 330, 220) +
  line('M170 130 C60 130 90 300 240 288 S420 130 470 232', '#22344a', 18) +
  rect(160, 104, 92, 52, 8, 'url(#dark)') +
  rect(248, 112, 40, 36, 4, 'url(#metal)') +
  rect(444, 222, 52, 86, 8, 'url(#dark)') +
  rect(452, 304, 36, 34, 4, 'url(#metal)') +
  rect(176, 124, 42, 10, 5, '#47a0f0');

const cleaningKit = () =>
  shadow(300, 336, 170) +
  rect(196, 158, 104, 172, 26, 'url(#screen)') +
  rect(222, 126, 52, 40, 6, 'url(#metal)') +
  shape('M214 92 H296 L286 130 H222Z', 'url(#dark)') +
  line('M312 98 L346 86 M312 112 H350 M312 126 L344 142', '#47a0f0', 6) +
  rect(214, 214, 68, 62, 8, '#ffffff', 'opacity="0.85"') +
  shape('M330 236 L452 214 L470 318 L346 330Z', '#7cc0ff') +
  line('M356 254 L440 240 M362 284 L450 270', '#ffffff', 5, 'opacity="0.7"');

const thermalPaste = () =>
  shadow(300, 306, 210) +
  line('M104 200 H150', '#6d8fb0', 12) +
  rect(146, 172, 250, 56, 14, 'url(#metal)') +
  rect(186, 182, 150, 36, 6, 'url(#dark)') +
  rect(214, 195, 92, 10, 5, '#47a0f0') +
  rect(392, 156, 20, 88, 6, 'url(#dark)') +
  rect(410, 188, 70, 24, 4, '#8a9bae') +
  rect(476, 166, 18, 68, 6, 'url(#dark)') +
  circle(98, 200, 10, '#c9d4de');

const adapter = () =>
  shadow(300, 314, 200) +
  line('M196 196 C140 196 150 280 96 272', '#22344a', 14) +
  rect(58, 254, 54, 36, 10, 'url(#metal)') +
  rect(186, 150, 270, 104, 24, 'url(#dark)') +
  shape('M372 180 H430 L420 224 H382Z', '#0b1520', 'stroke="#c9d4de" stroke-width="5"') +
  rect(224, 194, 96, 14, 7, '#47a0f0');

const DRAWINGS = {
  'portable-gamer-18': () => laptop({ width: 400, lid: 'url(#dark)' }),
  'ecran-oled-27': () => monitor({ width: 390, height: 230 }),
  'casque-sans-fil-bluetooth': headset,
  'processeur-16-coeurs': processor,
  'carte-graphique-16-go': graphicsCard,
  'ssd-nvme-4-to': ssd,
  'souris-filaire': () => mouse({ accent: '#8a9bae', side: '#8a9bae' }),
  'spray-nettoyant-ecran': cleaningKit,
  'pate-thermique': thermalPaste,
  'adaptateur-usb-c-hdmi': adapter,
  'portable-etudiant-14': () => laptop({ width: 280 }),
  'portable-creation-17': () => laptop({ width: 380, lid: 'url(#dark)' }),
  'portable-convertible-13': convertible,
  'ecran-22-bureautique': () => monitor({ width: 290, height: 184 }),
  'ecran-27-4k-usb-c': () => monitor({ width: 380, height: 232 }),
  'ecran-49-super-large': () => monitor({ width: 530, height: 176, curved: true }),
  'ecran-portable-15': portableScreen,
  'clavier-sans-fil-compact': () => keyboard({ keys: 9, accent: '#ff9a2e' }),
  'souris-gaming-rgb': () => mouse({ accent: '#ff4f8b', side: '#6fe3a5' }),
  'enceintes-bureau': speakers,
  'microphone-usb': microphone,
  'manette-sans-fil': gamepad,
  'imprimante-multifonction': printer,
  'tablette-graphique': drawingTablet,
  'boitier-moyen-tour': tower,
  'ventirad-processeur': cooler,
  'carte-mere-atx': motherboard,
  'ssd-sata-2-to': sataDrive,
  'carte-graphique-8-go': graphicsCard,
  'ram-ddr4-16-go': memory,
  'cle-usb-128-go': usbKey,
  'routeur-wifi-6': router,
  'onduleur-850va': powerBackup,
  'cable-hdmi-2m': cable,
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

const fan = () =>
  shadow(300, 340, 150) +
  rect(160, 60, 280, 276, 34, 'url(#dark)') +
  circle(300, 198, 116, '#0b1520') +
  repeat(
    7,
    (i) =>
      `<path d="M300 198 Q364 160 336 98" fill="none" stroke="url(#screen)" stroke-width="30" stroke-linecap="round" transform="rotate(${i * 51.4} 300 198)"/>`,
  ) +
  circle(300, 198, 34, 'url(#metal)') +
  [
    [188, 88],
    [412, 88],
    [188, 308],
    [412, 308],
  ]
    .map(([x, y]) => circle(x, y, 10, '#6d8fb0'))
    .join('');

// Products without a drawing of their own take the one of their family, found by the
// start of their slug. The seed spreads sizes and colours so that they differ.
const FAMILIES = [
  ['portable-convertible', () => convertible()],
  ['portable-gamer', (n) => laptop({ width: 340 + (n % 4) * 18, lid: 'url(#dark)' })],
  ['portable-creation', () => laptop({ width: 370, lid: 'url(#dark)' })],
  ['portable-station', () => laptop({ width: 400, lid: 'url(#dark)' })],
  ['portable-', (n) => laptop({ width: 260 + (n % 5) * 22 })],
  ['ecran-portable', () => portableScreen()],
  ['ecran-29', () => monitor({ width: 450, height: 200 })],
  ['ecran-34', () => monitor({ width: 480, height: 220, curved: true })],
  ['ecran-27-incurve', () => monitor({ width: 380, height: 224, curved: true })],
  ['ecran-', (n) => monitor({ width: 290 + (n % 5) * 30, height: 186 + (n % 5) * 14 })],
  ['clavier-', (n) => keyboard({ keys: 9 + (n % 4), accent: accent(n) })],
  ['souris-', (n) => mouse({ accent: accent(n), side: accent(n + 2) })],
  ['casque-', () => headset()],
  ['webcam-', () => webcam()],
  ['microphone-', () => microphone()],
  ['enceintes-', () => speakers()],
  ['manette-', () => gamepad()],
  ['imprimante-', () => printer()],
  ['tablette-', () => drawingTablet()],
  ['processeur-', () => processor()],
  ['carte-graphique', () => graphicsCard()],
  ['carte-mere', () => motherboard()],
  ['ram-', () => memory()],
  ['ssd-nvme', () => ssd()],
  ['ssd-sata', () => sataDrive()],
  ['disque-', () => sataDrive()],
  ['alimentation-', () => powerSupply()],
  ['boitier-', () => tower()],
  ['ventirad-', () => cooler()],
  ['ventilateur-', () => fan()],
  ['station-', () => dock()],
  ['sac-', () => bag()],
  ['support-', () => stand()],
  ['tapis-', () => mousePad()],
  ['cle-usb', () => usbKey()],
  ['routeur-', () => router()],
  ['onduleur-', () => powerBackup()],
  ['cable-', () => cable()],
  ['adaptateur-', () => adapter()],
  ['kit-nettoyage', () => cleaningKit()],
];

const ACCENTS = ['#47a0f0', '#ff9a2e', '#6fe3a5', '#ff4f8b', '#b48cff', '#ffd23f'];
const accent = (n) => ACCENTS[n % ACCENTS.length];

const SCREENS = [
  ['#47a0f0', '#0f4c81'],
  ['#7d6cf2', '#2b1c6b'],
  ['#2fc4a8', '#0b5a55'],
  ['#ff9a5a', '#8a2f4f'],
  ['#5ad1ff', '#17356e'],
  ['#e86ab5', '#4a1d6e'],
];

/** How many earlier products share a family drawing: neighbours then differ in colour. */
const drawnInFamily = new Map();

/** The family drawing with its blue details painted in the next colour. */
function variation(start, draw, number) {
  const rank = drawnInFamily.get(start) ?? 0;
  drawnInFamily.set(start, rank + 1);
  return draw(number).replace(/#47a0f0|#7cc0ff/g, accent(rank));
}

/** A stable number for a slug. */
const seedOf = (slug) =>
  [...slug].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), 7) >>> 0;

// Colours chosen for these cards: no logo or official artwork is reproduced.
const CARD_COLOURS = {
  'Google Play': ['#1f9d8a', '#14507a'],
  Google: ['#3f7de0', '#1c3f86'],
  Apple: ['#5a5f6b', '#16181d'],
  Amazon: ['#37475a', '#131921'],
  Steam: ['#2a5f8f', '#0d1b2e'],
  PlayStation: ['#2456c9', '#0a1f5c'],
  Xbox: ['#2f9e44', '#0c4a1c'],
  Nintendo: ['#e03131', '#7a0f0f'],
  Roblox: ['#495057', '#212529'],
  EA: ['#e8590c', '#7a2a05'],
  Netflix: ['#b0151b', '#2a0507'],
  Spotify: ['#1ea952', '#0b3d1f'],
  YouTube: ['#e0242f', '#6e0b11'],
  'Disney+': ['#1b6ca8', '#0b1d4d'],
  Crunchyroll: ['#f08c00', '#8a4b00'],
  Microsoft: ['#1c7ed6', '#0b3a6b'],
  Adobe: ['#d6336c', '#5c0f2e'],
  Canva: ['#15aabf', '#5f3dc4'],
  Norton: ['#f2b705', '#8a6500'],
  Kaspersky: ['#0b8f7a', '#06453b'],
  NordVPN: ['#3b5bdb', '#17255e'],
};

const text = (x, y, size, content, extra = '') =>
  `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" fill="#ffffff" ${extra}>${content}</text>`;

/** A gift card or subscription: the service's name and what it is worth, as plain text. */
function voucher({ brand, specs }) {
  const [from, to] = CARD_COLOURS[brand];
  const value = (name) => specs.find((spec) => spec.name === name)?.value;
  return (
    `<linearGradient id="voucher" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>` +
    shadow(300, 348, 220) +
    rect(70, 55, 460, 282, 26, 'url(#voucher)') +
    circle(478, 98, 96, '#ffffff', 'opacity="0.1"') +
    circle(520, 300, 130, '#ffffff', 'opacity="0.07"') +
    text(106, 120, 40, brand, 'font-weight="700"') +
    text(106, 238, 76, value('Valeur') ?? value('Durée'), 'font-weight="700"') +
    text(106, 300, 26, value('Offre'), 'opacity="0.85"')
  );
}

/** Up to four of the pack's contents, each drawn small in its own frame. */
function bundle({ specs }) {
  const contents = specs
    .filter((spec) => spec.name.startsWith('Article'))
    .slice(0, 4)
    .map((spec) => products.find((item) => item.name === spec.value));
  const places = [
    [24, 22],
    [308, 22],
    [24, 208],
    [308, 208],
  ];
  // With three contents, the last one sits in the middle of the second row.
  if (contents.length === 3) places[2] = [166, 208];

  return contents
    .map(({ slug }, index) => {
      const [x, y] = places[index];
      const draw =
        DRAWINGS[slug] ?? (() => FAMILIES.find(([start]) => slug.startsWith(start))[1](index));
      return (
        rect(x, y, 268, 170, 16, '#ffffff') +
        `<svg x="${x}" y="${y}" width="268" height="170" viewBox="0 0 600 400">${draw()}</svg>`
      );
    })
    .join('');
}

function illustration(product) {
  const { slug, category } = product;
  const number = seedOf(slug);
  const own = DRAWINGS[slug];
  const family = FAMILIES.find(([start]) => slug.startsWith(start));
  const composed = { digital: voucher, packs: bundle }[category];
  if (!composed && !own && !family) throw new Error(`No drawing for ${slug}`);
  // The first drawings keep their blue screen.
  const screen = own ? SCREENS[0] : SCREENS[number % SCREENS.length];
  const [top, bottom] = BACKGROUNDS[category];
  const gradient = (id, from, to) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" width="600" height="400">',
    '<defs>',
    gradient('background', top, bottom),
    gradient('metal', '#e6ebf1', '#a8b6c6'),
    gradient('dark', '#3b5068', '#14202e'),
    gradient('screen', ...screen),
    '</defs>',
    rect(0, 0, 600, 400, 0, 'url(#background)'),
    circle(512, 70, 110, '#ffffff', 'opacity="0.35"'),
    circle(76, 356, 90, '#ffffff', 'opacity="0.3"'),
    composed ? composed(product) : own ? own() : variation(...family, number),
    '</svg>\n',
  ].join('');
}

fs.mkdirSync(OUTPUT, { recursive: true });
for (const product of products) {
  fs.writeFileSync(path.join(OUTPUT, `${product.slug}.svg`), illustration(product));
}
process.stdout.write(`${products.length} illustrations written to ${OUTPUT}\n`);
