// Run from the repository root with Node 22+ and Chrome on PATH.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdtemp } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as wait } from 'node:timers/promises';

const file=await readFile('index.html');
const forest=await readFile('probes/forest-trail/index.html');
const files=new Map(await Promise.all(['game.js','world.js','rules.js','stage.js','screen.css','paragraphs.js'].map(async name=>['/'+name,await readFile(name)])));
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1/').pathname;
  const mime=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html';
  res.setHeader('content-type',mime+'; charset=utf-8');
  res.end(path.startsWith('/forest/')?forest:files.get(path)||file);
});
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
 async function loadPage(query=''){await cmd('Page.navigate',{url:base+query});await until(async()=>{if(errors.length)throw Error(errors.join('\n'));return js("location.search==="+JSON.stringify(query)+" && document.readyState==='complete' && typeof state!=='undefined' && !!document.querySelector('.pin')")})}
 const touch=(type,points)=>cmd('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id}))});
 async function tap(x,y){await touch('touchStart',[[x,y,1]]);await touch('touchEnd',[])}
 async function hit(id){const p=await js("(()=>{const r=document.getElementById("+JSON.stringify(id)+").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");await tap(...p)}
 async function swipe(x,y,dx){await touch('touchStart',[[x,y,1]]);await touch('touchMove',[[x+dx,y,1]]);await touch('touchEnd',[])}
 async function pinch(){await touch('touchStart',[[135,350,1],[245,350,2]]);await touch('touchMove',[[104,350,1],[276,350,2]]);await touch('touchEnd',[])}
 await loadPage();
 assert.equal(await js('state.id'),1);
 await hit('strip');await until(()=>js("reader.open"));
 assert.ok(await js("$('story').textContent===paragraphs[1]"));
 await js("reader.close()");
 const pin=await js("(()=>{const r=ports.find(p=>p.a.to===86).button.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");
 await tap(...pin);await until(()=>js('state.id===86'));
 assert.equal(await js('ports.length'),2);
 await swipe(45,807,105);await until(()=>js("$('hud').classList.contains('wide')"));
 await swipe(230,807,-105);await until(()=>js("!$('hud').classList.contains('wide')"));
 const old=await js('JSON.stringify(state.position)');
 await swipe(100,300,65);await until(()=>js('view.x<-20'));
 await pinch();await until(()=>js('view.z>1.3'));
 assert.equal(await js('JSON.stringify(state.position)'),old);
 await hit('map');await until(()=>js("onMap&&!!$('mapView').querySelector('[data-k]')"));
 const scale=await js('camera.z');await pinch();await until(async()=>await js('camera.z')>scale);
 await hit('center');await tap(195,422);await until(()=>js('panel.open'));
 assert.match(await js("$('caption').textContent"),/Две колеи/);
 await js('panel.close()');await hit('fog');await until(()=>js("!allMap&&!$('mapView').querySelector('[data-k=\"263\"]')"));
 await hit('map');await until(()=>js('!onMap'));
 assert.deepEqual(await js('state.links'),[[1,86,1,86]]);
 const qa=await js(`(function checkWorld(){
  const original=state;
  let edges=0,requirements=0,sections=0;
  function check(ok,msg){if(!ok)throw Error(msg)}
  function give(s,n){
    if(hints[n])s.seen.push(hints[n][0]);
    else if(n==='Ключ или перстень')s.items.push('Универсальный ключ');
    else if(n==='Светильник или свеча')s.items.push('Светильник');
    else s.items.push(n);
  }
  for(const [from,to,start,end] of atlas.actions){
    const s=initial(from,start);
    const a=choices(s).find(a=>a.to===to&&a.end===end);
    const ref=from+'@'+start+' → '+to+'@'+end;
    check(a&&places.get(start).ids.includes(from)&&places.get(end).ids.includes(to),'atlas '+ref);
    if(a.required){
      check(blocked(s,a),'missing prerequisite '+ref);
      give(s,a.required);requirements++;
    }
    if(a.key==='277-78')s.seen.push(267);
    if(a.key==='169-617')s.seen.push(589);
    if([324,475].includes(from)&&to===617)s.seen.push(169);
    if(a.price)check(blocked({...s,gold:0},a),'price '+ref);
    if(a.spell)check(blocked({...s,magic:{}},a),'spell '+ref);
    check(!blocked(s,a),ref+' '+blocked(s,a));
    applyChoice(s,a);edges++;
    check(s.id===to&&s.place===end&&s.links.length===Number(start!==end),'arrival '+ref);
    if(a.consume)check(!has(s,a.required),'spent '+ref);
  }
  try{
    for(const l of atlas.locs)for(const id of l.ids){
      state=initial(id,l.k);
      const exits=getPorts();
      check(exits.length&&exits.every(p=>p.point.every(Number.isFinite)&&(p.talk||p.a)),'scene '+id);
      check(choices(state).length||atlas.ends.includes(id),'dead end '+id);
      read();
      check($('story').textContent===paragraphs[id]&&paragraphs[id].length>5,'paragraph '+id);
      sections++;
    }
    for(const p of new Set(atlas.locs.map(l=>l.p))){
      const l=atlas.locs.find(l=>l.p===p);
      for(const data of [atlas,{...atlas,locs:[l],edges:[],axes:[],layers:{terrain:false,axes:false}}]){
        const markup=mapDrawing(data,p,{x:-3000,y:-8000,w:6000,h:9000},800,l.k,new Map(),new Set([l.k]),true);
        check(markup.includes('data-k="'+l.k+'"')&&!markup.includes('NaN'),'map '+p);
      }
    }
    function go(s,to){const a=choices(s).find(v=>v.to===to);check(a,'route '+s.id+'→'+to);applyChoice(s,a)}
    for(const [,route] of atlas.samples){
      const s=initial(route[0]);
      if(route[0]===534)s.items.push('Бляха с золотым орлом');
      for(const n of route.slice(1))go(s,n);
    }
    for(const [gate,to] of [[319,48],[190,100]]){
      const s=initial(gate);s.seen.push(95);go(s,122);
      check(choices(s).length===1&&s.place===gate,'§122');go(s,to);
    }
    const a=initial(302);go(a,11);check(!a.water&&a.place===110,'water');go(a,234);go(a,47);go(a,187);
    take(a,'Светильник');check(!offerings(a).includes('Светильник')&&a.gold===25,'treasure');
    go(a,47);check(blocked(a,choices(a).find(x=>x.to===187)),'treasure twice');
    const t=initial(19);go(t,176);purchase(t,'Банан');
    check(t.gold===13&&has(t,'Банан'),'banana');
    for(const n of [213,18,327,443]){go(t,n);check(t.place===19&&!t.links.length,'same place '+n)}
    check(t.gold===6,'toll');
    const full=initial(176);full.items=Array(7).fill('Яблоко');check(canBuy(full,'Апельсин'),'capacity');
    purchase(full,'Рюкзак на 9 мест');purchase(full,'Апельсин');check(used(full)===8&&full.gold===6,'new bag');
    const arrow=initial(534);arrow.items.push('Белая стрела');go(arrow,71);check(!arrow.items.length,'arrow');
    const spider=initial(54);go(spider,219);check(spider.magic['Слабость']===0,'spell');
    check(home.size===617&&sections===618&&edges===1131,'totals');
    const ring=initial(464);go(ring,600);
    check(has(ring,'Перстень с бриллиантом')&&ring.magic['Левитация']===1,'ring trade');
    const lights=initial(194);lights.items.push('Павлинье перо');go(lights,27);check(!lights.items.length,'broken feather');
    const cave=initial(107);cave.items.push('Яблоко');go(cave,376);check(cave.gold===13,'price');go(cave,155);
    check(!cave.items.length&&!cave.gold&&!cave.capacity,'robbery');
    const monkey=initial(525);monkey.items=Array(7).fill('Банан');go(monkey,349);
    check(has(monkey,'Гребень')&&used(monkey)===7,'monkey trade');
    const locked=initial(257);locked.seen.push(95);check(blocked(locked,choices(locked).find(a=>a.to===565)),'two passwords');
    locked.seen.push(582);go(locked,565);go(locked,94);
    const cell=initial(346);cell.items.push('Белая стрела');cell.seen.push(520);
    go(cell,68);go(cell,160);check(!has(cell,'Белая стрела'),'confiscation');
    go(cell,135);check(has(cell,'Белая стрела'),'return items');
    return [home.size,edges,atlas.locs.length,sections,requirements];
  }finally{reader.close();state=original}
})()`);
 assert.deepEqual(qa,[617,1131,176,618,101]);
 await hit('menu');await until(()=>js('panel.open'));
 await js("const search=body.querySelector('input');search.value='534';search.oninput();body.querySelector('.action').click()");
 assert.deepEqual(await js('[state.id,testing,ports.length,ports.filter(p=>blocked(state,p.a)).length]'),[534,true,5,2]);
 await js("commit('Стрела',s=>s.items.push('Белая стрела'));trigger(choices(state).find(a=>a.to===71))");
 assert.deepEqual(await js('[state.id,state.items]'),[71,[]]);
 await hit('undo');await until(()=>js('state.id===534'));assert.deepEqual(await js('state.items'),['Белая стрела']);
 await js("resume()");assert.deepEqual(await js('[state.id,testing]'),[86,false]);
 await loadPage('?p=19');
 await js("function advance(to){trigger(choices(state).find(a=>a.to===to))}advance(176);const byMerchant=state.position.slice();commit('Банан',s=>purchase(s,'Банан'),read);advance(213);advance(18);advance(327);advance(443)");
 assert.deepEqual(await js('state.position'),await js('byMerchant'));
 assert.ok(await js("onPier(-12,8)&&onPier(0,48)&&!onPier(-250,0)"));
 await js("advance(106)");
 assert.deepEqual(await js("[state.place,state.outside,state.items,state.gold,choices(state).map(a=>a.to),$('num').textContent]"),[19,true,['Банан'],6,[106],'§ 19']);
 await js("advance(106);bag()");assert.deepEqual(await js("[state.id,state.place,state.links.length,body.querySelector('.action em').textContent]"),[106,185,1,'§443']);
 await js("body.querySelector('.action').click()");assert.ok(await js("reader.open&&$('story').textContent===paragraphs[443]"));
 await js("reader.close();shadowBack(213,19)");assert.deepEqual(await js("[state.id,state.links.length,state.gold,state.items]"),[213,1,6,['Банан']]);
 await js("resetTrial(40);advance(118);commit('Ключ',s=>take(s,'Медный ключ'),read);advance(118)");
 assert.deepEqual(await js("[state.id,state.items]"),[118,['Медный ключ']]);
 await js("resetTrial(54);bag();Array.from(body.querySelectorAll('button')).find(b=>b.textContent.includes('Победить в бою')).click()");
 assert.equal(await js("state.id"),189);
 assert.equal(await js("JSON.parse(localStorage.getItem(key)).id"),86);
 await loadPage('?p=617');await hit('strip');await until(()=>js("reader.open"));
 assert.match(await js("$('choices').textContent"),/Победа/);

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
 assert.deepEqual(errors,[]);console.log('PASS mobile 390×844, touch pan, pinch on both views, reader, island swipe, isolated inspector, route history, all paragraphs and transitions:',qa);
}finally{sock?.close();chrome.kill();server.close()}
