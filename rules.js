'use strict';

const places = new Map(atlas.locs.map(l => [l.k, l]));
const home = new Map();
for (const l of atlas.locs) {
  for (const n of l.ids) if (n !== 122 || l.k === 319) home.set(n, l.k);
}
const pathsFrom = new Map();
for (const [from,to,start,end,label,kind,required] of atlas.actions) {
  if (!pathsFrom.has(from)) pathsFrom.set(from, []);
  pathsFrom.get(from).push({from,to,start,end,label,kind,required});
}
const provisions = {Яблоко:1, Апельсин:1, Банан:2, Мандарин:2, Молоко:3, Ананас:3, Вино:3, Еда:2, Рыба:2};
const shop = {Яблоко:1, Мандарин:2, Апельсин:1, Банан:2, Молоко:2,
  'Полфляги воды':2, 'Полная фляга':4, 'Рюкзак на 9 мест':8};
const merchandise = {
  176:shop, 477:Object.fromEntries(Object.keys(shop).map(n=>[n,0])), 209:{Рыба:1},
  448:{Ананас:2, Банан:2, 'Кусочек дерева':1, 'Фигурный ключ':2, Попона:5,
    'Кусок металла':3, 'Золотая устрица':8, 'Серебряный браслет':4}
};
const hints = {
  'Подсказка раненого':[11], 'Тайна зеркал':[144,495], 'Пароль замка':[95],
  'Дружба Пегаса':[297], 'Послание беглецов':[520], 'Секрет дверцы':[464],
  'Знакомство с Гиеной':[503], 'Пароль привратника':[582],
  'Секрет пера':[267], 'Маг побеждён':[169], 'Принцесса проснулась':[589]
};
const loot = {
  8:['Бронзовый свисток'],22:['Белая стрела'],34:['Зеркальце','Золотой свисток'],
  66:['Перо аиста'],67:['Коготь дракона'],84:['Бляха с золотым орлом'],
  108:['Золотой амулет'],126:['Зелёные латы','Меч рыцаря'],135:['Свеча'],156:['Волшебный пояс'],
  187:['Светильник','Серебряное кольцо'],189:['Бриллиант','Золотой свисток'],
  196:['Перстень с рубином'],239:['Вино','Еда','Серебряный свисток'],246:['Пропуск'],
  258:['Перстень с изумрудом'],281:['Чётки'],284:['Золотое ожерелье'],296:['Духи'],
  318:['Универсальный ключ'],335:['Перо аиста','Бронзовый кувшин'],336:['Золотой апельсин'],
  349:['Гребень'],367:['Лисья шкура'],408:['Гребень'],414:['Зелёные латы','Павлинье перо'],
  436:['Павлинье перо'],453:['Перо аиста'],457:['Медвежий амулет'],464:['Оленья шкура'],
  471:['Чёрная стрела'],484:['Бронзовый свисток','Медный браслет'],
  496:['Подсвечник','Кнут','Верёвка'],498:['Щит'],520:['Зеркальце','Золотой свисток'],
  545:['Серебряный сосуд'],555:['Клубок'],573:['Свеча','Огниво','Белая стрела'],
  600:['Перстень с бриллиантом']
};
const goblinLoot=['Бронзовый свисток','Медный ключ'];
const battleLoot = {40:goblinLoot,290:goblinLoot,580:goblinLoot,192:['Бронзовый свисток'],
  356:['Золотое кольцо'],528:['Оберег'],563:['Серебряный свисток']};
// These transitions already express consent to take the object or complete a trade.
const awards=new Set([156,196,246,258,296,336,349,367,457,498,545,600]);
const coins = {187:10,189:1,335:7,414:7,477:10,484:3};
const battles = new Set(Object.keys(paragraphs).filter(n=>/Мастерство\s*\d+\s*Выносливость\s*\d+/i.test(paragraphs[n])).map(Number));
const win = {6:420,16:120,33:239,37:454,40:118,41:454,54:189,65:468,93:301,
  102:8,112:414,123:335,183:436,192:437,215:408,219:189,243:39,244:19,247:381,
  257:264,265:125,290:118,293:169,301:594,309:126,316:513,326:573,328:505,
  356:207,374:34,487:100,499:48,518:477,528:240,529:44,532:323,539:484,
  543:241,553:388,558:189,563:450,567:241,569:48,580:118,604:173};
