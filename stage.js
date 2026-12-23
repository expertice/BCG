'use strict';

// Ground coordinates are projected at 2:1, verticals are measured in screen units.
const $=id=>document.getElementById(id);
const canvas=$('scene'), ctx=canvas.getContext('2d');
const view={x:0,y:0,z:1};
let width=0,height=0,sceneScale=1,ports=[],walk=null,art=null;
let g=ctx;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function randomSeries(seed) {
  let n=seed+73;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
}
function at(x,y,scale,draw){
  g.save();g.translate(x,y);g.scale(scale,scale);draw();g.restore();
}
function poly(points,fill,stroke,line=1){
  g.beginPath();
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=fill;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}
}
function oval(x,y,w,h,fill){
  g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
}
function line(points,c,w=1){
  g.beginPath();for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function block(x,y,w,d,h,colors){
  const u=w/2,v=d/2;
  poly([x-u,y,x,y+v,x,y+v-h,x-u,y-h],colors[1]);
  poly([x,y+v,x+u,y,x+u,y-h,x,y+v-h],colors[2]);
  poly([x-u,y-h,x,y-v-h,x+u,y-h,x,y+v-h],colors[0]);
}
const bark=['#deb371','#996141','#533f30'],stone=['#bbc0ac','#808b80','#586969'];
function crown(x,y,w,h,palette){
  const [light,mid,dark,tip]=palette;
  poly([x-w,y,x,y-h,x+w,y,x+w*.44,y+w*.28,x-w*.4,y+w*.3],mid);
  poly([x-w,y,x,y-h,x-w*.34,y+w*.22],light);
  poly([x,y-h,x+w,y,x+w*.44,y+w*.28],dark);
  poly([x-w*.44,y+w*.28,x+w*.44,y+w*.28,x+w*.1,y+w*.46],tip);
}
const pines=[['#6da467','#427557','#255c49','#214f40'],['#9aba63','#679653','#3e784d','#386947'],
 ['#4f956b','#34785b','#1f594a','#225440'],['#baca69','#8baa52','#567e46','#537445']];
function tree(x,y,z,index){
  at(x,y,z,()=>{
    block(0,0,15,8,35,bark);
    const colors=pines[index];
    crown(0,-29,41,61,colors);crown(0,-55,34,59,colors);crown(0,-80,24,55,colors);
    poly([-5,-112,0,-135,6,-114],colors[0]);
  });
}
function rock(x,y,z){
  at(x,y,z,()=>{
    poly([-17,0,-11,-11,2,-15,14,-9,17,0,9,5,-8,6],'#697760');
    poly([-17,0,-11,-11,2,-15,6,-5,-5,2],'#aab191');
    poly([-11,-11,2,-15,14,-9,5,-5],'#d2d1af');
    poly([5,-5,14,-9,17,0,9,5],'#526353');
  });
}
function oak(x,y,z,birch=false){
  at(x,y,z,()=>{
    block(0,0,28,14,100,birch?['#fff1c8','#f4e3b8','#beab85']:bark);
    if(birch)for(let k=0;k<6;k++)line([-11,-9-k*14,0,-4-k*14],'#564c3e',3);
    line([-4,-54,-35,-100],'#75513a',10);line([3,-69,43,-108],'#563d2a',11);
    for(let [a,b,r] of [[-45,-95,46],[42,-108,49],[2,-132,59]]){
      const palette=birch?['#f5d875','#c7b74a','#927f35']:['#b5cb60','#80a94d','#467741'];
      at(a,b,r,()=>{
        poly([-1,0,-.7,-.72,.05,-1,.88,-.62,1,.1,.56,.58,-.52,.62],palette[1]);
        poly([-1,0,-.7,-.72,.05,-1,.88,-.62,0,-.26],palette[0]);
        poly([0,-.26,.88,-.62,1,.1,.56,.58,-.52,.62],palette[2]);
      });
    }
  });
}
function building(x,y,z,style){
  at(x,y,z,()=>{
    oval(18,3,111,40,'#20382950');
    const cabin=style==='cabinDoor';
    if(cabin)g.transform(1,.05,.083,.9,0,0);
    if(cabin||style==='postDoor'){
      for(let i=0;i<8;i++)block(0,-i*9,163,81,8,['#b68b53','#99623f','#64422f']);
    }else block(0,0,162,81,69,style==='garden'?['#e3cdab','#fff6da','#daceab']:['#b18157','#e7c084','#b38253']);
    block(44,-29,22,11,117,stone);
    poly([-93,-66,-44,-144,47,-99,0,-20],cabin?'#7b6642':'#bf5931');
    poly([-93,-66,-44,-144,-44,-98],'#f4af62');
    poly([0,-20,47,-99,93,-66],'#643e2a');
    poly([12,-32,47,-84,82,-66],'#d6a168');
    poly([-44,-144,47,-99,93,-66,1,-111],'#83422c');
    for(let i=1;i<6;i++)line([-93+i*15,-66+i*7.5,-44+i*15,-144+i*7.5],cabin?'#544635':'#8a412f',2);
    poly([-52,15,-52,-31,-26,-18,-26,28],'#563621');
    oval(-32,4,2,2,'#fecb64');
    for(let a of [20,58]){
      poly([a,13-a/2,a,-8-a/2,a+15,-16-a/2,a+15,5-a/2],'#ffe18b','#754b32',3);
    }
    block(-49,31,44,22,6,stone);
  });
}
function person(x,y,z,coat='#b23f2d',hero=false,step=0){
  at(x,y,z,()=>{
    oval(3,2,18,6,'#27342569');
    if(hero){
      g.strokeStyle='#ffedab';g.lineWidth=2;g.beginPath();g.ellipse(0,1,20,10,0,0,Math.PI*2);g.stroke();
    }
    block(-6,step*2,9,6,14,bark);block(6,-step*2,9,6,14,bark);
    g.translate(0,-Math.abs(step)*2);
    if(hero)line([13,-3,6,-42],'#cad9d0',3);
    poly([-9,-37,9,-38,17,-8,-2,-5,-20,-12],coat,'#4e392d',1);
    poly([-9,-37,-20,-12,-12,-10,-3,-35],'#ffb15677');
    poly([8,-38,17,-8,4,-6,2,-34],'#111f264a');
    oval(0,-45,15,15,hero?'#c8582d':'#593b2d');
    poly([-15,-46,-6,-59,6,-60,14,-50,0,-47],hero?'#e77b38':'#a66a42');
    if(hero){
      block(-4,-21,23,12,10,['#ffd17f','#965031','#733d28']);
      poly([-15,-32,-5,-29,6,-31,5,-24,-5,-22,-15,-26],'#d1914a');
      oval(-5,-24,1.8,2,'#fee2a1');
      line([-15,-29,-23,-36],'#f8e6ac',2);
    }else{
      oval(0,-43,12,10,'#e6b278');oval(-5,-44,1.5,2,'#2b2420');oval(5,-44,1.5,2,'#2b2420');
    }
  });
}
function chest(x,y){
  at(x,y,1,()=>{
    block(0,0,43,22,17,bark);block(0,-17,46,23,7,['#e9ad53','#bb7436','#7c492a']);
    line([-11,-18,-11,4],'#543c27',3);line([11,-18,11,4],'#543c27',3);
    oval(-3,-8,3,3,'#ffe294');
  });
}
// Парадный двор на южной стороне леса. Он общий для двух финалов.
function palaceCourt(id){
  const ivory=['#fff2cd','#eac988','#c38e59'], gold=['#ffe29b','#e6ac50','#ae6b30'];
  const roof=['#79c3b4','#398886','#245663','#204a4b'];
  const hedge=['#99b863','#558654','#346146'];
  for(let i=-13;i<=13;i++)for(let j=-13;j<=13;j++){
    const x=(i-j)*35,y=(i+j)*17.5;
    const c=Math.abs(i)<2||Math.abs(j)<2||Math.abs(i)+Math.abs(j)<7;
    block(x,y,70.3,35.3,2,[c?((i+j)%2?'#e7d2a3':'#f4dfb1'):((i+j)%2?'#91b866':'#9bbc6c'),'#98895d','#757c52']);
  }
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=s*(115+i*39),y=100+i*19;
      block(x,y,74,37,18,hedge);
      if(i%2===0){block(x,y-20,34,17,14,ivory);oval(x,y-43,13,16,'#3f704b');oval(x-3,y-47,10,12,'#72a652')}
    }
    for(let i=0;i<7;i++)tree(s*(242+i*52),-87+i*26,1.14,1);
    const x=181*s;
    block(x,35,104,52,16,ivory);
    poly([x-43,18,x,-4,x+43,18,x,39],'#67b6b7');
    block(x,19,17,9,29,gold);oval(x,-12,14,6,'#ffe5ab');
    for(let d of [-1,1])line([x,-14,x+d*7,-24,x+d*17,-20,x+d*26,13],'#c6f4ea',2.2);
  }
  const tower=(x,y,w,h,flag)=>{
    block(x,y,w,w*.5,h,ivory);
    block(x,y-h+5,w*1.1,w*.54,9,gold);
    crown(x,y-h-4,w*.61,w*.91,roof);
    for(let s of [-1,1]){
      const u=x+s*w*.24;
      line([u,y-h+19,u,y-h+35],'#664632',6);
      line([u,y-h+20,u,y-h+31],'#6cabb1',3);
    }
    const v=y-h-4-w*.91;oval(x,v,3,3,'#ffde75');
    if(flag){line([x,v,x,v-27],'#74522c',2);poly([x,v-26,x+28,v-21,x+20,v-16,x+28,v-10,x,v-14],'#c54f36')}
  };
  oval(20,-73,188,54,'#684d362e');
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      let x=side*(30+i*32),y=-114+i*16;
      block(x,y,75,38,77,ivory);block(x,y-67,76,38,8,gold);
      crown(x,y-77,41,38,roof);
      for(let j=0;j<2;j++)line([x-side*12,y-44+27*j,x-side*12,y-31+27*j],'#635241',5);
    }
    tower(137*side,-58,62,99,true);
  }
  tower(0,-95,99,108,true);
  for(let i=0;i<5;i++)block(0,-43-5*i,114-i*8,49-i*4,4+i*4,ivory);
  block(0,-83,85,42,71,ivory);
  crown(0,-154,46,31,roof);
  poly([-18,-73,-18,-113,0,-129,18,-113,18,-73,0,-64],'#70452e','#bd8138',3);
  line([0,-66,0,-127],'#e8c175',2);
  for(let x of [-5,5])oval(x,-89,1.9,2,'#efca72');
  for(let x of [-30,30]){block(x,-72,10,5,62,ivory);block(x,-134,14,7,5,gold)}
  if(id===617){
    person(68,19,1.05,'#73649c');
    poly([57,-35,55,-46,62,-40,68,-49,74,-40,81,-46,79,-35],'#ffdc72','#985934',1);
  }else if(id===609){
    at(-81,18,.95,()=>{
      for(let x of [-22,-12,16,26])block(x,0,8,4,36,ivory);
      block(0,-30,65,33,26,['#fff8e4','#faf2d7','#d6ccc5']);
      poly([17,-39,18,-77,28,-85,47,-70,48,-61,32,-62,32,-40],'#fffae5','#a6886b',1.5);
      oval(31,-75,2,2,'#372e2a');
      for(let i=0;i<4;i++)poly([12-i*6,-40,-48-i*4,-89+i*12,-28-i*3,-54+i*5,-3,-35],'#fff8e5','#b4c8bd',1.4);
    });
  }
}
function gate(x,y){
  at(x,y,1,()=>{
    for(const a of [-45,45]){
      block(a,0,53,26,95,stone);
      for(const b of [-14,0,14])block(a+b,-94+Math.abs(b)*-.32,13,7,13,stone);
    }
    block(0,-51,72,36,26,stone);
    for(let i=-16;i<=16;i+=8)line([i,-55,i,-3],'#503c30',4);
  });
}
function road(points,w,off=0){
  g.beginPath();g.moveTo(points[0]+off,points[1]);
  g.bezierCurveTo(points[2]+off,points[3],points[4]+off,points[5],points[6]+off,points[7]);
  g.lineWidth=w;g.stroke();
}
function bezier(p,t){
  let s=1-t;
  return [0,1].map(i=>p[i]*s*s*s+3*p[i+2]*s*s*t+3*p[i+4]*s*t*t+p[i+6]*t*t*t);
}
function spread(n){
  if(n===1)return [[0,-75]];
  if(n===2)return [[-132,-75],[132,-75]];
  if(n===3)return [[-156,-44],[0,-143],[156,-44]];
  if(n===4)return [[-168,-30],[-78,-138],[78,-138],[168,-30]];
  return [[-179,27],[-130,-96],[0,-169],[130,-96],[179,27]];
}
function passageOrder(p){
  if(!p.a)return 0;
  let a=p.a;
  if(/налево|лев[аоу]|левую|широкую/i.test(a.label))return -2;
  if(/направо|прав[оау]|правую|узкую тропу/i.test(a.label))return 2;
  if(/прямо/i.test(a.label))return 0;
  return Math.sign(places.get(a.end).x-places.get(a.start).x);
}
function getPorts(){
  const actions=choices(state), switches=[];
  const place=state.place, id=state.id;
  const scene=currentSpace(state).key;
  const act=(to,x,y,label)=>{const a=actions.find(a=>a.to===to);return {a,label:label||a?.label,point:[x,y]}};
  if(pending(state)){
    if(offerings(state).length)switches.push({point:[-65,-84],talk:true,label:'Находки'});
    switches.push({point:scene==='garden'?[-147,-68]:scene==='tavern'?[138,-91]:[123,-25],step:true,label:pending(state)});
    return switches;
  }
  if(!state.ended&&actions.length){
    if(scene==='cabinDoor')return [act(id===373?121:55,-133,-70,'Пройти мимо'),act(221,80,-28,'Войти в хижину')];
    if(scene==='postDoor')return [act(33,80,-28)];
    if(scene==='garden')return id===51?[act(400,-138,-66),act(81,0,-137),act(21,80,-8,'Войти в дом')]:
      [act(334,-143,-67,'За дом'),act(21,79,-23,'Войти в дом'),act(180,164,58,'Направо в лес')];
    if(scene==='postRoad')return [act(64,-135,-75,'По дороге'),act(531,135,-75,'На тропинку')];
    if(scene==='shore')return [act(332,-135,-18,'В лес'),act(561,112,-122,'На лодке')];
    if(id===463)return [act(308,-127,-65,'К зданию'),act(158,80,-28)];
    if(id===220)return [act(416,-127,-65,'К зданию'),act(548,80,-28)];
    if(id===548)return [act(297,-85,-100),act(416,124,-27,'Во двор')];
    if(id===273)return [act(483,142,-114),act(566,142,-13),act(39,142,88)];
    if(id===138)return [act(39,-117,-21,'В зал'),act(243,83,-129,'Войти')];
    if(id===393)return [act(595,-145,-49,'Налево'),act(291,20,-121,'Медный ключ'),act(337,135,25,'Назад')];
    if(id===547){
      const lockX=scene==='hallLock'?-104:104;
      return [act(501,-lockX,-127,'Другая дверь'),act(507,lockX,-127,'Открыть замок')];
    }
    if(id===489||scene==='landing')return [act(489===id?547:489,-104,-127,'Левая дверь'),act(489===id?501:285,104,-127,'Правая дверь')];
    if(id===152)return [act(275,-122,-58,'Слева'),act(472,122,-58,'Справа')];
    if(id===150)return [act(269,-114,-69,'В глубь хода'),act(416,118,-41,'Наверх')];
    if(id===158)return [{point:[-42,-126],talk:true,label:'Пленники'}];
    if(id===260)return [act(4,-155,-30,'К реке'),act(416,0,-125,'К зданию'),act(116,151,-30,'К домику')];
    if(scene==='talkHouse'||scene==='elder'){
      const point=scene==='elder'?[-78,-109]:[76,-84];
      switches.push({point,talk:true,label:scene==='elder'?'Старик':id===333?'Заговорить':'Домик'});
      const out=actions.find(a=>a.start!==a.end);
      if(out)switches.push(act(out.to,scene==='elder'?130:-126,-34,'Идти дальше'));
      return switches;
    }
  }
  const insideShop=place===19 && id!==19 && !state.outside;
  if(state.outside)return [{point:[0,-80],label:'К развилке',a:actions.find(a=>a.to===106)}];
  if(!actions.length)return [{point:place===617?[0,-39]:[0,-90],label:finalLabel(),talk:true}];
  if(place===19 && id===19)return [
    {point:[-134,-80],a:actions.find(a=>a.to===185),label:'Мимо лавки'},
    {point:[118,-35],a:actions.find(a=>a.to===176),label:'В лавку'}
  ];
  if(insideShop){
    const exit=actions.find(a=>a.to===106);
    if(!exit||actions.length>1)switches.push({point:[-66,-105],label:merchandise[id]?'Товары и беседа':'Торговец',talk:true});
    if(exit)switches.push({point:[124,0],label:'Выйти',a:exit});
    return switches;
  }
  if(id===263)return [{point:[-130,-74],label:'Идти мимо',a:actions.find(a=>a.to===19)},
    {point:[98,-12],label:'Подняться',a:actions.find(a=>a.to===54)}];
  if(id===534){
    const ordered=[603,362,282,71,478];
    return ordered.map((to,i)=>({point:spread(5)[i],a:actions.find(a=>a.to===to),
      label:['Левая','Орёл','Средняя','Стрела','Правая'][i]}));
  }
  const face=battles.has(id)||merchandise[id]||offerings(state).length||[302,110,184,107,82,89,44,525,247,553,61,319,190,122,447,95,149,67,520,277,255,194].includes(id);
  const local=actions.filter(a=>a.start===a.end||a.required||a.spell||a.fail);
  if(face||local.length>1||actions.length>4){
    let label=state.victory?'После боя':battles.has(id)?'Бой':merchandise[id]?'Торговля':offerings(state).length?'Находки':atlas.dialog.includes(id)?'Беседа':'Действия';
    if(id===110) label='Раненый';
    if(id===107) label='Водяной';
    if(id===319||id===190) label='У ворот';
    if(id===122) label='Пройти';
    switches.push({point:offerings(state).length?[18,-91]:[-66,-105],label,talk:true});
    if(!battles.has(id)){
      const path=actions.find(a=>a.start!==a.end&&!a.required&&!a.spell&&/уйти|мимо|дальше|пройти|дорог|покинуть|вернуть/i.test(a.label));
      if(path)switches.push({point:[130,-93],label:path.label,a:path});
    }
    return switches;
  }
  const sorted=actions.map(a=>({a,label:a.label})).sort((a,b)=>passageOrder(a)-passageOrder(b));
  const points=spread(sorted.length);
  sorted.forEach((p,i)=>{p.point=points[i]});
  return sorted;
}
function onPier(x,y){
  // Test in the same projected coordinates as the timber platform and both bridges.
  if(Math.abs(x-17)+2*Math.abs(y+13)<140)return true;
  for(let i=8;i>=-5;i--)if(Math.abs(x-i*21)+2*Math.abs(y+i*10+32)<48)return true;
  for(let i=0;i<8;i++)if(Math.abs(x-i*24+8)+2*Math.abs(y-i*12-69)<44)return true;
  return false;
}
function inTavern(s){return currentSpace(s).key==='tavern'}
function indoors(s){return !['air','outside'].includes(currentSpace(s).kind)}
function door(x,y,locked=false,open=false){
  at(x,y,1,()=>{
    block(0,0,73,36,73,stone);
    poly([-22,5,-22,-48,0,-62,22,-48,22,5,0,14],open?'#17252b':'#70442e','#403429',3);
    if(!open){
      for(const q of [-14,-6,3,12])line([q,-46,q,3],'#956540',2);
      line([-20,-30,20,-30],'#383635',5);oval(13,-18,2,2,'#fecf70');
    }
    if(locked){
      oval(0,-26,9,10,'#edc576');oval(0,-26,5,6,'#563d29');
      block(0,-10,26,10,14,['#f9d175','#ecaa44','#c3892f']);oval(0,-14,2,3,'#57412a');
    }
  });
}
function pegasus(){
  at(-63,-14,1.05,()=>{
    oval(0,0,71,16,'#20302866');
    for(let x of [-35,-22,13,28]){line([x,-32,x+4,-17,x+1,-2],'#262b36',8);line([x,-2,x+7,-2],'#ad9164',5)}
    poly([-42,-43,-63,-41,-81,-7,-61,-19,-43,-32],'#202430');
    oval(-7,-41,45,21,'#2d3340');
    poly([5,-36,23,-81,38,-80,48,-57,30,-36],'#242838');
    poly([16,-72,23,-91,28,-80,36,-91,43,-74,64,-57,53,-48,36,-56],'#393e4d');
    oval(42,-69,3,3,'#ffd680');line([51,-62,45,-54],'#c7ae70',3);
    for(let i=0;i<5;i++)poly([9,-47,-30-i*10,-117+i*14,-19-i*8,-83+i*11,-7,-38],i%2?'#434c60':'#66718a','#262d3d',2);
    line([-38,-78,-8,-57,5,-46],'#9fa9bc',2);
  });
}
function bear(x,y,z){
  at(x,y,z,()=>{
    oval(0,0,43,12,'#201e1966');
    block(0,0,67,32,31,['#815339','#70422c','#512f26']);
    for(let x of [-21,18])oval(x,-2,11,8,'#472d22');
    for(let x of [-19,19])oval(x,-56,9,10,'#523125');
    oval(0,-40,26,24,'#8e5c37');
    for(let x of [-11,11])oval(x,-42,3,3,'#211d1c');
    oval(0,-31,12,9,'#d7a672');oval(0,-35,6,4,'#35231e');
  });
}
function scenery(key,id,rnd){
  
  const oldMan=(x,y)=>{person(x,y,.95,'#596478');poly([x-11,y-39,x+10,y-39,x+3,y-17,x-8,y-28],'#eee5c7')};
  const guard=(x,y)=>{person(x,y,1.05,'#843b30');oval(x,y-44,13,11,'#899348');for(let d of [-1,1]){poly([x+8*d,y-46,x+22*d,y-54,x+10*d,y-38],'#899348');oval(x+5*d,y-45,2,2,'#271d1a')}};
  const lamp=(x,y)=>{block(x,y,10,6,27,['#fce8a9','#dfc482','#bb985e']);oval(x,y-32,3,6,'#ffd56a')};
  if(key==='facade'){
    g.fillStyle='#77999d';g.fillRect(-800,-540,1600,1080);
    for(let i=0;i<260;i++)oval(rnd()*1600-800,rnd()*1080-540,64,16,'#e1e9d51c');
    for(let i=-16;i<=17;i++)for(let j=-9;j<=9;j++){
      const x=38+j*68+(i%2)*34,y=i*31+x*.25;
      if(x<-79)continue;
      poly([x,y,x+67,y+17,x+67,y+47,x,y+30],['#555963','#595f65','#60676a'][Math.floor(rnd()*3)],'#484e53');
    }
    for(const y of [-111,-10,91]){
      poly([4,y+4,4,y-42,20,y-61,43,y-62,63,y-36,63,y+19],'#142d36','#a7aaa0',6);
      poly([8,y+5,9,y-27,24,y-37,46,y-32,60,y-15,60,y+16],'#e9b564');
      poly([-8,y+8,4,y,69,y+16,57,y+25],'#d2d3bb');line([-8,y+10,57,y+27,69,y+19],'#474e53',4);
    }
    return;
  }
  if(key==='shore'||key==='swamp'){
    const bog=key==='swamp';
    g.fillStyle=bog?'#546441':'#498d95';g.fillRect(-800,-540,1600,1080);
    for(let j=0;j<1250;j++){
      const x=rnd()*1600-800,y=rnd()*1080-540;
      line([x-12,y,x,y-2,x+12,y],bog?'#859260':'#9ed0c4',1.8);
      if(bog&&j%5===0)oval(x,y,16,6,'#343f32');
    }
    if(bog){
      for(let j=0;j<110;j++){const x=rnd()*690-345,y=rnd()*490-245;if(Math.abs(x)<60)continue;line([x,y,x-5,y-37,x,y,x+4,y-21],'#abac68',3)}
      oval(0,24,80,28,'#363e2c');oval(0,23,68,22,'#697044');
    }else{
      poly([-800,94,800,-194,800,540,-800,540],'#d5bb77');
      poly([-800,132,800,-156,800,540,-800,540],'#87a657');
      
      g.strokeStyle='#e3c285';road([-5,5,-135,27,-273,53,-800,510],53);
      for(const x of [-246,-302,217,264,370])tree(x,111-.18*x,1.12,1);
      line([28,-25,67,-91],'#76502c',4);block(28,-18,13,7,23,bark);
      at(96,-92,1,()=>{
        poly([-67,2,-27,-24,36,-22,71,-1,18,19,-28,19],'#794e33');
        poly([-67,-8,-27,-34,36,-32,71,-11,18,9,-28,9],'#966039','#f3c683',5);
        for(let x of [-26,13])line([x,-29,x+9,4],'#dbac6e',8);
        line([-44,9,41,-45],'#5d4031',4);
      });
    }
    return;
  }
  if(key==='den'){
    g.fillStyle='#332f29';g.fillRect(-800,-540,1600,1080);
    oval(0,0,338,190,'#78553a');
    for(let j=0;j<360;j++){const x=rnd()*540-270,y=rnd()*300-150;line([x,y,x+10,y-4],'#cf995041',2)}
    for(let j=0;j<42;j++){const t=2*Math.PI*j/42;rock(318*Math.cos(t),197*Math.sin(t),1.3+rnd()*1.7)}
    oval(43,-165,62,20,'#b5cb83');poly([-19,-165,104,-165,213,66,33,119],'#f4d78124');
    bear(-70,-18,1.25);bear(0,-65,.62);
    if([62,156,367,457].includes(id)){
      if(id!==367)poly([35,1,43,-33,80,-36,115,-64,108,-32,143,-27,115,-8,115,22,79,9],'#db7d36','#f5cd91',3);
      if(id!==156)line([63,-20,98,-2],'#693b24',8);
      if(id!==457){oval(99,-24,10,8,'#efc85e');oval(99,-24,6,5,'#527c69')}
    }
    return;
  }
  if(['cabinDoor','garden','watchDoor','postDoor','stableDoor','elder'].includes(key)){
    if(key==='garden'){
      for(const x of [-172,-137,-102,-67,190,224]){block(x,4,34,17,18,['#a5c950','#668543','#3f683b']);oval(x,-16,4,4,'#e55b36')}
      for(const x of [-195,226])oak(x,-64,.9);
      if(id===456)person(-58,-10,1,'#335665');
    }
    building(117,-48,key==='cabinDoor'?.86:1,key);
    if(key==='elder'){block(-85,-28,96,44,13,bark);oldMan(-76,-35)}
    if(key==='watchDoor'){
      if(id===463){line([54,-24,87,-23],'#bbc4bb',5);oval(69,-16,19,7,'#67392c')}
      else {guard(60,-14);if(id===539)guard(-67,-48)}
    }
  }
  if(key==='talkHouse'){
    if(offerings(state).includes('Коготь дракона'))poly([25,24,46,16,39,26,27,29],'#ffe8ae','#774822',1.5);
    at(75,-18,.41,()=>building(0,0,1,'talkHouse'));
    for(const x of [70,84]){oval(x,-29,5,6,'#ffe8a8');oval(x-2,-29,2.4,3,'#38241b')}
    line([70,-17,77,-14,82,-18],'#3b2117',2);
  }
  if(key==='clearing')for(let i=0;i<14;i++){
    const t=i*.45,x=Math.cos(t)*(20+i*10),y=Math.sin(t)*(15+i*8);
    oval(x,y,6,4,'#6d5f30');for(let j=-1;j<2;j++)oval(x+j*5,y-6,1.8,2,'#6d5f30');
  }
  if(key==='yard'||key==='court'){
    for(let i=-9;i<10;i++)block(i*51,-174+Math.abs(i)*10,99,49,71,stone);
    if(key==='yard')building(-136,-11,.84,'stableDoor');
    else{g.strokeStyle='#519298';road([-800,91,-248,100,-173,-71,0,-97],69);
      building(169,-36,.63);block(0,-90,182,91,117,stone);gate(0,-66)}
  }
  if(key==='watch'||key==='guide'||key==='post'||key==='cabin'){
    if(key==='watch'&&id===158){guard(-75,-61);guard(2,-92);guard(87,-53)}
    if(key==='post'&&id===33){guard(-78,-34);guard(53,-79)}
    if(key==='guide'||key==='cabin')oldMan(-64,-30);
    if(key==='guide'&&id===456)chest(88,-84);
    if(key==='post'){
      block(45,-108,111,55,78,bark);
      poly([-5,-174,42,-150,42,-93,-5,-117],'#8aaba0','#efc367',3);
      block(20,-115,20,10,26,['#87ad59','#487044','#30543e']);
    }
    if(key==='watch'||key==='guide'){
      block(10,-35,118,59,25,bark);
      for(let x of [-14,12,34])block(x,-60,12,6,10,stone);
      if(id===484){
        if(offerings(state).includes('Бронзовый свисток'))line([-8,-50,5,-44],'#e49753',6);
        if(offerings(state).includes('Медный браслет')){oval(24,-50,9,5,'#954329');oval(24,-50,5,3,'#deb371')}
      }
    }
    if([239,456].includes(id))door(123,-30,false,true);
  }
  if(key==='stable'){
    for(let j=0;j<7;j++)block(-166+j*31,-79-j*9,53,26,52,bark);
    for(let j=0;j<3;j++)block(62+j*32,-86+j*14,58,29,25,['#efd083','#be8b44','#92642c']);
    pegasus();door(132,-32,false,true);
    if(id===297){oval(-19,-100,4,4,'#c44939');oval(-12,-100,4,4,'#c44939');poly([-23,-100,-8,-100,-15,-90],'#c44939')}
  }
  if(key==='threshold'||key==='lock'||key==='deadEnd'||key==='cryptLock'||key==='hallLock'||key==='landing'){
    if(key==='threshold'){
      for(let i=-3;i<=3;i++)if(i!==0)block(82+i*46,-66+23*i,88,44,119,stone);
      door(82,-66,false,true);line([40,-45,124,-4],'#f4cf90',5);
    }else if(key==='lock'){
      door(20,-56,true);door(-146,-54);door(141,16);
    }else{
      const locked=id===547;
      door(-104,-63,locked&&key==='hallLock');door(104,-63,locked&&key==='cryptLock');
      if(key==='deadEnd'||key==='hallLock'){
        for(let i=-5;i<=5;i++)block(i*43,-161+Math.abs(i)*21.5,84,42,73,stone);
      }
      if(key==='cryptLock'){block(0,-112,96,48,32,stone);block(0,-144,102,51,7,stone)}
      if(key==='landing'){
        for(let i=0;i<8;i++)block(-156-i*10,82-i*6,85,42,6+9*i,stone);
        lamp(-45,-68);lamp(45,-68);
      }
    }
  }
  if(key==='dark'||key==='prison'||key==='hatch'){
    for(let d of [-1,1])for(let i=-4;i<=4;i++)block(d*168+i*34,-46+i*17,66,33,83,stone);
    if(key==='prison'){oldMan(-60,-29);if(id!==135||offerings(state).length)lamp(-37,-44)}
    if(key==='dark'){g.fillStyle='#061219aa';g.fillRect(-800,-540,1600,1080)}
    if(key==='hatch'){door(-110,-67,false,true);for(let i=0;i<8;i++)block(116+i*6,-45-i*5,60,30,7+7*i,stone)}
  }
  if(key==='spiral'||key==='secret'){
    block(0,-60,36,18,142,stone);
    for(let i=0;i<17;i++){const t=1.6+i*.28;block(69*Math.cos(t),-47+36*Math.sin(t),62,31,9+i*7,stone)}
    lamp(-117,-45);lamp(103,-65);
  }
  if(key==='cellar'){
    for(let i=0;i<4;i++){let x=i*56-47,y=-114+i*26;block(x,y,47,24,49,bark);block(x,y-8,49,24,5,stone);block(x,y-34,49,24,5,stone)}
    if([32,611,226,356].includes(id))person(-78,-29,1.34,'#5d8845');
    block(17,-20,93,46,24,bark);block(12,-44,17,8,16,['#ffbd50','#b3834d','#65503a']);
  }
  if(key==='altar'){
    block(0,-58,131,66,24,stone);block(0,-82,144,72,8,stone);
    lamp(-52,-75);lamp(52,-75);
    if(id!==545)block(-18,-87,23,11,30,stone);
    if(id===253){
      for(let i=0;i<16;i++){const x=15+rnd()*72,y=rnd()*46-27;poly([x,y,x+12,y-4,x+8,y+5],'#b8e3df','#fafdfc')}
      guard(-116,-26);guard(111,-49);
    }else block(16,-87,24,12,27,['#edffff','#b1dad9','#86bdbb']);
  }
  if(key==='mirror'){block(0,-47,99,49,120,bark);poly([-42,-141,0,-120,0,-36,-42,-57],'#a0cfda','#f4bf74',5)}
  if(key==='princess'){
    for(let x of [-140,-55,55,140])door(x,-162+Math.abs(x)*.45);
    block(0,-43,171,85,15,stone);block(0,-58,149,74,25,['#dcfff6','#9dcfcb','#76abae']);
    oval(-37,-94,20,15,'#edc460');oval(-35,-94,12,9,'#ffd9a1');
    poly([-31,-86,-16,-98,61,-85,24,-65],'#c76972','#ffdbb0',3);lamp(-92,-12);lamp(86,-11);
  }
  if(key==='armory'){for(let x of [-123,-87,90,126]){line([x,-42,x+17,-116],'#bdc9cb',6);line([x-9,-67,x+20,-61],'#daa651',5)}}
}





