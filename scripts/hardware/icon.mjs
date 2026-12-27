// node scripts/hardware/icon.mjs
// Draws the app icon and splash from the console's own parts (assets/hardware) and writes every size the app uses.
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(path.resolve(root, '../MetaFrame-Promo-Studio/package.json'))('playwright-core');
const ORANGE = '#D64000', BLACK = '#1F1F1F', WHITE = '#E9E6DD', PAPER = '#D0CCBC';
const data = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'assets/hardware', f)).toString('base64');
const box = (x, y, w, h, css, inner = '') => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}">${inner}</div>`;
const flat = (n, x, y, s, color) => box(x, y, s, s, `background:${color};-webkit-mask:url(${data(n + '-rest-mask.png')}) center/100% 100%`);
const part = (n, x, y, s, color) => box(x, y, s, s, `filter:drop-shadow(0 ${s * 0.03}px ${s * 0.03}px rgba(0,0,0,.4))`,
  flat(n, 0, 0, s, color) + `<img src="${data(n + '-rest-shade.png')}" style="position:absolute;width:100%;height:100%">`);
const lcd = (x, y, w, h, q) => box(x, y, w, h, `border-radius:${q}px;background:#141414;box-shadow:0 5px 0 rgba(255,255,255,.22),inset 0 6px 10px #000`,
  `<div style="position:absolute;inset:${q * 0.36}px;border-radius:${q * 0.68}px;background:${PAPER};box-shadow:inset 0 10px 18px rgba(0,0,0,.28)"></div>`);
const shell = 'background:radial-gradient(120% 90% at 35% 0%,#E84A06,#D64000 55%,#BD3700)';

// All pictures are drawn on a 1024 square.
const face = lcd(212, 170, 600, 330, 84) + part('dpad', 212, 532, 310, BLACK) + part('round', 566, 560, 250, WHITE);
const full = box(0, 0, 1024, 1024, shell) + face;
const cut = (radius) => box(0, 0, 1024, 1024, `border-radius:${radius};overflow:hidden`, full);
// A launcher shows only the middle 72 of an adaptive layer's 108 units.
const layer = (inner) => box(0, 0, 1024, 1024, 'transform:scale(.66667)', inner);
const plain = box(212, 170, 600, 330, 'box-sizing:border-box;border-radius:84px;border:46px solid #fff') + flat('dpad', 212, 532, 310, '#fff') + box(592, 582, 198, 198, 'border-radius:50%;background:#fff');
const console_ = box(262, 87, 500, 850, `border-radius:115px;${shell};box-shadow:inset 0 8px 8px rgba(255,255,255,.35),inset 0 -18px 24px rgba(0,0,0,.35)`,
  lcd(42, 42, 416, 400, 85) + part('dpad', 38, 500, 236, BLACK) + part('round', 286, 512, 182, WHITE));

const res = 'android/app/src/main/res/';
const jobs = [
  ['assets/icon.png', full, 1024], ['assets/adaptive-icon.png', layer(face), 1024], ['assets/monochrome-icon.png', layer(plain), 432],
  ['assets/favicon.png', cut('22%'), 48], ['assets/splash.png', console_, 1024],
];
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) jobs.push(
  [`${res}mipmap-${d}/ic_launcher.png`, cut('22%'), 48 * k], [`${res}mipmap-${d}/ic_launcher_round.png`, cut('50%'), 48 * k],
  [`${res}mipmap-${d}/ic_launcher_foreground.webp`, layer(face), 108 * k], [`${res}mipmap-${d}/ic_launcher_monochrome.webp`, layer(plain), 108 * k],
  [`${res}drawable-${d}/splashscreen_logo.png`, console_, 240 * k]);

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
const shots = new Map();
for (const [file, html, size] of jobs) {
  if (!shots.has(html)) {
    await page.setContent(`<body style="margin:0;background:transparent">${html}</body>`);
    await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode())));
    shots.set(html, (await page.screenshot({ omitBackground: true })).toString('base64'));
  }
  const out = await page.evaluate(async ([src, size, type]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode();
    const bmp = await createImageBitmap(img, { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' });
    const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(bmp, 0, 0);
    return c.toDataURL(type, 0.95).split(',')[1];
  }, [shots.get(html), size, file.endsWith('webp') ? 'image/webp' : 'image/png']);
  fs.writeFileSync(path.join(root, file), Buffer.from(out, 'base64'));
}
await browser.close();
console.log(jobs.length + ' files');