const extraNeeds = {
  '257-565':'Пароль привратника','31-48':'Лисья шкура','245-100':'Лисья шкура','61-267':'Павлинье перо',
  '147-460':'Серебряный свисток','194-27':'Павлинье перо','194-270':'Серебряный браслет',
  '194-533':'Белая стрела','217-354':'Белая стрела','217-28':'Бриллиант',
  '217-142':'Серебряный свисток','142-443':'Серебряный свисток','225-144':'Оленья шкура',
  '227-63':'Медный ключ','227-150':'Кусок металла','227-473':'Фигурный ключ',
  '252-364':'Меч рыцаря','541-364':'Меч рыцаря','277-554':'Подсвечник',
  '277-78':'Павлинье перо','277-386':'Серебряный сосуд','277-429':'Золотое ожерелье',
  '283-387':'Зеркальце','283-69':'Бронзовый свисток','283-233':'Золотое кольцо',
  '301-170':'Оберег','301-606':'Серебряный сосуд','317-127':'Серебряное кольцо',
  '355-233':'Золотое кольцо','355-69':'Бронзовый свисток',
  '355-168':'Чётки','393-291':'Медный ключ','394-294':'Бронзовый свисток',
  '394-596':'Зеркальце','394-171':'Духи','422-317':'Серебряное кольцо',
  '427-583':'Золотой свисток','460-587':'Серебряный свисток','479-590':'Серебряный сосуд',
  '516-134':'Коготь дракона','516-42':'Бриллиант','516-161':'Гребень','516-488':'Перо аиста',
  '525-349':'Банан','536-363':'Оберег','536-479':'Серебряный сосуд','540-284':'Фигурный ключ',
  '551-92':'Зеркальце','551-296':'Гребень','551-490':'Оберег'
};
const spent = new Set(['194-27','227-150','394-596','516-134','551-92','142-443','194-270','194-533','217-28','225-144','275-475','277-554',
  '277-386','277-429','301-606','317-127','394-171','460-587','479-590','525-349','534-71',
  '534-362','551-296','516-488']);
const toll = {'351-574':3,'18-327':7,'23-327':7,'124-327':7,'354-327':7,'142-443':2,'186-456':2,
  '107-209':1,'107-376':2,'137-458':3,'137-369':6,'137-274':8,'255-79':1,
  '255-382':4,'255-495':6,'486-91':2,'613-246':10};
const spells = {Левитация:2,Огонь:1,Иллюзия:1,Сила:1,Слабость:1,Копия:1,Исцеление:1,Плавание:2};
const specialSpells = {'4-311':'Плавание','70-273':'Левитация','212-105':'Левитация',
  '212-5':'Плавание','311-115':'Плавание','37-451':'Огонь','447-62':'Исцеление',
  '598-501':'Левитация','375-311':'Плавание'};
const failure = {24:'Остаться на острове',65:'Не успеть за три раунда',97:'Не увернуться от валуна',
  206:'Остаться под опускающимся потолком',311:'Остаться у решётки',431:'Не успеть отскочить',
  598:'Сорваться в подземелье',599:'Остаться в заточении'};
const trialItems = [...new Set([...Object.values(loot).flat(),...Object.values(battleLoot).flat(),
  ...Object.keys(merchandise[448]),...Object.keys(provisions),...Object.values(extraNeeds)])].sort((a,b)=>a.localeCompare(b,'ru'));
