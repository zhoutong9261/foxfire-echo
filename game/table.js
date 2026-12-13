const $ = id=>document.getElementById(id);
const read = key=>{try{return localStorage.getItem('foxfire.'+key)}catch{return null}};
function save(key,value) {try{localStorage.setItem('foxfire.'+key,value)}catch{}}
let cn=read('lang')==='zh', muted=read('sound')==='off';
let run, panel='', busy=false;
const t=(en,zh)=>cn?zh:en;
const nameOf=item=>item[Number(cn)];
const join=list=>list.join('');
function toolbar() {
  const here=run.route.length, room=currentRoom(run);
  const tools=[
    ['deck',icon('deck')+t('Deck','牌组')+' <b>'+run.deck.length+'</b>',t('Full deck  [D]','完整牌组  [D]')],
    ['sound',icon(muted?'muted':'sound'),t('Sound  [M]','声音  [M]')],
    ['lang',t('中','EN'),t('切换至中文','Switch to English')],
    ['guide','?',t('How to play  [H]','玩法说明  [H]')],
    ['reset',icon('reset',21),t('Restart  [R]','重新开始  [R]')]
  ];
  $('bar').innerHTML=`
    <div class="brand">${icon('fox',40)}${t('FOXFIRE','狐灯夜行')}</div>
    <div class="room"><small>${t('ROOM','关卡')} ${here} / 5</small>${nameOf(room.name)}</div>
    <button class="trail" data-do="route" title="${t('Route map  [A]','查看路线  [A]')}">
      ${join(run.rooms.map((floor,i)=>{
        const cleared=i<here-1 || (i===here-1 && ['reward','map','won'].includes(run.phase));
        const type=run.route[i]!==undefined?floor[run.route[i]].type:floor.length>1?'':floor[0].type;
        return `<span class="${cleared?'past':i===here-1?'present':''}">${cleared?icon('check',17):type?icon(type,20):'?'}</span>`;
      }))}
      <em>${icon('map',20)} ${t('Map','地图')}</em>
    </button>
    <nav>${join(tools.map(([action,content,title])=>`<button class="${action}" data-do="${action}" title="${title}" aria-label="${title}">${content}</button>`))}</nav>`;
}
const mono = n=>`<b>${n}</b>`;
function paintedCard(id,action='',i=0,key='',style='') {
  const c=card(id), cold=action==='cast' && run.energy<c.cost;
  const desc=nameOf(c.desc).replace(/\+?\d+/g,mono).replace(/Burn|burning|灼烧/g,'<strong>$&</strong>').replace(/Block|格挡/g,'<u>$&</u>');
  const tag=action?'button':'div', held=action==='cast' && run.held===i;
  const attrs=action?`data-do="${action}" data-i="${i}" aria-disabled="${cold}"`:'';
  return `<${tag} class="card ${c.suit} ${cold?'cold':''} ${c.plus?'tempered':''}" ${attrs} style="${style}">
    <span class="paper">
      <span class="painting" style="background-position:${[.35,33.45,66.55,99.65][c.kind%4]}% ${[5.5,45.7,94.3][Math.floor(c.kind/4)]}%"></span>
      <span class="ribbon">${nameOf(c.name)}</span>${held?'<span class="kept">'+t('HELD','保留')+'</span>':''}
      <span class="ability">${desc}</span>
      <span class="scroll-end">${key||icon('petal',16)}</span>
    </span><span class="cost">${c.cost}</span>
  </${tag}>`;
}
function handView() {
  const length=run.hand.length, spread=Math.min(183,734/Math.max(1,length-1));
  return `<section class="hand ${run.charge===2?'charged':''}">${join(run.hand.map((id,i)=>{
    const d=i-(length-1)/2;
    return paintedCard(id,'cast',i,i+1,`--x:${d*spread}px;--y:${d*d*3}px;--a:${d*2.7}deg`);
  }))}</section>`;
}
function life(unit,i) {
  const foe=i>=0;
  const status=(unit.block?`<b>${icon('guard',19)}${unit.block}</b>`:'')+
    (unit.burn?`<b class="burn">${icon('burn',19)}${unit.burn}</b>`:'');
  return `<div class="life ${foe?'red':'green'}">
    <div class="name">${nameOf(Spirits[unit.id])}${status}</div>
    <div class="hp"><i style="width:${unit.hp/unit.max*100}%"></i><span>${icon('heart',16)} ${unit.hp} / ${unit.max}</span></div>
  </div>`;
}
function tell(foe) {
  const [kind,n]=intent(foe);
  const label={hit:t('Attack','攻击'),guard:t('Block','格挡'),rage:t('Power','攻击提升'),
    eclipse:t('Eclipse','吞月'),stun:t('Stunned','已打断')};
  return `<span class="intent ${kind}">${icon(kind,25)} ${label[kind]} <b>${n||''}</b></span>`;
}
function enemy(foe,i) {
  if (!foe.hp) return '';
  const alone=run.foes.length===1, size=[0,233,275,220,265,316][foe.id]+(alone?12:0);
  const x=alone?951:i?1084:782;
  return `<button data-do="target" data-i="${i}" id="unit${i}" class="unit foe ${i===run.aim?'chosen':''} type${foe.id}" style="left:${x}px;--size:${size}px">
    <span class="shadow"></span>
    ${tell(foe)}
    ${sprite(foe.id,size)}
    ${life(foe,i)}
  </button>`;
}
function echoMeter() {
  const ready=run.charge===2;
  return `<div class="echo ${ready?'ready':''}">
    <div class="beats"><i></i>${[0,1,2].map(i=>`<span class="${i<run.charge?'lit':ready?'pulse':''}">${icon('burn',24)}</span>`).join('')}<i></i></div>
    <div class="echoTitle">${ready?t('Echo ready','回响就绪'):t('Echo','回响')+' '+run.charge+' / 3'}</div>
    <div>${ready?t('Next card plays twice','下一张牌结算两次'):t('Every 3rd card plays twice','每第三张牌结算两次')}</div>
  </div>`;
}
function pile(place,label) {
  return `<button data-do="${place}" class="pile ${place}"><span>${icon('fox',27)}<b>${run[place].length}</b></span>${label}</button>`;
}
function battleTable() {
  const forecast=incomingDamage(run);
  const charms=run.charms.map(i=>`<span class="charm" title="${nameOf(Charms[i])} · ${nameOf(Charms[i].slice(2))}">${icon(['petal','guard','stun','burn'][i],24)}</span>`).join('');
  const danger=run.foes.find(f=>f.id===5 && intent(f)[0]==='eclipse');
  return `
    <button class="turn" data-do="log" title="${t('Battle log [L]','战斗记录 [L]')}">${run.night?icon('eclipse',20):''}${t('TURN','回合')} ${run.turn}<span>${icon('hit',18)}${forecast} ${t('incoming','来袭')}</span></button>
    <div class="charms">${charms}</div>
    <div class="unit hero" id="unit-1"><span class="shadow"></span>${sprite(0,316)}${life(run.hero,-1)}</div>
    ${join(run.foes.map(enemy))}
    ${echoMeter()}
    ${danger?`<div class="warning">${icon('eclipse',22)} ${t('Echo now to cancel Eclipse!','本回合触发回响可打断吞月！')}</div>`:''}
    <div class="tray"></div>
    <aside id="preview"></aside>
    <div class="energy"><div>${run.energy}<small>/ 3</small></div>${t('ENERGY','能量')}</div>
    ${pile('draw',t('Draw','抽牌堆'))}
    ${handView()}
    <button data-do="end" class="end ${run.hand.every(id=>card(id).cost>run.energy)?'prompt':''}">${t('End Turn','结束回合')}<small>${t('SPACE','空格')}</small></button>
    ${pile('discard',t('Discard','弃牌堆'))}`;
}
function display() {
  if (panel || run.phase!=='battle') $('effects').replaceChildren();
  document.documentElement.lang=cn?'zh-CN':'en';
  const scene=run.phase==='battle' && run.route.length===5?'boss':run.phase;
  Sound.scene(scene==='shrine'?'map':scene);
  $('game').className=scene;
  toolbar();
  $('stage').innerHTML=run.phase==='battle'?battleTable():roomView();
  $('overlay').innerHTML=panel?panelView():'';
  $('overlay').inert=!panel;
  $('stage').inert=!!panel;
}
