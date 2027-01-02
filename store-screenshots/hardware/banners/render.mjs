// RetroDeck OS: composes the Google Play graphics (8 phone screenshots + feature graphic).
// Usage: node render.mjs [--lang en,tr] [--only 1,3,feature] [--out dir]
// Uses the Chrome driver and the fonts of MetaFrame-Banner-Studio.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SHOTS, FEATURE } from './copy.mjs';
import { MORE } from './copy30.mjs';
for (const [l, c] of Object.entries(MORE)) { SHOTS.forEach((s, i) => { s[l] = c[i]; }); FEATURE[l] = c[8]; }

const here = path.dirname(fileURLToPath(import.meta.url));
const studio = process.env.MF_STUDIO || path.join(here, '../../../../MetaFrame-Banner-Studio');
const { chromium } = createRequire(path.join(studio, 'package.json'))('playwright-core');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
const PLAY = { en: 'en-US', tr: 'tr-TR', ja: 'ja-JP', de: 'de-DE', ko: 'ko-KR', fr: 'fr-FR', es: 'es-ES', pt: 'pt-BR', it: 'it-IT', ru: 'ru-RU', zh: 'zh-CN', id: 'id',
  bg: 'bg', cs: 'cs-CZ', da: 'da-DK', el: 'el-GR', fi: 'fi-FI', hi: 'hi-IN', hr: 'hr', hu: 'hu-HU', nb: 'no-NO', nl: 'nl-NL', pl: 'pl-PL', ro: 'ro', sk: 'sk', sv: 'sv-SE', th: 'th', uk: 'uk', vi: 'vi', 'zh-TW': 'zh-TW' };
const langs = arg('lang')?.split(',') ?? Object.keys(PLAY).filter((l) => SHOTS.every((s) => s[l]) && FEATURE[l]);
const only = arg('only')?.split(',');
const out = arg('out') ?? path.join(here, '../play-upload-30');
const url = (p) => pathToFileURL(p).href;
const FALLBACK = { ja: "'Yu Gothic UI','Meiryo'", ko: "'Malgun Gothic'", zh: "'Microsoft YaHei UI','Microsoft YaHei'", 'zh-TW': "'Microsoft JhengHei UI','Microsoft JhengHei'", ru: "'Segoe UI'", hi: "'Nirmala UI'", bn: "'Nirmala UI'", th: "'Leelawadee UI'" };
// Instrument Sans lacks some letters of these languages: their whole text is set in Segoe UI, so no word mixes two fonts.
const OWN = new Set(['uk', 'bg', 'el', 'vi', 'he', 'ar', 'fa']);
const RTL = new Set(['he', 'ar', 'fa']);
const family = (lang) => `${OWN.has(lang) ? '' : "'Instrument Sans',"}${FALLBACK[lang] ? FALLBACK[lang] + ',' : ''}'Segoe UI',sans-serif`;
const TALL = { hi: 1.2, bn: 1.2, th: 1.22, vi: 1.16, ar: 1.2, fa: 1.25 }; // marks above and below the letters need room
const SIZE = { hi: 122, bn: 122, th: 120, vi: 128, ar: 128, fa: 124 };

// Card colours: a console body or its LCD, so the captured parts lie on the card without an edge.
const BODY = { orange: ['#D64000', '#fff'], black: ['#0F0F0F', '#fff'], lcd: ['#8BAC0F', '#0F380F'], amber: ['#140900', '#FFB000'], blue: ['#2A4163', '#fff'], pink: ['#FCEEF2', '#3D0F24'], mint: ['#70C8A0', '#0C2A1E'] };
const U = 412; // width of a capture in the units used below
const LCD = [48, 121, 317, 380];
// from = [x, y, w, h] on a capture; s = pixels per unit; x, y = place on the card
const piece = (img, [px, py, w, h], { x, y, s, r = 0, css = '' }) => `<div class="piece" style="left:${x}px;top:${y}px;width:${w * s}px;height:${h * s}px;border-radius:${r}px;${css}"><img src="${url(path.join(here, '../raw', img + '.png'))}" style="width:${U * s}px;left:${-px * s}px;top:${-py * s}px"></div>`;
const WALL = ['w17', 'w24', 'w11', 'w8', 'w16', 'w6', 'w13', 'w14', 'w23', 'w3', 'g2048', 'w9'];
const KEYS = ['k-yellow', 'k-purple', 'k-lime', 'k-pink', 'k-cyan', 'k-red'];