function initial(id=1, place=home.get(id)) {
  const s={id, place, version:atlas.version, gold:15, water:2, capacity:7, hp:16, sword:'Меч', items:[], magic:{...spells},
    seen:[], log:[], links:[], claims:[], position:[0,48], captive:false, ended:'', outside:false};
  arrive(s,id,place);
  return s;
}
function has(s,name) {
  if (hints[name]) return hints[name].some(n=>s.seen.includes(n));
  if (s.captive) return false;
  if (name==='Светильник или свеча') return has(s,'Светильник') || has(s,'Свеча') && (has(s,'Огниво') || s.seen.includes(135));
  if (name==='Ключ или перстень') return has(s,'Универсальный ключ') || has(s,'Перстень с бриллиантом');
  return s.items.includes(name) || s.sword===name;
}
function sizeOf(item){return item==='Зелёные латы'?3:item==='Меч рыцаря'||item==='Щит'?0:1}
function used(s){return s.items.reduce((n,x)=>n+sizeOf(x),0)}
function removeOne(s,item) {
  const index=s.items.indexOf(item);
  if (index>=0) s.items.splice(index,1);
}
function credit(s,key,value) {
  if (s.claims.includes(key)) return;
  s.gold+=value;
  s.claims.push(key);
}
function arrive(s,id,place) {
  const before=currentSpace(s).key;
  s.origin=s.log.at(-1)?.[0]||0;s.phase=0;
  s.place=place;
  s.id=id;
  s.outside=false;
  if(currentSpace(s).key!==before || !s.log.length || s.log.at(-1)[1]!==place)s.position=[0,48];
  s.victory=false;
  s.ended='';
  s.log.push([id,place]);
  if(!s.seen.includes(id)) s.seen.push(id);
  if (coins[id]) credit(s,'gold'+id,coins[id]);
  if (id===307) s.water=2;
  if (id===155) {s.items=[];s.gold=0;s.capacity=0}
  if (place===68 && id!==135 || id===409) s.captive=true;
  if (id===135 || id===200) s.captive=false;
  if (id===568) {s.sword='Волшебный меч';removeOne(s,'Меч рыцаря')}
  if (id===209) heal(s,2);
  if (id===91) heal(s,4);
  if (id===411 || id===25) heal(s,6);
  if ([42,161,253,578].includes(id)) s.hp=Math.max(0,s.hp-2);
  if(id===402)s.hp=Math.max(0,s.hp-1);
  if(awards.has(id)){
    const item=offerings(s)[0];
    if(item&&used(s)+sizeOf(item)<=s.capacity)take(s,item);
  }
}
function heal(s,amount){s.hp=Math.min(20,s.hp+amount)}
function choices(s) {
  if (s.ended || pending(s)) return [];
  const options=[];
  for(const a of pathsFrom.get(s.id)||[]) {
    if (a.start!==s.place || s.outside && a.to!==106 || s.victory && a.to!==win[s.id]) continue;
    const key=a.from+'-'+a.to;
    const required=extraNeeds[key]||a.required;
    const price=toll[key]||0;
    const base={...a,key,price,required,consume:spent.has(key)};
    if (a.from===553) options.push({...base,required:'Зеркальце',consume:true,label:'Отвлечь гарпию зеркальцем'});
    if (a.from===89 && a.to===104) {
      const food=[...new Set(s.items.filter(x=>provisions[x]))];
      for(const item of food.length?food:['Еда']) options.push({...base,label:'Отдать еду · '+item,required:item,consume:true});
      continue;
    }
    let spell=specialSpells[key] || Object.keys(spells).find(x=>a.label===x || a.label.toLowerCase().startsWith(x.toLowerCase()+' '));
    if (a.label==='Заклятие плавания') spell='Плавание';
    if (a.from===24 || key==='425-614') {
      for (const magic of ['Плавание','Левитация']) options.push({...base,label:magic,spell:magic});
    } else if (['464-600','321-75','543-365'].includes(key)) {
      for (const magic of Object.keys(spells)) options.push({...base,label:a.label+' · '+magic,spell:magic});
    } else options.push({...base,spell});
  }
  if(failure[s.id]) options.push({from:s.id,start:s.place,end:s.place,kind:'на месте',label:failure[s.id],fail:true});
  return options;
}
function blocked(s,a) {
  if(pending(s))return pending(s);
  if(s.ended || s.id!==a.from || s.place!==a.start) return 'Событие завершено';
  if(a.fail) return '';
  if (a.key==='578-411' && s.seen.includes(411) || a.key==='411-578' && s.seen.includes(578)) return 'Уже попробовано';
  if(a.key==='302-11' && (s.captive||!s.water)) return 'Фляга пуста';
  if(a.price && (s.captive || s.gold<a.price)) return 'Нужно монет · '+a.price;
  if(a.required && !has(s,a.required)) return a.required;
  if(awards.has(a.to)){
    const item=loot[a.to][0];
    const freed=a.consume?sizeOf(a.required):0;
    if(s.claims.includes(a.to+'-'+item))return 'Уже получено';
    if(used(s)+sizeOf(item)-freed>s.capacity)return 'Нет места в рюкзаке';
  }
  if(a.key==='277-78' && !s.seen.includes(267)) return 'Секрет пера · §267';
  if(a.spell && !s.magic[a.spell]) return 'Заклятие · '+a.spell;
  if(a.key==='169-617' && !s.seen.includes(589)) return 'Принцесса спит';
  if([324,475].includes(s.id) && (a.to===617)!==s.seen.includes(169)) return s.seen.includes(169)?'Маг уже побеждён':'Маг ещё жив';
  if(s.id===612 && [196,258].includes(a.to) && s.seen.some(n=>n===196 || n===258)) return 'Перстень уже выбран';
  if(a.key==='422-133' && has(s,'Серебряное кольцо')) return 'Кольцо в рюкзаке';
  if(a.key==='47-187' && s.seen.includes(187)) return 'Тайник уже открыт';
  return '';
}
function applyChoice(s,a) {
  const reason=blocked(s,a);
  if (reason) throw Error(reason);
  if (a.fail){s.ended=a.label;return}
  if (a.price) s.gold-=a.price;
  if (a.spell) s.magic[a.spell]--;
  if (a.consume) removeOne(s,a.required);
  if (a.key==='302-11') s.water=0;
  if (a.key==='6-420') credit(s,'wood',1);
  if (a.from===383) removeOne(s,'Клубок');
  if (a.key==='51-21' && s.seen.includes(81) || a.key==='400-514' && s.seen.includes(430)) removeOne(s,'Клубок');
  if(a.start!==a.end) s.links.push([a.start,a.end,a.from,a.to]);
  arrive(s,a.to,a.end);
}
function offerings(s){
  if (s.captive||s.ended||s.outside||s.phase>0) return [];
  return ((s.victory?battleLoot:loot)[s.id]||[]).filter(item=>s.id===471||!s.claims.includes(s.id+'-'+item));
}
function take(s,item) {
  if (!offerings(s).includes(item)) throw Error('Предмет уже взят или недоступен');
  if (used(s)+sizeOf(item)>s.capacity) throw Error('Нет места в рюкзаке');
  if (s.id!==471) s.claims.push(s.id+'-'+item);
  s.items.push(item);
}
function canBuy(s,item,eat=false) {
  const price=merchandise[s.id]?.[item];
  if (price===undefined||s.ended||s.captive||s.outside) return 'Торговля недоступна';
  if (s.gold<price) return 'Не хватает монет';
  if (s.id===477 && s.claims.includes('товар-'+item)) return 'Уже взято';
  if (item==='Рюкзак на 9 мест') return s.capacity===9?'Уже куплен':'';
  if (item.endsWith('воды')||item.endsWith('фляга')) return s.water>=2?'Фляга полна':'';
  if (eat||item==='Молоко'||item==='Рыба') return '';
  return used(s)>=s.capacity?'Нет места':'';
}
function purchase(s,item,eat=false) {
  const reason=canBuy(s,item,eat);
  if (reason) throw Error(reason);
  s.gold-=merchandise[s.id][item];
  if([176,477].includes(s.id)&&!s.claims.includes('товар-'+item)) s.claims.push('товар-'+item);
  if (item==='Рюкзак на 9 мест') s.capacity=9;
  else if (item==='Полфляги воды') s.water++;
  else if (item==='Полная фляга') s.water=2;
  else if (eat||item==='Молоко'||item==='Рыба') heal(s,provisions[item]);
  else s.items.push(item);
}