function makeArt(){
  const place=places.get(state.place), k=place.k, id=state.id;
  const inside=k===19 && id!==19 && !state.outside;
  const room=indoors(state), settingNow=currentSpace(state), key=settingNow.key;
  const custom=atlas.spaces[key]&&!['shop','stoneHouse','tavern'].includes(key);
  const wood=inside||['stable','watch','cabin','guide','post'].includes(key);
  const rockland=[2,97,306,175,616,304].includes(k);
  const icon=atlas.icons[k],rnd=randomSeries(k);
  art=document.createElement('canvas');
  art.width=3200;art.height=2160;
  g=art.getContext('2d');g.scale(2,2);g.translate(800,540);
  g.lineJoin='round';g.lineCap='round';
  const base=g.createRadialGradient(-30,-20,20,0,0,760);
  base.addColorStop(0,room?'#495852':rockland?'#c1ad70':'#b0c669');
  base.addColorStop(.63,room?'#213c36':rockland?'#878759':'#6d9a59');
  base.addColorStop(1,'#24493e');
  g.fillStyle=base;g.fillRect(-800,-540,1600,1080);
  const layers=[];
  const set=(x,y,r,draw)=>{layers.push({x,y,r,draw})};
  if(['facade','shore','swamp','den'].includes(key))scenery(key,id,rnd);
  else if(k===617) palaceCourt(id);
  else if(room){
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      const x=(i-j)*40,y=(i+j)*20;
      const stoneColor=wood?['#ba8a50','#b07c48','#b98751']:['#858b76','#959786','#8f927d'];
      block(x,y,79,39,9,[stoneColor[Math.floor(rnd()*3)],'#48544e','#354842']);
    }
    for(const dir of [-1,1])for(let i=0;i<13;i++){
      const x=dir*(i*40+20),y=i*20-249;
      for(let j=0;j<4;j++) block(x,y-j*21,56,28,21,wood?bark:stone);
      if(i%4===1){
        block(x,y,62,31,104,wood?bark:stone);
        block(x,y-104,70,35,10,wood?bark:stone);
        const fire=g.createRadialGradient(x,y-55,1,x,y-55,92);
        fire.addColorStop(0,'#ffd164c0');fire.addColorStop(1,'#ffb03d00');
        g.fillStyle=fire;g.fillRect(x-100,y-155,200,200);
        line([x,y-34,x,y-55],'#493b2b',6);oval(x,y-60,5,11,'#ffeb96');
      }
    }
    if(inTavern(state)){
      poly([-473,-4,0,-241,473,-4,0,232],'#357d7c','#2b585b',5);
      for(let j=0;j<310;j++){
        const a=rnd()*430-215,b=rnd()*430-215,x=a-b,y=(a+b)/2-4;
        line([x-9,y,x,y-1,x+6,y],j%4?'#52a2a3':'#94cdc4',1.8);
      }
      for(let i=8;i>=-5;i--)block(i*21,-i*10-16,95,46,16,bark);
      for(let i=-2;i<=1;i++)for(let j=-1;j<=3;j++)block((i-j)*40+17,(i+j)*20,79,39,13,bark);
      for(let i=0;i<8;i++)block(i*24-8,i*12+82,86,40,13,bark);
      for(let [a,b] of [[-98,32],[130,147],[145,-68],[-64,100]])block(a,b,13,7,33,bark);
    }else if(!custom){
      poly([-157,0,0,-80,157,0,0,80],'#944e3c','#e4bc70',5);
      line([-146,0,0,-73,146,0,0,73,-146,0],'#e1b87a',2);
    }
    if(inside){
      for(let i=0;i<4;i++)block(-184+i*49,-56-i*23,50,25,32,bark);
      chest(-158,-90);chest(-93,-122);
      gate(208,-33);
    }
    for(const p of ports.filter(p=>!custom && p.a && !p.talk && !inside)){
      const [x,y]=p.point;
      if(p.a.kind==='смена плана')for(let i=0;i<5;i++)block(x+i*7,y-i*4,50,25,7+i*6,stone);
      else if(p.a.start!==p.a.end || id===534) {
        block(x,y-22,56,28,69,stone);
        poly([x-17,y-14,x-17,y-59,x,y-69,x+17,y-59,x+17,y-14,x,y-5],'#483529');
        oval(x+10,y-34,2,2,'#ffd482');
      }
    }
    if(!custom&&[159,84,252,116,166].includes(k)){chest(-40,-99);chest(49,-98);chest(123,-64)}
    if(k===241&&!custom)block(76,-63,139,70,26,['#e2dbc8','#896343','#764332']);
    if(k===553 || k===556) block(74,-88,153,76,34,bark);
    if(custom)scenery(key,id,rnd);
  } else {
    for(let i=0;i<1900;i++){
      const x=rnd()*1600-800,y=rnd()*1080-540,w=5+rnd()*48;
      poly([x-w,y,x,y-w*.5,x+w,y,x,y+w*.5],rnd()>.5?'#2944320b':'#eaf17b14');
    }
    const paths=[[[0,0,-42,85,365,186,-60,610],92]];
    const branch=(x,y,w)=>{
      const right=Math.sign(x);
      paths.push([[0,1,x*.53,y*.36,x*1.72,y*1.1,x*1.91+right*580,y*2.7-200],w]);
    };
    if(['cabinDoor','garden','postDoor','stableDoor','watchDoor','elder','talkHouse'].includes(key)){
      branch(-130,-76,60);if(key==='garden'){if(id===51)branch(0,-143,35);else paths.push([[0,1,160,79,274,83,800,-22],39])}
      paths.push([[0,1,25,-20,58,-9,80,-25],33]);
    }else if(key==='postRoad'){branch(142,-77,36);branch(-138,-74,77)}else if([1,86,263,19,403,234,185,47].includes(k)){
      branch(-132,-85,[47,234].includes(k)?46:92);branch(132,-85,k===86?29:k===19?47:80);
      if(k===185)branch(0,-120,67);
    }else if(![421,99,616].includes(k)){
      const exits=ports.filter(p=>p.a && p.a.start!==p.a.end);
      if(exits.length) for(const [i,p] of exits.entries())branch(p.point[0],Math.min(-85,p.point[1]),/троп/i.test(p.label)?35:69);
      else branch(126,-90,64);
    }
    const water=!custom&&(['jetty','wave','stream','bridge','marsh','spring'].includes(icon)||[216,311,366,222].includes(k));
    if(water){
      const p=[-850,-265,-347,-66,208,75,850,205];
      for(const [w,c] of [[226,'#cbb678'],[208,'#63b3ad'],[172,'#418e94']]){g.strokeStyle=c;road(p,w)}
      for(let j=0;j<230;j++){
        const [x,y]=bezier(p,rnd()),dy=rnd()*158-79;
        line([x,y+dy,x+14,y+dy-3],'#b4ebe69c',1.8);
      }
    }
    const trace=[];
    for (let [p,w] of paths)for(let i=0;i<=65;i++){const [x,y]=bezier(p,i/65);trace.push([x,y,w])}
    for(const [color,pad] of [['#80964c',17],['#bdaf6e',7],['#e1c384',0]]){
      for (let [p,w] of paths){g.strokeStyle=color;road(p,w+pad)}
    }
    for (let [p,w] of paths){
      if(w>75)for(const off of [-1,1]){
        g.strokeStyle='#c69c61a1';road(p,4,off*w*.28);
        g.strokeStyle='#f6d79a99';road(p,2,off*w*.28+4);
      }
      for(let i=0;i<270;i++){
        const [x,y]=bezier(p,rnd()),z=1+rnd()*2.2;
        oval(x+(rnd()-.5)*w*.8,y+(rnd()-.5)*w*.5,z,z*.5,rnd()<.5?'#97754d55':'#fff0b977');
      }
    }
    if(k===86)for(let i=0;i<10;i++){
      const [x,y]=bezier(paths[1][0],.014+i*.038);
      g.beginPath();g.ellipse(x,y+(i%2?7:-7),4.6,3,-.4,-1.2,3.8);g.strokeStyle='#8c613c';g.lineWidth=2;g.stroke();
    }
    for(let i=0;i<4000;i++){
      const x=rnd()*1600-800,y=rnd()*1080-540;
      if(trace.some(([a,b,w])=>Math.hypot(x-a,y-b)<w*.5+7))continue;
      if(water&&Math.abs(y-.25*x)<112)continue;
      const c=rnd()<.5?'#446c3e80':'#e4e88a97',s=rnd()*6+2;
      poly([x-s,y-s,x,y-2,x+3,y-s-1,x+3,y,x,y+1],c);
      if(i%11===1)oval(x,y-s,2,1.8,i%2?'#fff4c2':'#ffb037');
    }
    const clear=(x,y,z)=>Math.hypot(x,y*1.15)<204+z*13 || trace.some(([a,b,w])=>Math.hypot(x-a,y-b)<w*.52+z*28)
      || (water&&Math.abs(y-.25*x)<120)|| (y>90&&Math.abs(x)<172&&y<315);
    for(let i=0;i<530;i++){
      let x=rnd()*1600-800,y=rnd()*1130-500,z=.48+rnd()*.98;
      if(clear(x,y,z)||['court','yard'].includes(key)&&y<-55&&Math.abs(x)<430)continue;
      const c=Math.floor(rnd()*4);
      if(rockland&&rnd()<.7)set(x,y,28,()=>rock(x,y,z*2));
      else set(x,y,z*28,()=>tree(x,y,z,c));
    }
    for(let i=0;i<128;i++){
      let x=rnd()*960-480,y=rnd()*700-350,z=.23+rnd()*.82;
      if((key==='court'||key==='yard')&&y<-95||custom&&Math.hypot(x,y)<214||Math.hypot(x,y)<86||trace.some(([a,b,w])=>Math.hypot(x-a,y-b)<w*.56+6)||water&&Math.abs(y-.25*x)<110) continue;
      set(x,y,z*12,()=>rock(x,y,z));
    }
    if(k===1||k===86){
      for(const [x,y,z,i] of [[-210,-7,.88,0],[205,31,.65,1],[25,-143,1,1],[-32,-126,.8,0],[82,-155,1.28,2],[-190,169,1.15,2],[235,137,.96,0],[-260,90,1.4,1]]) set(x,y,z*29,()=>tree(x,y,z,i));
      set(-102,39,21,()=>rock(-102,39,1.1));set(-84,46,9,()=>rock(-84,46,.55));
      for(const [x,y] of [[-117,47],[-105,54],[114,103],[126,98],[153,32]]){
        block(x,y,4,2,6,['#f5f0d7','#fcf1d3','#dcc0a4']);oval(x,y-6,5,3.6,'#cb4422');oval(x-2,y-7,1,1,'#fff3da');
      }
    }
    if(custom)scenery(key,id,rnd);
    else if(['shop','outpost','village','talkhouse','stable','house','cabin','tavern'].includes(icon)){
      set(119,-50,89,()=>building(119,-50,1));
      if(k===19)oak(180,-95,.85);
      if(icon==='village')building(-170,-105,.86);
    }
    if(!custom&&(icon==='gate'||icon==='wall'||icon==='keep'))gate(0,-82);
    if(icon==='camp'){
      for(const x of [-104,86])poly([x-55,-44,x,-122,x+54,-44,x,-27],'#a96235','#673b2d',3);
    }
    if(icon==='oak'||icon==='maple'){
      oak(98,-28,1.13);
      if(k===263){
        for(let x of [87,107])line([x,-117,x,-20],'#72502d',3);
        for(let i=0;i<9;i++)line([87,-111+i*11,107,-111+i*11],'#ffe2a2',3);
        if(id!==263&&id!==189){oval(94,-88,22,18,'#452e25');for(let i=0;i<4;i++)for(let d of [-1,1])line([94,-85,94+d*(22+i*5),-112+i*10,94+d*(31+i*5),-90+i*11],'#30251e',3)}
      }
    }
    if(icon==='birch'){oak(-53,-67,.86,true);oak(54,-67,.9,true)}
    if(icon==='sign'||k===1){
      at(k===1?66:34,-16,1,()=>{
        block(0,0,9,4,57,bark);
        poly([-28,-50,19,-50,30,-43,19,-36,-28,-36],'#ae6837','#714728',1.8);
        poly([26,-30,-16,-30,-26,-23,-16,-16,26,-16],'#dba35d','#714728',1.8);
        line([-11,-43,16,-43,12,-47],'#ffe6ad',2);line([9,-23,-14,-23,-10,-19],'#684023',2);
      });
    }
    if(k===421){
      oval(0,-42,94,44,'#825336');oval(0,-38,83,36,'#32291e');
      for(let i=-2;i<=2;i++)poly([i*27-4,-28,i*27,-72,i*27+4,-28],'#dac499');
    }
    if(icon==='bridge')for(let i=-8;i<=8;i++)block(-i*9,i*11,102,51,10,bark);
  }
  if(k===110){oval(-37,-6,26,10,'#74372f');oval(-62,-13,10,10,'#cf9869')}
  if(!custom&&!(inTavern(state)&&[228,573].includes(id))&&k!==110 && (ports.some(p=>p.talk)&&!offerings(state).length && choices(state).length || inside)){
    if([412,44,525,442,244,292,252].includes(k)){
      const col=k===412?'#b04732':'#634f41';
      block(-58,-42,65,33,27,[col,col,'#382f2a']);
      for(const y of k===412?[-53,-16]:[-36]){
        block(-29,y,31,16,40,[col,col,'#43372b']);oval(-31,y-32,3,3,'#faca61');
      }
    }else if(k!==263 && !state.victory && ![477,573].includes(id))person(-66,-28,1.06,battles.has(id)?'#432d3f':k===107?'#1e7752':'#345268');
  }
  if(offerings(state).length&&!['talkHouse','den','prison','watch'].includes(key))chest(pending(state)?-58:18,-41);
  layers.sort((a,b)=>a.y-b.y);
  for(let {x,y,r} of layers)oval(x+r*.51,y+1,r*1.46,r*.51,'#183b3147');
  for(let layer of layers)layer.draw();
  g=ctx;
}
function screenPoint(x,y){
  const z=sceneScale*view.z;
  return [width/2+(x-view.x)*z,height*.53+(y-view.y)*z];
}
function paintScene(){
  if(!art||onMap)return;
  const z=sceneScale*view.z;
  const [ox,oy]=screenPoint(0,0);
  ctx.clearRect(0,0,width,height);
  ctx.save();ctx.translate(ox,oy);ctx.scale(z,z);ctx.drawImage(art,-800,-540,1600,1080);
  const scene=currentSpace(state).key;
  if(scene==='swamp'){ctx.beginPath();ctx.rect(-800,-540,1600,564);ctx.clip()}
  if(scene==='facade')for(let i=0;i<3;i++){ctx.strokeStyle='#e7e5a1';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-54,50+i*6,27-i*6,6,0,0,Math.PI*2);ctx.stroke()}
  person(...(scene==='facade'?[-54,44]:state.position),1.18,'#ae3024',true,walk?Math.sin(performance.now()/55):0);
  ctx.restore();
  const placed=[];
  for(const p of ports){
    const b=p.button,r=b.offsetWidth/2,h=b.offsetHeight;
    const [x,y]=screenPoint(...p.point);
    const left=clamp(x,r+9,width-r-9);
    let bottom=y-17;
    for(const box of placed){
      if(Math.abs(left-box.x)<r+box.w+5&&Math.abs(bottom-box.y)<h+14)bottom=box.y-box.h-18;
    }
    placed.push({x:left,y:bottom,w:r,h});
    b.style.left=left+'px';b.style.top=bottom+'px';
    b.style.setProperty('--tip',clamp(x-left+r,10,2*r-10)+'px');
    b.style.visibility=x<0||x>width||bottom<0||bottom>height?'hidden':'visible';
  }
}
function stopWalk(){if(walk)cancelAnimationFrame(walk.frame);walk=null}
function walkTo(point,done){
  stopWalk();
  const [x,y]=state.position,dx=point[0]-x,dy=point[1]-y;
  const duration=Math.min(850,Math.hypot(dx,2*dy)*3.1);
  if(duration<15){done?.();return}
  const start=performance.now();
  function tick(now){
    const t=Math.min(1,(now-start)/duration),u=t*t*(3-2*t);
    state.position=[x+u*dx,y+u*dy];
    if(t<1)walk.frame=requestAnimationFrame(tick);
    else walk=null;
    paintScene();
    if(t===1)done?.();
  }
  walk={frame:requestAnimationFrame(tick)};
}