const LAYOUT = [
  { body: 'orange', top: 90, art: () => piece('hero', [37, 111, 338, 401], { x: 126, y: 585, s: 2.45, r: 62 }) + piece('hero', [44, 530, 324, 290], { x: 143, y: 1575, s: 2.45 }) },
  { body: 'black', bottom: 90, art: () => WALL.map((g, i) => piece(g, [50, 163, 313, 336], { x: 24 + (i % 3) * 348, y: -170 + Math.floor(i / 3) * 386, s: 336 / 313, r: 18 })).join('') },
  { body: 'lcd', top: 90, art: () => piece('snake', [58, 170, 297, 322], { x: 0, y: 690, s: 1080 / 297 }) },
  { body: 'black', top: 90, art: () => KEYS.map((k, i) => piece(k, [37, 517, 166, 298], { x: (i % 3) * 360, y: 625 + Math.floor(i / 3) * 648, s: 360 / 166, css: 'height:648px' })).join('') },
  { body: 'amber', bottom: 100, art: () => piece('radio', [50, 168, 160, 70], { x: 50, y: 70, s: 6.2 }) + piece('radio', [52, 252, 309, 215], { x: 60, y: 560, s: 3.1 }) },
  { body: 'blue', top: 90, art: () => piece('java', [50, 160, 313, 175], { x: 70, y: 610, s: 3, r: 26 }) + piece('java', [37, 517, 166, 146], { x: 0, y: 1185, s: 1080 / 166 }) },
  { body: 'pink', bottom: 90, art: () => piece('synth', [50, 190, 313, 130], { x: -60, y: 60, s: 3.85 }) + piece('synth', [55, 322, 303, 146], { x: 60, y: 660, s: 3.17 }) },
  { body: 'mint', top: 90, art: () => piece('boat', [62, 213, 288, 181], { x: 0, y: 560, s: 1080 / 288 }) + piece('castle', [62, 213, 288, 181], { x: 0, y: 1276, s: 1080 / 288 }) },
];
const SAFE = 88; // Google Play crops the feature graphic to 16:9 on some cards
const rich = (s) => s.split('\n').map((l) => `<span class="line">${l}</span>`).join('');

