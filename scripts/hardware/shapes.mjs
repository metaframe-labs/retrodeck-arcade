// The console's icons: solid shapes with clean edges on a 64 grid. A last argument of 1 cuts the shape out.
// node scripts/hardware/shapes.mjs writes them to assets/icons as white 256 px masks for tintColor.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const col = k => (k ? '#000' : '#fff');
const c = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col(k)}"/>`;
const r = (x, y, w, h, q = 0, k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${col(k)}"/>`;
const p = (d, k) => `<path d="${d}" fill="${col(k)}"/>`;
const l = (d, w = 6, k) => `<path d="${d}" fill="none" stroke="${col(k)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const o = (x, y, rad, w, k) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="none" stroke="${col(k)}" stroke-width="${w}"/>`;
const t = (s, x, y, size, k) => `<text x="${x}" y="${y}" font-family="IS" font-weight="700" font-size="${size}" text-anchor="middle" fill="${col(k)}">${s}</text>`;
const g = (tr, ...s) => `<g transform="${tr}">${s.join('')}</g>`;
const rays = (n, a, b, w, cx = 32, cy = 32, k) => Array.from({ length: n }, (_, i) => { const q = (i * 2 * Math.PI) / n; return l(`M${cx + a * Math.cos(q)} ${cy + a * Math.sin(q)}L${cx + b * Math.cos(q)} ${cy + b * Math.sin(q)}`, w, k); });
const star = 'M32 5l8.2 17.4 19 2.4-14 13.1 3.6 18.9L32 47.5 15.200 56.800l3.600-18.900-14-13.100 19-2.400z';

export const SHAPES = {
  arcade: [p('M18 16h28c10 0 15 14 15 26 0 9-9 11-14 3l-3-5H20l-3 5c-5 8-14 6-14-3 0-12 5-26 15-26z'), l('M20 22v12M14 28h12', 5, 1), c(42, 32, 3.4, 1), c(48, 24, 3.4, 1)],
  store: [p('M10 8h44l6 18a7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0 7 7 0 0 1-14 0z'), p('M9 37h46v16a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4z'), r(36, 41, 11, 16, 1, 1), r(16, 41, 13, 9, 1, 1)],
  phone: [p('M14 6l9-1c2 0 3 1 4 3l4 10c1 2 0 4-1 5l-6 5c3 6 7 10 13 13l5-6c1-1 3-2 5-1l10 4c2 1 3 2 3 4l-1 9c0 4-3 7-7 7C27 57 6 36 7 13c0-4 3-7 7-7z')],
  sms: [r(4, 12, 56, 40, 7), l('M9 19l23 18 23-18', 5, 1)],
  contacts: [c(32, 20, 14), p('M6 58c0-14 11-20 26-20s26 6 26 20z')],
  ai: [p('M14 8h36a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H34L18 60V48h-4A10 10 0 0 1 4 38V18A10 10 0 0 1 14 8z'), c(19, 28, 4, 1), c(32, 28, 4, 1), c(45, 28, 4, 1)],
  radio: [l('M14 18L50 5', 5), r(4, 18, 56, 40, 7), c(21, 38, 12, 1), c(21, 38, 5), l('M41 29h12', 4, 1), c(47, 45, 6, 1)],
  calc: [r(11, 4, 42, 56, 7), r(18, 11, 28, 11, 2, 1), ...[31, 41, 51].flatMap(y => [22, 32, 42].map(x => c(x, y, 3.5, 1)))],
  clock: [c(32, 32, 28), l('M32 15v17l11 8', 6, 1)],
  wallpapers: [r(4, 9, 56, 46, 7), c(20, 24, 6, 1), p('M10 49l14-15 9 9 11-14 11 20z', 1)],
  profiles: [p('M32 5c12 0 18 8 18 20 0 12 4 15 7 21H7c3-6 7-9 7-21C14 13 20 5 32 5z'), p('M23 51h18a9 9 0 0 1-18 0z')],
  setup: [...rays(8, 18, 26, 11), c(32, 32, 21), c(32, 32, 9, 1)],
  j2me: [p('M11 21h37v20a13 13 0 0 1-13 13H24A13 13 0 0 1 11 41z'), l('M48 26h2a7 7 0 0 1 0 15h-3', 5), l('M23 6c-3 4 3 5 0 9M36 6c-3 4 3 5 0 9', 5)],
  wap: [c(32, 32, 28), l('M5 32h54M32 5v54', 4, 1), `<ellipse cx="32" cy="32" rx="13" ry="28" fill="none" stroke="#000" stroke-width="4"/>`],
  synth: [p('M19 15.500a4 4 0 0 1 3.200-3.900l32-6.800A4 4 0 0 1 59 8.700V42h-7V21.500l-26 5.500V49h-7z'), ...[[15.700, 50], [48.700, 43]].map(([x, y]) => g(`translate(${x} ${y}) rotate(-18)`, '<ellipse rx="10.5" ry="8.5" fill="#fff"/>'))],
  paint: [p('M47 5l12 12-29 29-12-12z'), p('M14 37l13 13c-3 9-13 11-23 9 5-3 3-7 4-13 1-4 3-7 6-9z')],
  weather: [c(23, 23, 11), ...rays(8, 16, 20, 4.500, 23, 23), l('M24 48h24', 24, 1), c(40, 37, 17, 1), c(40, 38, 13), c(24, 45, 11), c(51, 46, 10), r(24, 44, 27, 12, 4)],
  notes: [p('M12 4h28l14 14v38a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z'), l('M18 28h26M18 38h26M18 48h15', 5, 1), l('M39 8v11h11', 3.500, 1)],
  term: [r(4, 9, 56, 46, 7), l('M15 22l11 10-11 10', 6, 1), l('M33 43h14', 6, 1)],
  stats: [r(5, 34, 15, 25, 3), r(24.500, 5, 15, 54, 3), r(44, 21, 15, 38, 3)],
  format: [r(4, 6, 56, 52, 7), c(32, 30, 17, 1), c(32, 30, 6), l('M44 50h8', 4, 1)],
  device: [...[20, 32, 44].map(v => l(`M${v} 4v56M4 ${v}h56`, 5)), r(11, 11, 42, 42, 6), r(21, 21, 22, 22, 3, 1)],
  game: [l('M32 14v24', 8), c(32, 14, 11), p('M6 42a5 5 0 0 1 5-5h42a5 5 0 0 1 5 5v13a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4z'), c(48, 48, 4, 1)],
  star: [p(star)],
  'g-crane-claw-dx': [l('M32 4v20', 6), r(20, 3, 24, 7, 3), c(32, 26, 8), l('M27 28L13 38l7 15M37 28l14 10-7 15', 6), c(32, 50, 7)],
  'g-match-3': [p('M32 4l12 12-12 12-12-12z'), c(16, 46, 13), r(37, 34, 24, 24, 5)],
  'g-piano-tiles': [r(4, 6, 56, 52, 6), l('M18 6v52M32 6v52M46 6v52', 2.500, 1), r(13, 6, 10, 30, 2, 1), r(41, 6, 10, 30, 2, 1), r(15, 4, 6, 29, 1), r(43, 4, 6, 29, 1)],
  'g-checkers-dx': [c(23, 41, 19), o(23, 41, 11, 3, 1), c(43, 23, 22, 1), c(43, 22, 18), o(43, 22, 10, 3, 1)],
  'g-sudoku-mini': [r(4, 4, 56, 56, 7), l('M32 7v50M7 32h50', 4, 1), t('1', 18, 26, 21, 1), t('3', 46, 26, 21, 1), t('4', 18, 53, 21, 1), t('2', 46, 53, 21, 1)],
  'g-tic-tac-toe': [l('M8 8l19 19M27 8L8 27M37 37l19 19M56 37L37 56', 7), o(47, 17, 9.500, 7), o(17, 47, 9.500, 7)],
  'g-tron-cycles': [l('M5 12h26v20h16', 8), p('M44 21l16 11-16 11z'), l('M5 54h18V38', 8)],
  'g-blackjack-21': [g('rotate(-10 24 32)', r(6, 8, 30, 44, 5), t('A', 15, 23, 15, 1)), g('rotate(8 42 36)', r(24, 12, 34, 48, 6, 1), r(27, 15, 28, 42, 5), p('M41 24c5 6 10 9 10 15 0 5-5 7-8 4l2 7h-8l2-7c-3 3-8 1-8-4 0-6 5-9 10-15z', 1))],
  'g-connect-4': [r(3, 8, 58, 48, 7), ...[21, 43].flatMap(y => [16, 32, 48].map(x => c(x, y, 6.500, 1))), c(16, 43, 4), c(32, 21, 4), c(48, 43, 4)],
  'g-puzzle-15': [r(4, 4, 26, 26, 5), r(34, 4, 26, 26, 5), r(4, 34, 26, 26, 5), t('1', 17, 25, 21, 1), t('2', 47, 25, 21, 1), t('3', 17, 55, 21, 1)],
  'g-tank-1990': [r(6, 18, 13, 42, 4), r(45, 18, 13, 42, 4), r(16, 24, 32, 32, 3), l('M32 6v26', 7), c(32, 40, 13, 1), c(32, 40, 9.500)],
  'g-bomberman-dx': [c(27, 39, 21), g('rotate(38 40 22)', r(34, 13, 13, 10, 2)), l('M45 17c4-7 8-6 10-2', 4.500), ...rays(6, 4, 7, 3, 56, 13), l('M15 38c1-6 4-9 9-10', 4.500, 1)],
  'g-simon-memory': [c(32, 32, 28), l('M32 2v60M2 32h60', 6, 1), c(32, 32, 12, 1), c(32, 32, 7.500)],
  'g-brick-racing': [p('M27 4h10l4 22v26H23V26z'), r(9, 12, 11, 15, 3), r(44, 12, 11, 15, 3), r(6, 37, 13, 18, 3), r(45, 37, 13, 18, 3), r(16, 17, 32, 4), r(14, 44, 36, 5), r(12, 56, 40, 5, 2), c(32, 34, 4.500, 1)],
  'g-retro-2048': [r(3, 12, 58, 40, 8), t('2048', 32, 40.500, 23, 1)],
  'g-dino-runner': [p('M34 5h21a4 4 0 0 1 4 4v11a3 3 0 0 1-3 3H46v4h8v4h-8v6c0 7-4 11-9 13v10h-8V51h-5v9h-8V48C9 45 5 38 4 25c3 6 8 9 13 8 9-2 13-7 13-14V9a4 4 0 0 1 4-4z'), c(39, 13, 2.800, 1)],
  'g-pong-dx': [r(4, 10, 8, 26, 3), r(52, 28, 8, 26, 3), c(38, 23, 7), l('M32 38v4M32 52v4M32 6v4', 4)],
  'g-minesweeper-dx': [...rays(8, 18, 27, 6), c(32, 32, 19), c(25, 25, 5, 1)],
  'g-heli-rescue': [l('M6 9h42M27 9v9', 5), p('M27 17c13 0 17 5 18 10l15-1v7l-16 4c-2 7-7 10-15 10h-6C11 47 6 40 6 33c0-9 9-16 21-16z'), p('M13 32c0-5 4-9 10-9v9z', 1), l('M58 20v14', 5), l('M20 47v8M36 47v8M10 56h36', 4.500)],
  'g-space-invaders': [p('M32 9c16 0 25 9 25 22v8H7v-8C7 18 16 9 32 9z'), l('M20 12L15 4M44 12l5-8M12 38v13M25 38l-5 15M39 38l5 15M52 38v13', 6), c(22, 27, 5.500, 1), c(42, 27, 5.500, 1)],
  'g-tetris-brick': [r(3, 12, 18, 18, 3), r(23, 12, 18, 18, 3), r(43, 12, 18, 18, 3), r(23, 32, 18, 18, 3)],
  'g-snake-3310': [l('M7 53h28a9 9 0 0 0 0-18H21a9 9 0 0 1 0-18h24', 10), c(47, 17, 9.500), c(49, 14, 2.600, 1), c(54, 45, 6)],
  'g-rapid-roll': [c(32, 19, 15), c(26, 14, 4, 1), r(12, 37, 40, 7, 3), r(3, 53, 23, 7, 3), r(38, 53, 23, 7, 3)],
  'g-space-impact': [p('M60 32L25 23 12 7H5l5 19-5 6 5 6-5 19h7l13-16z'), p('M43 32l-15-5v10z', 1)],
  'g-cyber-breakout': [r(3, 6, 17, 9, 2), r(23, 6, 18, 9, 2), r(44, 6, 17, 9, 2), r(3, 18, 27, 9, 2), r(33, 18, 28, 9, 2), c(36, 40, 6), r(14, 52, 34, 8, 4)],
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const out = path.join(root, 'assets/icons'); fs.mkdirSync(out, { recursive: true });
  const { chromium } = createRequire(path.join(root, '../MetaFrame-Promo-Studio/package.json'))('playwright-core');
  const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
  const page = await b.newPage({ viewport: { width: 256, height: 256 } });
  const font = fs.readFileSync(path.join(root, 'assets/fonts/InstrumentSans-Bold.ttf')).toString('base64');
  const svg = (s, size, fill = '#fff', id = 'm') => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">${s.join('')}</mask><rect width="64" height="64" fill="${fill}" mask="url(#${id})"/></svg>`;
  const head = `<style>@font-face{font-family:IS;font-weight:700;src:url(data:font/ttf;base64,${font})}body{margin:0}svg{display:block}</style>`;
  for (const [n, s] of Object.entries(SHAPES)) {
    await page.setContent(head + svg(s, 256)); await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, n + '.png'), omitBackground: true });
  }
  if (process.argv[2]) {
    await page.setViewportSize({ width: 1080, height: 660 });
    await page.setContent(head + `<body style="background:#CFCBBD;font:11px sans-serif">` + Object.entries(SHAPES).map(([n, s], i) => `<div style="float:left;width:100px;height:122px;margin:4px">${svg(s, 92, '#191917', 'm' + i)}${n}</div>`).join(''));
    await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: process.argv[2] });
  }
  await b.close(); console.log(Object.keys(SHAPES).length, 'icons');
}