// The phase is stored in the save. Origin distinguishes the two sides of §547.
function currentSpace(s){
  if(s.outside)return {title:'У лавки · §19',kind:'outside',key:'shopDoor'};
  const l=places.get(s.place);
  return setting(atlas,s.id,s.phase||0,s.origin)||{title:l.n,kind:l.p==='surface'?'outside':'room',key:'at'+l.k};
}
function pending(s){return !s.ended&&atlas.steps[s.id]?.[s.phase||0]}
function nextScene(s){
  if(!pending(s))throw Error('Этап уже завершён');
  s.phase=(s.phase||0)+1;
  s.position=[0,48];
}
function sameScene(s,a){
  return a.start===a.end && currentSpace(s).key===currentSpace({id:a.to,place:a.end,origin:s.id}).key;
}
function migrateScene(s){
  if(!home.has(s.id)||!s.log?.length||!s.magic||!s.claims||!s.items)return null;
  const anchor=(n,k)=>places.get(k)?.ids.includes(n)?k:home.get(n);
  const old=s.place;
  s.place=anchor(s.id,old);
  s.phase=atlas.scenes[s.id]?.[s.phase]?s.phase:0;
  s.origin=s.origin??s.log.at(-1)?.[3]??s.log.at(-2)?.[0]??0;
  if(s.version!==atlas.version){
    s.position=[0,48];
    s.log=s.log.map(([n,k,...rest])=>[n,anchor(n,k),...rest]);
    s.links=s.links.map(([u,v,n,t])=>[anchor(n,u),anchor(t,v),n,t]).filter(([u,v])=>u!==v);
    s.version=atlas.version;
  }
  return s;
}