function page({ lang, body, copy, art, feature, top, bottom }) {
  const [bg, ink] = BODY[body];
  const cjk = /ja|zh|ko/.test(lang);
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
@font-face{font-family:'Instrument Sans';font-weight:700;src:url('${url(path.join(studio, 'fonts/InstrumentSans-Bold.ttf'))}')}
@font-face{font-family:'Instrument Sans';font-weight:400;src:url('${url(path.join(studio, 'fonts/InstrumentSans-Regular.ttf'))}')}
*{box-sizing:border-box;margin:0}
body{width:${feature ? 1024 : 1080}px;height:${feature ? 500 : 1920}px;overflow:hidden;position:relative;background:${bg};color:${ink};font-family:${family(lang)}}
.copy{position:absolute;z-index:5;${feature ? `left:${SAFE}px;top:0;width:400px;height:500px;display:flex;flex-direction:column;justify-content:center` : `left:70px;right:70px;${top !== undefined ? `top:${top}px` : `bottom:${bottom}px`}`}}
h1{font-weight:700;letter-spacing:${cjk ? '-.01em' : '-.032em'};line-height:${cjk ? 1.18 : TALL[lang] ?? 1.03};font-size:${feature ? 66 : cjk ? 122 : SIZE[lang] ?? 140}px}
.line{display:block;white-space:nowrap;width:max-content}
p{line-height:1.34;font-size:${feature ? 25 : 46}px;margin-top:${feature ? 18 : 28}px;text-wrap:balance;${{ ko: 'word-break:keep-all;', zh: 'word-break:keep-all;', 'zh-TW': 'word-break:keep-all;', ja: 'word-break:auto-phrase;' }[lang] ?? ''}}
.piece{position:absolute;overflow:hidden}.piece img{position:absolute;display:block}
</style><body><div class="copy"${RTL.has(lang) ? ' dir="rtl"' : ''}><h1>${rich(copy[0])}</h1><p>${MORE[lang] ? copy[1].replace(/\S+-\S+/g, '<span style="white-space:nowrap">$&</span>') : copy[1]}</p></div>${art()}</body></html>`;
}

// Runs in the page: shrinks the headline until it fits, then reports real problems
function fit({ feature }) {
  const h = document.querySelector('h1'), max = feature ? 390 : 940;
  let size = parseFloat(getComputedStyle(h).fontSize);
  const widest = () => Math.max(...[...h.querySelectorAll('.line')].map((l) => l.getBoundingClientRect().width));
  while (widest() > max && size > 20) h.style.fontSize = --size + 'px';
  const issues = [];
  const t = document.querySelector('.copy').getBoundingClientRect();
  if (!feature) for (const e of document.querySelectorAll('.piece')) {
    const b = e.getBoundingClientRect();
    if (b.top < t.bottom + 20 && b.bottom > t.top - 20) issues.push(`text ${Math.round(t.top)}-${Math.round(t.bottom)} meets a picture at ${Math.round(b.top)}-${Math.round(b.bottom)}`);
  }
  if (size < (feature ? 40 : 76)) issues.push(`headline only ${size}px`);
  for (const i of document.images) if (!i.naturalWidth) issues.push('image missing: ' + i.src);
  if (getComputedStyle(document.body).fontFamily.includes('Instrument') && !document.fonts.check("700 20px 'Instrument Sans'")) issues.push('font missing');
  return issues;
}

const jobs = langs.flatMap((lang) => [
  ...SHOTS.map((s, i) => ({ id: String(i + 1), lang, copy: s[lang], ...LAYOUT[i], file: `phoneScreenshots/0${i + 1}.png` })),
  { id: 'feature', lang, feature: true, body: 'orange', copy: FEATURE[lang], file: 'featureGraphic/feature.png', art: () => piece('hero', [37, 111, 338, 401], { x: 560, y: 60, s: 1.12, r: 28 }) },
]).filter((j) => !only || only.includes(j.id)).map((j, n) => ({ ...j, n }));

const browser = await chromium.launch({
  executablePath: process.env.MF_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: ['--font-render-hinting=none', '--disable-lcd-text', '--force-color-profile=srgb', '--allow-file-access-from-files'],
});
const tmp = fs.mkdtempSync(path.join(here, '.render-'));
const total = jobs.length;
let bad = 0;
const worker = async () => {
  const p = await browser.newPage();
  for (let j; (j = jobs.shift()); ) {
    const html = path.join(tmp, j.n + '.html');
    fs.writeFileSync(html, page(j));
    await p.setViewportSize(j.feature ? { width: 1024, height: 500 } : { width: 1080, height: 1920 });
    await p.goto(url(html), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    const issues = await p.evaluate(fit, { feature: !!j.feature });
    const file = path.join(out, PLAY[j.lang], j.file);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await p.screenshot({ path: file });
    if (issues.length) { bad++; console.log(`! ${j.lang} ${j.id}: ${issues.join('; ')}`); }
  }
};
try { await Promise.all(Array.from({ length: 4 }, worker)); } finally { await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(`${total} images, ${bad} with problems`);
