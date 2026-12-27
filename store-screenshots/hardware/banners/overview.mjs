// Several languages in one picture, one row each: node overview.mjs <out.png> ja-JP,de-DE [feature]
import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url'; import fs from 'node:fs';
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../../../MetaFrame-Banner-Studio/package.json'))('playwright-core');
const [, , out, langs, feature] = process.argv;
const src = (l, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(here, '../play-upload', l, f), 'base64');
const files = feature ? ['featureGraphic/feature.png'] : [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `phoneScreenshots/0${i}.png`);
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }); const p = await b.newPage({ viewport: { width: 1960, height: 1200 } });
await p.setContent(`<body style="margin:0"><div id="r" style="background:#777;padding:8px;display:grid;grid-template-columns:repeat(${feature ? 4 : 8},1fr);gap:8px">${langs.split(',').flatMap((l) => files.map((f) => `<img style="width:100%" src="${src(l, f)}">`)).join('')}</div>`);
await p.locator('#r').screenshot({ path: out }); await b.close();
