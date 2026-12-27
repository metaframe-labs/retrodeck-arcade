// node shots.mjs name...  : store captures
import{execFileSync}from'node:child_process';import fs from'node:fs';const ADB='C:/Android/Sdk/platform-tools/adb.exe';
const sh=(...x)=>execFileSync(ADB,['-s','emulator-5580',...x],{maxBuffer:6e7});
const pages=await(await fetch('http://127.0.0.1:8081/json/list')).json();const pg=pages.filter(p=>/emulator|sdk/i.test(p.deviceName||p.title||'')).pop();
const ws=new WebSocket(pg.webSocketDebuggerUrl,{headers:{Origin:'http://127.0.0.1:8081'}});await new Promise(r=>ws.onopen=r);let id=0;const w=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);w.get(m.id)?.(m)};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ev=async x=>{const m=await new Promise(r=>{const i=++id;w.set(i,r);ws.send(JSON.stringify({id:i,method:'Runtime.evaluate',params:{expression:`(()=>{const os=globalThis.__os;${x}})()`,returnByValue:true}}));setTimeout(()=>r({}),6000)});if(m.result?.exceptionDetails)console.log(m.result.exceptionDetails.exception?.description?.slice(0,200));return m.result?.result?.value};
const pal=p=>`globalThis.__pal=${JSON.stringify(p)};os.cb.onSelectPalette(${JSON.stringify(p)});`;
await ev(`os.idleTimer=0`);
const tapA=()=>sh('shell','input','swipe','1700','3150','1700','3150','110');
const game=async(p,i,js)=>{inGame=true;await ev(pal(p)+`const c=globalThis.__carts[${i}];const cc=Object.assign({},c,{id:c.id,createGame:function(h){var r=c.createGame(h);globalThis.__gg=r;return r}});os.cb.onLaunchGame(cc)`);await wait(900);tapA();await wait(700);await ev(`const g=globalThis.__gg;g.update=()=>null;${js}`);await wait(700)};
let inGame=true;const app=async(p,js)=>{if(inGame){sh('shell','input','swipe','508','4118','508','4118','110');await wait(700);inGame=false}await ev(pal(p)+js)};
// a path of cells, head first
const SN=`const P=[];const go=(x,y,dx,dy,n)=>{for(let i=0;i<n;i++)P.push({x:x+dx*i,y:y+dy*i})};go(13,8,-1,0,8);go(5,8,0,1,5);go(5,13,1,0,10);go(15,13,0,-1,8);go(15,5,-1,0,12);go(3,5,0,1,11);go(3,16,1,0,9);g.snake=P;g.dir=g.nextDir={x:1,y:0};g.food={x:10,y:11};g.score=490;g.highScore=640;g.level=5;`;
const SI=`g.player.x=40;g.player.y=130;g.enemies=[[150,40,0],[205,75,0],[262,40,0],[178,135,1],[248,165,0],[222,215,0],[268,112,0]].map(([x,y,b],i)=>({...g.__e,id:900+i,type:b?'cruiser':'scout',x,y,w:b?36:20,h:b?24:14,vx:0,vy:0,hp:b?3:1,maxHp:b?3:1,shootTimer:9,animTimer:0}));g.playerBullets=[[80,138],[108,138],[136,138]].map(([x,y],i)=>({id:800+i,x,y,vx:0}));g.score=1840;g.highScore=2210;g.wave=3;`;
const S={
 hero:()=>game('metaframe',2,SI), snake:()=>game('gameboy',0,SN), snakeM:()=>game('metaframe',0,SN),
 g2048:()=>game('metaframe',19,`g.grid=[[2,16,64,256],[4,32,8,128],[0,2,16,64],[0,0,4,2]];g.score=2316;g.highScore=5120;g.maxTile=256`),
 radio:()=>app('amber',`const R=globalThis.__radio;R.getIsPlaying=()=>true;os.app='radio'`),
 synth:()=>app('sakura_eink',`os.app='synth';os.synthMode='pad'`),
 paint:()=>app('motorola_pager',`os.app='paint';os.paintOnBar=true`),
 boat:()=>app('motorola_pager',`os.app='paint';os.paintArtIdx=2;os.clearCanvas();os.paintOnBar=true`), castle:()=>app('motorola_pager',`os.app='paint';os.paintArtIdx=3;os.clearCanvas();os.paintOnBar=true`),
 java:async()=>{await app('blueprint',`os.app='j2me';os.j2meGames=['Moon Racer','Deep Mine','Pocket Golf','Castle Run'].map((name,i)=>({appPath:'x'+i,id:'x'+i,name,vendor:'240 x 320',version:'1.0',hasSave:i<2}))`);await wait(300);sh('shell','input','swipe','1646','4118','1646','4118','110')},
 pad:async()=>{sh('shell','input','swipe','1646','4640','1646','4640','110');},
};
for(const t of['cyberpunk','matrix','atomic_purple','famicom','crimson','blueprint','synthwave','cyber_lime','arctic_neon','macos_sequoia','amber','solarized','windows_8','motorola_pager'])S['t_'+t]=()=>app(t,`os.app='desktop';os.deskIdx=${['cyberpunk','matrix','atomic_purple','famicom','crimson','blueprint','synthwave','cyber_lime','arctic_neon','macos_sequoia','amber','solarized','windows_8','motorola_pager'].indexOf(t)}`);
const W=[[8,'famicom'],[16,'blueprint'],[6,'synthwave'],[9,'motorola_pager'],[23,'matrix'],[13,'sakura_eink'],[3,'amber'],[17,'cyberpunk'],[14,'macos_sequoia'],[24,'crimson'],[11,'arctic_neon'],[21,'gameboy']];W.forEach(([i,p])=>S['w'+i]=()=>game(p,i,''));S.w8b=()=>0;
await ev(`for(const [k,v] of globalThis.__r.getModules()){const e=v&&v.isInitialized&&v.publicModule&&v.publicModule.exports;try{if(e&&e.somaRadioService)globalThis.__radio=e.somaRadioService}catch(_){}}`);
for(const n of process.argv.slice(2).flatMap(a=>a==='W'?W.map(x=>'w'+x[0]):a==='T'?Object.keys(S).filter(k=>k.startsWith('t_')):a)){await S[n]();await wait(800);fs.writeFileSync(`st/${n}.png`,sh('exec-out','screencap','-p'));}
ws.close();
