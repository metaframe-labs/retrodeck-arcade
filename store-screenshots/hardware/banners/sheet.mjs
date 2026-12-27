// One overview picture of a language: node sheet.mjs tr-TR <out.png>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(path.join(here, '../../../../MetaFrame-Banner-Studio/package.json'))('playwright-core');
const [, , lang, out] = process.argv; const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(path.join(here, '../play-upload', lang, f), 'base64');
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }); const p = await b.newPage({ viewport: { width: 1960, height: 1800 } });
await p.setContent(`<body style="margin:0"><div id="r" style="width:1960px;background:#777;padding:16px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px;box-sizing:border-box">${[1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<img style="width:100%" src="${b64(`phoneScreenshots/0${i}.png`)}">`).join('')}</div>`);
await p.locator('#r').screenshot({ path: out }); await b.close();
