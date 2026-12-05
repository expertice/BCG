// Run from the repository root with Node 22+ and Chrome on PATH.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';

const file=await readFile('probes/world/index.html');
const forest=await readFile('probes/forest-trail/index.html');
const server=createServer((req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');res.end(req.url.startsWith('/forest/')?forest:file)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const profile=await mkdtemp(join(tmpdir(),'bcg-world-'));
const chrome=spawn(process.env.CHROME||'google-chrome',['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let sock;
try{
 let port;for(let i=0;i<100&&!port;i++){try{port=+(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]}catch{await wait(100)}}
 assert.ok(port,'Chrome started');const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 sock=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>sock.addEventListener('open',r,{once:true}));
 const pending=new Map(),errors=[];let serial=0;
 sock.addEventListener('message',e=>{const x=JSON.parse(e.data);if(x.id&&pending.has(x.id)){pending.get(x.id)(x);pending.delete(x.id)}if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text)});
 async function cmd(method,params={}){const id=++serial;const result=new Promise(r=>pending.set(id,r));sock.send(JSON.stringify({id,method,params}));const x=await result;if(x.error)throw Error(JSON.stringify(x.error));return x.result}
 async function js(expression){const r=await cmd('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 async function until(fn){for(let i=0;i<140;i++){if(errors.length)throw Error(errors.join('\n'));if(await fn())return;await wait(70)}throw Error('Timed out: '+fn)}
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});await cmd('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 async function loadPage(query=''){await cmd('Page.navigate',{url:base+query});await until(async()=>{if(errors.length)throw Error(errors.join('\n'));return js("location.search==="+JSON.stringify(query)+" && document.readyState==='complete' && typeof frame==='number' && frame>0")})}
 const touch=(type,points)=>cmd('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 async function tap(x,y){await touch('touchStart',[[x,y,1]]);await touch('touchEnd',[])}
 async function hit(id){const p=await js("(()=>{const r=document.getElementById("+JSON.stringify(id)+").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");await tap(...p)}
 async function swipe(x,y,dx){await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x+dx,y,1]]);await touch('touchEnd',[])}
 async function pinch(){await touch('touchStart',[[135,350,1],[245,350,2]]);await touch('touchMove',[[104,350,1],[276,350,2]]);await touch('touchEnd',[])}
 await loadPage();assert.equal(await js('state.id'),1);
 await hit('strip');assert.ok(await js("document.getElementById('reader').open"));
 await js("document.querySelector('#choices button').click()");await until(()=>js("!document.getElementById('prompt').hidden"));await hit('prompt');await until(()=>js('state.id===86'));
 assert.equal(await js('document.querySelectorAll(".pin span").length'),2);
 await swipe(45,807,105);assert.ok(await js("document.getElementById('hud').classList.contains('wide')"));await swipe(230,807,-105);
 const old=await js('JSON.stringify(state.pos)');await swipe(100,300,65);assert.ok(await js('sceneCam.dx>40'));await pinch();assert.ok(await js('sceneCam.z>1.3'));assert.equal(await js('JSON.stringify(state.pos)'),old);
 await hit('map');await until(()=>js('onMap'));const scale=await js('atlasCam.s');await pinch();assert.ok(await js('atlasCam.s')>scale);await hit('mapWorld');assert.equal(await js('currentSector'),null);await hit('map');await until(()=>js('!onMap'));
 assert.deepEqual(await js('state.links'),[[1,86]]);
 const qa=await js(`(()=>{let edges=0;for(const id of sections){const ch=DB[id],g=landscape(id,getSpots(id));for(const [kind] of g.objects)stamp(kind);for(let i=0;i<ch.actions.length;i++){if(!DB[ch.actions[i][0]]||!shortest([1,2],g.ports[i],g.walk))throw Error('unreachable '+id+':'+i);edges++}}return [sections.length,edges]})()`);assert.equal(qa[0],617);assert.ok(qa[1]>1000);
 await hit('openDir');await js("document.getElementById('jump').value='534';document.getElementById('jumpForm').requestSubmit()");assert.ok(await js('testing&&state.id===534'));assert.equal(await js("L.objects.filter(a=>['door','arrowdoor','eagledoor'].includes(a[0])).length"),5);
 assert.deepEqual(await js('state.links'),[]);assert.ok(await js("(()=>{testing=false;const freshLock=!allowed(DB[534].actions[0])&&!allowed(DB[534].actions[1]);addLoot(state,22);const found=allowed(DB[534].actions[0]);testing=true;return freshLock&&found})()"));
 await hit('openDir');await hit('resume');assert.equal(await js('state.id'),86);
 await loadPage('?p=617&canvas=1');assert.ok(await js('state.id===617&&!renderer'));await hit('strip');assert.match(await js("document.getElementById('choices').textContent"),/Принцесса спасена/);
 // Migrate an existing campaign without granting a route to unseen cells or the inspector.
 await js(`localStorage.setItem(runKey,JSON.stringify({id:86,pos:[1,2],vis:[1,86],links:[[1,86]],water:1,hp:13,end:'',items:['Оберег'],claimed:[528],explored:{'f.fork':['1,2','2,2'],'f.tracks':['1,2']}}))`);
 await loadPage();
 assert.ok(await js("hasShadow(state)&&testerShadow.slots===0&&!state.items.includes(testerShadow.name)"));
 await hit('map');await until(()=>js("atlasHits.some(h=>h[4]==='f.fork')"));
 const mark=await js("atlasHits.find(h=>h[4]==='f.fork').slice(0,2)");
 await js("window.touchTrace=[];for(const ev of ['pointerdown','pointerup','pointercancel','lostpointercapture','click','close'])document.addEventListener(ev,e=>touchTrace.push([e.type,e.target.id,e.clientX,e.clientY]),true)");
 await tap(...mark);await wait(300);
 if(!await js("document.getElementById('shadowTravel').open"))console.log('Map tap diagnostics',mark,await js("({events:touchTrace,onMap,selectedSite,opened:[...document.querySelectorAll('dialog[open]')].map(e=>e.id),vis:state.vis,viewport:[innerWidth,innerHeight],hits:atlasHits.filter(a=>a[3]==='site').slice(0,7)})"),errors);
 await until(()=>js("document.getElementById('shadowTravel').open"));
 assert.deepEqual(await js("Array.from(document.getElementById('shadowDest').options,o=>+o.value)"),[1]);
 await js("document.querySelector('#shadowFloor [data-cell=\"2,2\"]').dispatchEvent(new MouseEvent('click'))");await hit('shadowGo');
 assert.deepEqual(await js('[state.id,state.pos,state.hp,state.water,state.items,state.claimed,state.links,testing,onMap]'),[1,[2,2],13,1,['Оберег'],[528],[[1,86]],false,false]);
 assert.equal(await js("canShadowReturn(617,'1,2')||canShadowReturn(1,'5,5')"),false);
 await js("enter(DB[1].actions.find(a=>a[0]===110));recenter()");assert.deepEqual(await js('state.links'),[[1,86],[1,110]]);
 await hit('bag');assert.match(await js("document.querySelector('.shadow-item').textContent"),/0 ячеек/);
 await hit('shadowOpen');assert.deepEqual(await js("Array.from(document.getElementById('shadowDest').options,o=>+o.value)"),[110,86,1]);await hit('shadowClose');
 await loadPage('?p=65');await hit('strip');await js("Array.from(document.querySelectorAll('#choices button')).find(b=>b.textContent.includes('Не успеть победить')).click()");assert.equal(await js('state.id'),468);
 await loadPage('?p=328');await js('enter(DB[328].actions.find(a=>a[0]===248));recenter()');assert.deepEqual(await js('[state.id,state.links]'),[505,[[328,505]]]);
 await loadPage('?p=54');await hit('bag');await js("Array.from(document.querySelectorAll('#bagActs button')).find(b=>b.textContent.includes('победить в бою')).click()");assert.equal(await js('state.id'),189);
 await loadPage('?p=582');await js("enter(DB[582].actions.find(a=>a[0]===174))");assert.ok(await js("state.id===582&&!state.end&&document.getElementById('reader').open"));
 await loadPage('?p=534');await js("enter(DB[534].actions.find(a=>a[0]===603));recenter()");assert.equal(await js('state.id'),603);
 await hit('bag');await hit('shadowOpen');await js("const sel=document.getElementById('shadowDest');sel.value='534';sel.onchange()");await hit('shadowGo');assert.deepEqual(await js('[testing,state.id]'),[true,534]);
 assert.equal(await js('JSON.parse(localStorage.getItem(runKey)).id'),110);

 // Exercise lethal dice, a previous zero-HP save, and teleport-free trail drawing in the forest.
 const oldSpider={id:54,pos:[-7,-7],visited:[1,86,263,54],seen:['-7,-7'],clue:false,hp:2,water:1,oak:{tested:true,enemy:8,round:0,loot:['diamond']}};
 async function loadForest(search){
   await cmd('Page.navigate',{url:base+'forest/'+search});
   await until(async()=>{if(errors.length)throw Error(errors.join('\n'));return js("location.pathname==='/forest/'&&location.search==="+JSON.stringify(search)+"&&document.readyState==='complete'&&typeof state!=='undefined'&&typeof castCameras!=='undefined'")});
 }
 await js("localStorage.setItem('blackcastle.forest.mechanics.1',"+JSON.stringify(JSON.stringify(oldSpider))+")");
 await loadForest('?run=1');
 await js("markFight(state);let turn=0;spiderRound(state,()=>turn++?[1,1]:[6,6]);save();panel()");
 assert.deepEqual(await js('[state.hp,state.id,state.oak.enemy,state.oak.loot]'),[1,189,0,['diamond']]);
 await hit('castBag');await hit('shadowOpen');await js("const dest=document.getElementById('shadowDest');dest.value='54';dest.onchange()");await hit('shadowGo');
 assert.deepEqual(await js('[state.id,state.hp,state.water,state.oak.loot,state.oak.enemy]'),[54,1,1,['diamond'],8]);
 assert.deepEqual(await js('state.links'),[[1,86],[86,263],[263,54],[54,189]]);
 await loadForest('?run=2');assert.ok(await js('state.id===54&&state.hp===1&&hasShadow(state)'));
 assert.equal(await js("(()=>{const s=JSON.parse(localStorage.getItem(slot));s.hp=0;delete s.relics;localStorage.setItem(slot,JSON.stringify(s));const fixed=restore();return fixed.id===189&&fixed.hp===1&&hasShadow(fixed)})()"),true);
 assert.deepEqual(errors,[]);console.log('PASS mobile 390×844, touch pan, pinch on both views, reader, island swipe, isolated inspector, route history, all paragraphs and approach points:',qa);
}finally{sock?.close();chrome.kill();server.close()}
