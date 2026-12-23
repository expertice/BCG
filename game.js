'use strict';
const icons={
  menu:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  undo:'<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"/>',
  map:'<path d="M2 5 8 2l8 3 6-3v17l-6 3-8-3-6 3ZM8 2v17M16 5v17"/>',
  bag:'<path d="M5 10a7 7 0 0 1 14 0v9q0 3-3 3H8q-3 0-3-3ZM9 4V3a3 2 0 0 1 6 0v1M5 14h14M9 14v2M8 9h8"/><path d="M5 13H2v6h3m14-6h3v6h-3"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  center:'<circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1"/>',
  talk:'<path d="M3 4h18v13H10l-6 4v-4H3ZM7 9h10m-10 4h6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  arrow:'<path d="M5 19 19 5M6 5h13v13"/>',
  back:'<path d="M19 19 5 5m0 13V5h13"/>'
};
function icon(kind){return '<svg aria-hidden="true" viewBox="0 0 24 24">'+icons[kind]+'</svg>'}
for(const id of ['menu','undo','map','bag','full','center']){
  $(id).innerHTML=icon(id);$(id).title=$(id).getAttribute('aria-label');
}
for(const close of document.querySelectorAll('.close')){
  close.innerHTML=icon('close');close.onclick=()=>close.closest('dialog').close();
}
const panel=$('panel'),reader=$('reader'),body=$('body'),box=$('choices');
const key='bcg.atlas.1.2.r1';
let testing=false,onMap=false,allMap=true,lastNotice,undoList=[];
let state=restore();
function restore(){
  try{
    const s=JSON.parse(localStorage.getItem(key));
    if(s&&migrateScene(s))return s;
  }catch{}
  return initial();
}
function save(){
  if(!testing)try{localStorage.setItem(key,JSON.stringify(state))}catch{notice('Сохранение недоступно в этом браузере')}
}
function notice(message){
  clearTimeout(lastNotice);
  $('toast').textContent=message;$('toast').hidden=false;
  lastNotice=setTimeout(()=>$('toast').hidden=true,2600);
}
function closeAll(){reader.close();panel.close();stopWalk()}
function element(tag,parent,text='',cls=''){
  const node=document.createElement(tag);node.textContent=text;node.className=cls;parent.append(node);return node;
}
function button(parent,label,fn,cls=''){
  const b=element('button',parent,label,cls);b.type='button';b.onclick=fn;return b;
}
function row(parent,label,note,fn,cls=''){
  const b=button(parent,'',fn,'row '+cls);
  element('span',b,label);
  if(note)element('em',b,note);
  return b;
}
function section(parent,title){element('h3',parent,title)}
function openPanel(title){
  stopWalk();reader.close();$('caption').textContent=title;body.replaceChildren();
  if(!panel.open)panel.showModal();panel.scrollTop=0;
}
function finalLabel(){
  if(state.ended&&[24,599].includes(state.id))return 'Конец пути';
  if(state.ended||atlas.death.includes(state.id))return 'Гибель';
  if(state.id===617)return 'Победа';
  if(state.id===609)return 'Возвращение на Пегасе';
  return 'Конец пути';
}
function stats(s){
  const cash=s.captive?'Вещи отобраны':s.gold+' мон.  ·  Вода '+s.water+'/2  ·  Места '+used(s)+'/'+s.capacity;
  return cash+'  ·  Силы '+s.hp+'/20';
}
function diff(before,s){
  const lines=[];
  function change(label,a,b){if(a!==b) lines.push(label+' '+a+' → '+b)}
  change('§',before.id,s.id);
  change('Монеты',before.gold,s.gold);change('Вода',before.water,s.water);
  change('Места',before.capacity,s.capacity);change('Выносливость',before.hp,s.hp);
  for(const name of new Set([...before.items,...s.items])){
    const count=x=>x.items.filter(n=>n===name).length;
    const d=count(s)-count(before);if(d)lines.push((d>0?'+ ':'− ')+name+(Math.abs(d)>1?' ×'+Math.abs(d):''));
  }
  for(const n of Object.keys(spells))change(n,before.magic[n],s.magic[n]);
  if(before.captive!==s.captive)lines.push(s.captive?'Вещи отобраны':'Вещи возвращены');
  return lines.join(' · ');
}
function commit(title,operation,refresh){
  stopWalk();
  const next=structuredClone(state);
  try{operation(next)}catch(e){notice(e.message);return false}
  const note=diff(state,next);
  undoList.push({snapshot:state,title,note});
  if(undoList.length>80)undoList.shift();
  const relocated=state.place!==next.place||currentSpace(state).key!==currentSpace(next).key;
  state=next;
  save();
  if(!refresh)closeAll();
  if(relocated)focusScene();
  render();
  if(refresh)refresh();
  else if(note&&(!note.startsWith('§')||note.includes(' · ')))notice(note);
  return true;
}
function undo(){
  if(!undoList.length)return;
  closeAll();hideMap();
  const last=undoList.pop();state=last.snapshot;save();focusScene();render();notice('Отменено · '+last.title);
}
function resetTrial(id,k=home.get(id),phase=0,origin=0){
  closeAll();hideMap();testing=true;undoList=[];state=initial(id,k);
  state.origin=id===547&&origin===489?489:0;
  while(pending(state)&&state.phase<phase)nextScene(state);
  focusScene();render();
}
function resume(newRun=false){
  closeAll();hideMap();testing=false;undoList=[];state=newRun?initial():restore();
  if(newRun)save();
  history.replaceState(null,'',location.pathname);focusScene();render();
}
function advanceSetting(){
  if(!pending(state))return;
  if(onMap)hideMap();
  commit(pending(state),nextScene);
}
function trigger(a){
  if(blocked(state,a))return;
  if(onMap)hideMap();
  if(!state.victory && battleLoot[state.id] && a.to===win[state.id]){
    panel.close();commit('Победа',s=>{s.victory=true},read);
    return;
  }
  if(a.start===19 && a.to===106 && !state.outside){
    commit('Выйти из лавки',s=>{s.outside=true;s.position=[109,-18]});
    return;
  }
  const old=state.id;
  const same=sameScene(state,a);
  const ok=commit(a.label,s=>{
    applyChoice(s,a);
    if(old===19&&a.to===176)s.position=[-12,8];
  });
  if(!ok)return;
  if(!choices(state).length&&!pending(state) || same&&state.id!==19 || merchandise[state.id]||offerings(state).length||battles.has(state.id))read();
  else if(old===state.id)notice('§'+old);
}
function sameScroll(d,fn){
  const top=d.scrollTop;fn();d.scrollTop=top;
}
function buildLoot(parent){
  const items=offerings(state);
  if(!items.length)return;
  section(parent,'Взять с собой · '+used(state)+' из '+state.capacity);
  for(const item of items){
    const fits=used(state)+sizeOf(item)<=state.capacity;
    row(parent,item,fits?'Взять':'Нет места',()=>commit(item,s=>take(s,item),()=>sameScroll(reader,read))).disabled=!fits;
  }
}
function buildMarket(parent){
  const stock=merchandise[state.id];
  if(!stock||state.outside)return;
  section(parent,'Товары · '+state.gold+' монет');
  for(const [item,cost] of Object.entries(stock)){
    const r=element('div',parent,'','line');
    element('span',r,item+(cost?' · '+cost+' мон.':''));
    const change=eat=>commit(item,s=>purchase(s,item,eat),()=>sameScroll(reader,read));
    const message=canBuy(state,item);
    if(provisions[item]&&!['Молоко','Рыба'].includes(item)){
      button(r,'Съесть',()=>change(true)).disabled=!!canBuy(state,item,true);
    }
    const b=button(r,message||(cost?'Купить':'Взять'),()=>change(false));b.disabled=!!message;
  }
}
function read(id=state.id,archive=false){
  stopWalk();
  if(!archive && state.outside)id=19;
  const l=places.get(archive?home.get(id):state.place);
  $('folio').textContent=(archive?'Знания':'Параграф')+' '+id+' · 1991';
  $('heading').textContent=archive?setting(atlas,id)?.title||l.n:currentSpace(state).title;
  $('story').textContent=paragraphs[id];
  box.replaceChildren();
  if(!archive){
    const opts=choices(state),combat=battles.has(id)&&!state.ended&&!state.victory&&!state.outside;
    element('p',box,stats(state),'sub');
    if(id===459)element('p',box,'Проверка издания · в §459 напечатан переход к §137. Возможную опечатку можно проверить, открыв §157 через поиск.','sub');
    if(pending(state)){
      buildLoot(box);
      section(box,'Этап '+(state.phase+1)+' из '+atlas.scenes[id].length);
      row(box,pending(state),setting(atlas,id,state.phase+1).title,advanceSetting,'action');
    }else if(opts.length){
      buildLoot(box);buildMarket(box);
      section(box,combat?'Бой · выбор исхода':'Действия');
      if(combat)element('p',box,'Для проверки выберите результат боя или используйте Тень тестера.','sub');
      if(combat&&battleLoot[id])element('p',box,'После победы можно взять · '+battleLoot[id].join(', '),'sub');
      for(const a of opts){
        const reason=blocked(state,a);
        let label=state.victory?'Продолжить путь':state.outside?'К развилке за лавкой':a.start===19&&a.to===106?'Выйти из лавки':a.label;
        if(combat && a.to===win[id] && a.label==='Продолжить')label='Победить';
        const price=a.price?' · '+a.price+' мон.':'';
        const target=a.fail?'Финал':a.start===19&&a.to===106&&!state.outside?'§19 → §106':(sameScene(state,a)?'Здесь · ':'')+'§'+a.to;
        const b=row(box,label+price,reason?reason+' · §'+a.to:target,()=>trigger(a),reason?'':'action');
        b.disabled=!!reason;
      }
      if(state.outside)row(box,'Вернуться в лавку','§'+state.id,()=>commit('Назад к двери',s=>{s.outside=false;s.position=[122,-6]}));
      if(combat){
        const victory=opts.find(a=>a.to===win[id]&&!a.required);
        if(victory && has(state,'Медвежий амулет') && l.p==='surface' && l.y<60)
          row(box,'Позвать медведицу','Использовать амулет',()=>{
            if(onMap)hideMap();
            commit('Медведица',s=>{
              removeOne(s,'Медвежий амулет');
              if(battleLoot[id])s.victory=true;
              else applyChoice(s,victory);
            },read);
          });
        row(box,'Проиграть бой','Финал',()=>trigger({from:id,start:state.place,end:state.place,label:'Поражение',fail:true}));
      }
    }else{
      section(box,finalLabel());
      element('p',box,state.ended||atlas.deathNote[id]||atlas.events[id],'sub');
      if(undoList.length)row(box,'Отменить последний шаг','Назад',undo,'action');
      row(box,'Выбрать другой параграф','Проверка',directory);
    }
    row(box,'Открыть рюкзак',state.items.length+' предм.',bag);
  }
  if(!reader.open)reader.showModal();reader.scrollTop=0;
}
function shadowBack(id,place,origin=0){
  if(onMap)hideMap();
  commit('Тень · вернуться к §'+id,s=>{
    s.phase=0;s.origin=origin;
    s.id=id;s.place=place;s.position=[0,48];s.ended='';s.outside=false;s.victory=false;
    s.captive=place===68&&id!==135||id===409;
    s.log.push([id,place,'Тень',s.origin]);
  });
}
function bag(){
  openPanel('Рюкзак');
  const s=state;
  const fight=battles.has(s.id)&&!s.ended&&!s.victory&&!s.outside;
  const refresh=()=>sameScroll(panel,bag);
  element('p',body,stats(s),'sub');
  section(body,'Снаряжение');
  if(s.captive)element('p',body,'Вещи у стражи. Доступны заклятия и знания.');
  else{
    element('div',body,s.sword+' · '+(s.capacity?'Рюкзак на '+s.capacity+' мест':'Рюкзак утрачен'),'line');
    row(body,'Фляга · '+s.water+' из 2','Выпить · +2',()=>commit('Выпить воды',x=>{x.water--;heal(x,2)},refresh)).disabled=!s.water||fight||s.ended!=='';
    for(const item of new Set(s.items)){
      const n=s.items.filter(i=>i===item).length;
      const r=element('div',body,'','line');
      element('span',r,item+(n>1?' ×'+n:'')+(sizeOf(item)===3?' · 3 места':''));
      if(provisions[item])button(r,'Съесть · +'+provisions[item],()=>commit('Съесть',x=>{removeOne(x,item);heal(x,provisions[item])},refresh)).disabled=fight;
      button(r,'Выложить',()=>commit('Выложить',x=>removeOne(x,item),refresh)).disabled=fight;
    }
  }
  if(!s.outside&&(merchandise[s.id]||offerings(s).length))row(body,'К предметам локации','§'+s.id,()=>{panel.close();read()},'action');
  section(body,'Заклятия');
  for(const [n,count] of Object.entries(s.magic)){
    const r=element('div',body,'','line');element('span',r,n+' × '+count);
    if(n==='Исцеление')button(r,'Применить · +8',()=>commit(n,x=>{x.magic[n]--;heal(x,8)},refresh)).disabled=!count||fight;
  }
  const notes=s.seen.filter(n=>atlas.dialog.includes(n)||[11,95,127,144,163,169,267,297,443,464,495,503,520,582,587,589].includes(n));
  section(body,'Знания · '+notes.length);
  if(!notes.length)element('p',body,'Здесь сохраняются полученные сведения.','sub');
  for(const n of notes.reverse()){
    const relevant=isRelevant(n);
    row(body,setting(atlas,n)?.title||places.get(home.get(n)).n,'§'+n,()=>read(n,true),relevant?'action':'');
  }
  section(body,'Тень тестера · 0 ячеек');
  const victory=choices(s).find(a=>a.to===win[s.id]&&!a.required);
  if(fight&&victory)row(body,'Победить в бою','§'+victory.to,()=>trigger(victory),'action');
  const dests=[...new Map(s.log.map(([n,k,,origin],i)=>[n,k,n===547&&(origin??s.log[i-1]?.[0])===489?489:0])
    .filter(([n,k])=>n!==s.id||k!==s.place||s.ended).map(x=>[x.join('-'),x])).values()].reverse();
  if(dests.length){
    element('p',body,'Вернуться с текущими вещами. Для восстановления прежнего рюкзака отмените шаг.','sub');
    for(const [n,k,from] of dests)row(body,setting(atlas,n,0,from)?.title||places.get(k).n,'§'+n,()=>shadowBack(n,k,from));
  }else element('p',body,'Возврат по пройденному пути и победа в бою.','sub');
  if(testing)row(body,'Изменить инвентарь','Проверка',editBag);
}
function isRelevant(n){
  return choices(state).some(a=>hints[a.required]?.includes(n))||
    n===267&&state.id===277 || n===163&&state.id===534 || n===443&&[106,185].includes(state.id);
}
function editBag(){
  openPanel('Проверка инвентаря');
  const refresh=()=>sameScroll(panel,editBag);
  function counter(name,count,min,max,write){
    const r=element('div',body,'','line');element('span',r,name+' · '+count);
    for(const delta of [-1,1]){
      const b=button(r,delta>0?'+':'−',()=>commit(name,s=>write(s,count+delta),refresh));
      b.disabled=count+delta<min||count+delta>max;
    }
  }
  counter('Монеты',state.gold,0,999,(s,v)=>s.gold=v);
  counter('Вода',state.water,0,2,(s,v)=>s.water=v);
  section(body,'Добавить предмет');
  const line=element('div',body,'','line');
  const sel=element('select',line);
  for(const name of trialItems)element('option',sel,name);
  button(line,'Добавить',()=>commit('Проверка · '+sel.value,s=>{
    if(used(s)+sizeOf(sel.value)>s.capacity)throw Error('Рюкзак полон');
    s.items.push(sel.value);
  },refresh)).disabled=used(state)+sizeOf(sel.value)>state.capacity;
  sel.onchange=()=>{
    const b=line.querySelector('button');
    b.disabled=used(state)+sizeOf(sel.value)>state.capacity;
    b.textContent=b.disabled?'Нет места':'Добавить';
  };
  sel.onchange();
  for(const name of new Set(state.items))row(body,name,'Убрать',()=>commit('Проверка · '+name,s=>removeOne(s,name),refresh));
  section(body,'Знания');
  for(const [name,ids] of Object.entries(hints)){
    const known=has(state,name);
    row(body,name,known?'Забыть':'Добавить',()=>commit(name,s=>{
      if(known)s.seen=s.seen.filter(n=>!ids.includes(n));else s.seen.push(ids[0]);
    },refresh));
  }
  section(body,'Заклятия');
  for(const [name,count] of Object.entries(state.magic))counter(name,count,0,10,(s,v)=>s.magic[name]=v);
}
function directory(){
  openPanel('Проверка мира');
  element('p',body,'Атлас 1.4 · '+atlas.locs.length+' локаций · '+home.size+' параграфов','sub');
  const input=element('input',body);input.type='search';input.placeholder='Номер § или название локации';input.setAttribute('aria-label',input.placeholder);
  const hits=element('div',body);
  input.oninput=()=>{
    hits.replaceChildren();
    const q=input.value.replace('§','').trim().toLowerCase();
    if(!q)return;
    const matches=atlas.locs.filter(l=>l.ids.includes(+q)||l.n.toLowerCase().includes(q)||l.ids.some(n=>sequenceTitle(atlas,n).toLowerCase().includes(q)));
    if(!matches.length)element('p',hits,'Совпадений нет');
    for(const l of matches){
      if(l.ids.includes(+q)){
        row(hits,sequenceTitle(atlas,+q)||l.n,'Проверить §'+q,()=>resetTrial(+q,l.k),'action');
        if(+q===547)row(hits,setting(atlas,547,0,489).title,'§547 из §489',()=>resetTrial(547,l.k,0,489),'action');
      }
      else row(hits,l.n,l.ids.length+' §',()=>inspectPlace(l.k));
    }
  };
  element('p',body,testing?'Пробный проход ведётся отдельно.':'Поиск открывает отдельный проход со стартовым снаряжением.','sub');
  if(testing){
    row(body,'Вернуться в своё прохождение','Выйти из проверки',()=>resume(),'action');
    row(body,'Изменить инвентарь','Проверка',editBag);
  } else row(body,'Проверить с текущим рюкзаком','Создать копию',()=>{save();testing=true;undoList=[];render();editBag()});
  row(body,'События этой локации','§'+state.id,()=>inspectPlace(state.place));
  row(body,'Журнал действий','История',journal);
  row(body,'Карта сверху',onMap?'Вернуться к герою':'Открыть',toggleMap);
  if(!testing&&state.id===1&&state.log.length===1)row(body,'Выбор заклятий','10 применений',spellsSetup);
  if(!testing)row(body,'Начать заново','§1',()=>{
    openPanel('Начать заново?');element('p',body,'Сохранённое прохождение заменится новым.');
    row(body,'Начать с первой развилки','§1',()=>resume(true),'action');row(body,'Отмена','',directory);
  });
  const shortcuts=element('details',body);
  element('summary',shortcuts,'Контрольные маршруты');
  for(const [name,seq] of atlas.samples){
    const group=element('div',shortcuts);section(group,name);
    element('p',group,seq.map(i=>'§'+i).join(' → '));
    row(group,'Открыть начало','§'+seq[0],()=>resetTrial(seq[0]));
  }
  const help=element('details',body);element('summary',help,'Управление и версия');
  element('p',help,'Нажмите на землю для шага, на указатель для перехода. Касание строки открывает полный текст, свайп вправо расширяет строку. Вид перемещается пальцем и масштабируется щипком. Кнопка с компасом возвращает камеру к герою.');
  element('p',help,'Д. Ю. Браславский · «Подземелья Чёрного замка» · 1991. Прототип проверки атласа 1.4. Исходы боя и удачи выбирает проверяющий.');
  element('p',help,'Бирюзовые дороги ведут из текущего параграфа. Красным отмечен пройденный путь. Для дальних переходов показаны только начало и конец. Выбор конкретного действия и проверка предметов происходят в локации.');
  const jump=element('a',help,'Открыть атлас 1.4 на этом параграфе');jump.href='atlas.html?p='+state.id+'&at='+state.place+'&step='+(state.phase+1)+'&from='+state.origin;jump.target='_blank';jump.rel='noopener';
  element('p',help,'');
  const link=element('a',help,'Ранняя проба «Лесной тракт»');link.href='probes/forest-trail/index.html';
}
function spellsSetup(){
  openPanel('Запас заклятий');
  const draft={...state.magic};
  function show(){
    body.replaceChildren();let total=Object.values(draft).reduce((a,b)=>a+b,0);
    element('p',body,'Выбрано '+total+' из 10 применений');
    for (const [name,n] of Object.entries(draft)){
      const r=element('div',body,'','line');element('span',r,name+' × '+n);
      button(r,'−',()=>{draft[name]--;show()}).disabled=!n;
      button(r,'+',()=>{draft[name]++;show()}).disabled=total>=10;
    }
    row(body,'Сохранить','',()=>commit('Запас заклятий',s=>s.magic=draft),'action').disabled=total!==10;
  }
  show();
}
function journal(){
  openPanel('Журнал действий');
  element('p',body,state.log.map(([n,,t])=>(t?'↶ ':'')+'§'+n).join(' → '));
  if(undoList.length)row(body,'Отменить последнее действие','Назад',undo,'action');
  for(const {snapshot,title,note} of undoList.slice().reverse()){
    section(body,'§'+snapshot.id+' · '+title);
    element('p',body,note||'На месте');
  }
}
function inspectPlace(k){
  const l=places.get(k);openPanel(l.n);
  element('p',body,atlas.pageNames[l.p]+' · '+l.zone,'sub');
  if(l.note&&allMap)element('p',body,l.note);
  element('p',body,'Выберите событие для отдельной проверки. Основное прохождение сохранится.','sub');
  for(const n of l.ids){
    if(onMap && !allMap && !state.seen.includes(n))continue;
    row(body,'§'+n+' · '+(sequenceTitle(atlas,n)||atlas.events[n])+(atlas.scenes[n]?' · '+atlas.events[n]:''),state.id===n&&state.place===k?'Сейчас':'Проверить',()=>resetTrial(n,k));
  }
}
const edgeByNumber=new Map(atlas.edges.map(e=>[e.i,e]));
function roadBetween(a,b){
  const ids=atlas.paths[[Math.min(a,b),Math.max(a,b)].join('-')];
  return ids&&edgeByNumber.get(ids[0]);
}
function travelled(){
  const marked=new Map();
  for(const [a,b,n,t] of state.links){
    const edge=roadBetween(a,b);
    if(!edge||!pathsFrom.get(n)?.some(p=>p.start===a&&p.end===b&&p.to===t&&p.kind==='путь'))continue;
    const dir=edge.a===a?1:-1;
    if(!edge.dir.includes(dir))continue;
    if(!marked.has(edge.i))marked.set(edge.i,[]);
    if(!marked.get(edge.i).includes(dir))marked.get(edge.i).push(dir);
  }
  return marked;
}
let page='surface',camera={x:0,y:0,z:1},mapFrame=0;
function mapSheet(){return atlas.sheets.find(r=>r[0]===$('sheet').value)}
function fitSheet(){
  const [, ,p,bounds]=mapSheet();page=p;
  const [a,b,c,d]=bounds||[-22,-3,17,35];
  camera={x:45*(a+c),y:-45*(b+d),z:Math.max(.042,Math.min((width-28)/(90*(c-a)),(height-157)/(90*(d-b))))};
  renderMap();
}
function focusMap(){
  const p=places.get(state.place);page=p.p;
  const spot=sceneAxis(atlas,state.id,state.phase,state.origin);
  if(spot){camera={x:90*spot[0],y:-90*spot[1],z:.72};$('sheet').value='surface';renderMap();return}
  const key=page==='surface'?'surface':'floor'+page;
  $('sheet').value=key;
  if(state.place===617){$('sheet').value='palace';fitSheet();return}
  const link=state.links.at(-1),last=link&&link[1]===state.place&&roadBetween(link[0],link[1]);
  const list=allMap?choices(state).filter(a=>a.kind==='путь'&&!blocked(state,a)).map(a=>roadBetween(a.start,a.end)):[];
  if(last&&travelled().has(last.i))list.push(last);
  const pts=list.filter(e=>e?.st==='direct').flatMap(e=>e.v);
  if(pts.length){
    const xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1]),a=Math.min(...xs),b=Math.min(...ys),c=Math.max(...xs),d=Math.max(...ys);
    camera={x:45*(a+c),y:-45*(b+d),z:clamp(Math.min((width-44)/(90*(c-a+4)),(height-200)/(90*(d-b+5))),.04,1.1)};
    renderMap();return;
  }
  camera={x:90*p.x,y:-90*p.y,z:clamp(width/(page==='surface'?1240:1430),.43,1.15)};
  renderMap();
}
function renderMap(){
  if(!onMap)return;
  cancelAnimationFrame(mapFrame);
  mapFrame=requestAnimationFrame(()=>{
    if(!onMap)return;
    const w=width/camera.z,h=height/camera.z,x=camera.x-w/2,y=camera.y-h/2;
    const marked=travelled(),visited=new Set(state.log.map(a=>a[1]));
    const available=allMap?new Set(choices(state).filter(a=>a.kind==='путь'&&!blocked(state,a)).map(a=>a.to)):new Set();
    const data=allMap?{...atlas,actions:atlas.actions.filter(([n,t])=>n===state.id&&available.has(t))}:{...atlas,
      locs:atlas.locs.filter(l=>visited.has(l.k)).map(l=>({...l,ids:l.ids.filter(i=>state.seen.includes(i))})),
      edges:atlas.edges.filter(e=>marked.has(e.i)),axes:[],layers:{terrain:false,axes:false,exits:false}};
    const svg=$('mapView');
    svg.setAttribute('viewBox',[x,y,w,h].join(' '));
    let markup=mapDrawing(data,page,{x,y,w,h},width,state.place,marked,visited,true,'m',state.outside?19:state.id,state.phase,state.origin);
    if(!allMap){
      const fog=new Set();
      for(const [n,k] of state.log){
        for(const a of pathsFrom.get(n)||[]){
          if(a.start!==k||visited.has(a.end)||fog.has(a.end))continue;
          fog.add(a.end);const p=places.get(a.end);
          if(p.p===page)markup+='<circle cx="'+90*p.x+'" cy="'+(-90*p.y)+'" r="76" fill="#627360" opacity=".22" style="filter:blur(19px)"/>';
        }
      }
    }
    svg.innerHTML=markup;
  });
}
function hideMap(){
  onMap=false;
  $('mapView').hidden=true;$('mapView').setAttribute('hidden','');
  $('mapTools').hidden=true;canvas.hidden=false;$('pins').hidden=false;
  $('game').classList.remove('plan');$('map').classList.remove('active');$('map').innerHTML=icon('map');
}
function toggleMap(){
  closeAll();
  if(onMap)hideMap();
  else{
    onMap=true;$('mapView').removeAttribute('hidden');$('mapTools').hidden=false;
    canvas.hidden=true;$('pins').hidden=true;$('game').classList.add('plan');
    $('map').classList.add('active');$('map').innerHTML=icon('close');focusMap();
  }
  render();
}
for(const [id,title] of atlas.sheets)element('option',$('sheet'),title).value=id;
$('sheet').onchange=fitSheet;
$('fog').onclick=()=>{allMap=!allMap;render()};
$('map').onclick=toggleMap;
$('bag').onclick=bag;
$('undo').onclick=undo;
$('menu').onclick=directory;
$('full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notice('Полноэкранный режим недоступен в этом браузере')}
};
function focusScene(){
  view.x=0;view.y=state.place===617?-44:0;view.z=state.place===617?Math.min(1,Math.max(.69,height/(638*sceneScale))):1;
}
function center(){
  if(onMap)focusMap();
  else{focusScene();paintScene()}
}
$('title').onclick=center;$('center').onclick=center;
function render(){
  const l=places.get(state.place);
  const scene=currentSpace(state), count=atlas.steps[state.id]?.length;
  $('zone').textContent=(testing?'Проверка · ':'')+(onMap?'Атлас 1.4':l.zone)+(count?' · '+(state.phase+1)+'/'+(count+1):'');
  canvas.setAttribute('aria-label','§'+state.id+' · '+scene.title);
  canvas.dataset.scene=scene.key;
  $('name').textContent=onMap&&!atlas.scenes[state.id]?'Карта мира':scene.title;
  const shownId=state.outside?19:state.id;
  $('num').textContent='§ '+shownId;
  $('excerpt').textContent=paragraphs[shownId].replace(/\s+/g,' ');
  $('undo').disabled=!undoList.length;
  $('fog').title='Бирюзовый — доступные дороги, красный — пройденный путь';
  $('fog').textContent=allMap?'Весь атлас':'Мой путь';
  $('bag').classList.toggle('lit',state.seen.some(isRelevant)||!!offerings(state).length);
  $('pins').replaceChildren();ports=getPorts();
  for(const port of ports){
    const reason=port.a?blocked(state,port.a):'';
    const b=button($('pins'),'',()=>{
      if(reason){notice(reason);return}
      const [x,y]=port.point;
      const atActor=port.talk&&(state.place===19&&state.id!==176||!choices(state).length);
      const target=atActor||scene.kind==='air'||scene.key==='swamp'?state.position:
        port.talk?[-12,8]:['threshold','hallLock','cryptLock','deadEnd','landing','lock'].includes(scene.key)?[x,-16]:
        scene.key==='shore'&&port.a?.to===561?[32,-7]:scene.key==='tavern'&&port.step?[113,-79]:[x,y+30];
      walkTo(target,()=>port.step?advanceSetting():port.talk?read():trigger(port.a));
    },'pin'+(port.talk?' talk':'')+(reason?' off':''));
    b.innerHTML=icon(reason?'lock':port.talk?'talk':port.point[0]<0?'back':'arrow');
    element('span',b,port.label);
    b.title=reason|| (port.step?port.label:port.a?'§'+port.a.to:'Открыть параграф');
    port.button=b;
  }
  if(onMap)renderMap();
  else{makeArt();paintScene()}
}
function resize(){
  width=innerWidth;height=innerHeight;
  const pixel=Math.min(2,devicePixelRatio||1);
  canvas.width=width*pixel;canvas.height=height*pixel;ctx.setTransform(pixel,0,0,pixel,0,0);
  sceneScale=Math.max(width/1580,height/1070,Math.min(width/480,height/464));
  if(onMap)renderMap();else paintScene();
}
function point(x,y){
  if(onMap)return [camera.x+(x-width/2)/camera.z,camera.y+(y-height/2)/camera.z];
  return [view.x+(x-width/2)/(sceneScale*view.z),view.y+(y-height*.53)/(sceneScale*view.z)];
}
function moveView(x,y,anchor,factor=1){
  const v=onMap?camera:view;
  v.z=onMap?clamp(v.z*factor,.04,4):clamp(v.z*factor,Math.max(.5,width/(1600*sceneScale),height/(1080*sceneScale)),3.6);
  const now=point(x,y);v.x+=anchor[0]-now[0];v.y+=anchor[1]-now[1];
  if(onMap)renderMap();
  else{
    const z=sceneScale*v.z;
    const dx=Math.max(0,800-width/(2*z)),dy=Math.max(0,540-height/(2*z));
    v.x=clamp(v.x,-dx,dx);
    v.y=clamp(v.y,-dy+height*.03/z,dy+height*.03/z);
    paintScene();
  }
}
function zoom(factor,x=width/2,y=height/2){moveView(x,y,point(x,y),factor)}
$('plus').onclick=()=>zoom(1.3);$('minus').onclick=()=>zoom(1/1.3);
const screen=$('view'),fingers=new Map();
let down,prior;
function gesture(){
  const [a,b]=[...fingers.values()];
  if(!b)return [...a,0];
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
}
screen.onpointerdown=e=>{
  if(e.button!==0)return;
  fingers.set(e.pointerId,[e.clientX,e.clientY]);prior=gesture();
  if(fingers.size===1)down={x:e.clientX,y:e.clientY,node:e.target.closest('[data-k]'),button:e.target.closest('.pin'),moved:false};
  else down.moved=true;
  screen.setPointerCapture(e.pointerId);
};
screen.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(!down.moved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<6)return;
  down.moved=true;
  const [x,y,d]=gesture();
  moveView(x,y,point(prior[0],prior[1]),prior[2]&&d?d/prior[2]:1);prior=[x,y,d];
};
function release(e){
  if(!fingers.delete(e.pointerId))return;
  if(fingers.size){prior=gesture();return}
  if(e.type!=='pointerup'||down.moved)return;
  if(onMap){
    if(down.node)inspectPlace(+down.node.dataset.k);
  }else if(down.button)down.button.click();
  else{
    const [x,y]=point(e.clientX,e.clientY);
    const inside=indoors(state);
    const space=currentSpace(state);
    if(space.kind==='air')notice('Выберите окно для полёта');
    else if(space.key==='swamp')read();
    else if(space.key==='threshold'&&y<.5*x-62)notice('Войдите через открытую дверь');
    else if(space.key==='shore'&&y<-.18*x-45)notice('К лодке ведёт указатель');
    else if(['cabinDoor','garden','watchDoor','postDoor','stableDoor','elder'].includes(space.key)&&Math.abs(x-117)+2*Math.abs(y+48)<78)notice('Вход через дверь');
    else if(inTavern(state)&&!onPier(x,y))notice('Здесь вода. Идите по настилу');
    else if(['lock','hallLock','cryptLock','deadEnd','landing'].includes(space.key)&&y<-44)notice('Выберите дверь');
    else if(inside&&Math.abs(x)+2*Math.abs(y)>451||Math.hypot(x,y*1.35)>355)notice('Выберите точку ближе к дороге');
    else walkTo([x,y],save);
  }
}
screen.onpointercancel=release;screen.onpointerup=release;screen.onlostpointercapture=release;
screen.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0012),e.clientX,e.clientY)};
$('mapView').onkeydown=e=>{if(e.key==='Enter'&&e.target.closest('[data-k]'))inspectPlace(+e.target.closest('[data-k]').dataset.k)};
const strip=$('strip');let swipe=null,skipTap=false;
strip.onpointerdown=e=>{
  swipe=e.clientX;skipTap=false;strip.setPointerCapture(e.pointerId);
};
strip.onpointerup=e=>{
  if(swipe!==null && Math.abs(e.clientX-swipe)>30){
    $('hud').classList.toggle('wide',e.clientX>swipe);skipTap=true;
  }
  swipe=null;
};
strip.onpointercancel=()=>{swipe=null};
strip.onclick=e=>{if(!skipTap||!e.detail)read();skipTap=false};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.open&&!reader.open&&onMap)toggleMap();
});
for(const d of [panel,reader]) d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
});
window.addEventListener('resize',resize);
resize();
const params=new URLSearchParams(location.search);
const start=Number(params.get('p')||params.get('preview'));
if(home.has(start))resetTrial(start,places.get(+params.get('at'))?.ids.includes(start)?+params.get('at'):home.get(start),Number(params.get('step'))-1,Number(params.get('from')));
else render();
if(params.get('map')==='1')toggleMap();
