// node scripts/hardware/render.mjs [<part>]
// Makes assets/hardware; the icons come from shapes.mjs. Uses three.js and playwright-core from the sibling MetaFrame studios.
import fs from'fs';import path from'path';import{createRequire}from'module';import{fileURLToPath}from'url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..'),promo=path.resolve(root,'../MetaFrame-Promo-Studio');
const{chromium}=createRequire(promo+'/package.json')('playwright-core');
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--ignore-gpu-blocklist','--enable-gpu','--use-angle=d3d11','--force-color-profile=srgb']});
const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.stack));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
await p.route('http://l/**',r=>{const u=new URL(r.request().url()).pathname,f=u=='/'?here+'/index.html':u.startsWith('/three/')?promo+'/node_modules'+u:null;f&&fs.existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('html')?'text/html':'text/javascript'}):r.fulfill({status:404})});
await p.goto('http://l/');await p.waitForFunction('window.states');const only=process.argv[2];
const save=(f,u)=>fs.writeFileSync(path.join(root,'assets',f),Buffer.from(u.split(',')[1],'base64'));
for(const[n,sts]of Object.entries(await p.evaluate(()=>window.states)))for(const s of sts){if(only&&only!=n)continue;const o=await p.evaluate(([n,s])=>window.part(n,s),[n,s]);save(`hardware/${n}-${s}-shade.png`,o.shade);if(n!='cart')save(`hardware/${n}-${s}-mask.png`,o.mask)}
await b.close();
