function button(action,title,style='primary',i=0) {
  return `<button class="${style}" data-do="${action}" data-i="${i}">${title}</button>`;
}
function roomView() {
  switch (run.phase) {
    case 'map':return routeMap(true);
    case 'shrine':return shrineView();
    case 'reward':return draft();
    default:return ending();
  }
}
function describeRoom(room) {
  const foes=room.team?.map(id=>nameOf(Spirits[id])).join(' + ');
  switch(room.type) {
    case 'elite':return foes+' · '+nameOf(Charms[room.charm]);
    case 'battle':return foes+t(' • Draft a card',' · 获得新牌');
    case 'boss':return t('Echo to interrupt Eclipse','触发回响打断吞月');
    case 'rest':return t('Heal 18 or upgrade a card','治疗 18 或升级一张牌');
    case 'forge':return t('Heal, upgrade or remove','治疗、升级或移除一张牌');
  }
}
function routeMap(choose) {
  const paths=[],nodes=[];
  const rooms=run.route.length;
  const points=[[[129,421]],[[368,285],[368,526]],[[623,328],[623,564]],[[879,273],[879,512]],[[1133,374]]];
  run.rooms.forEach((floor,j)=>floor.forEach((room,k)=>{
    const [x,y]=points[j][k];
    const visited=run.route[j]===k, active=choose && j===rooms;
    const cleared=visited && (j<rooms-1 || ['reward','map','won'].includes(run.phase));
    const tag=active?'button':'div';
    const args=active?'data-do="go" data-i="'+k+'"':'';
    if(j) points[j-1].forEach(([a,b],p)=>{
      const lit=run.route[j-1]===p && (active||visited);
      const d=`M${a},${b} C${a+116},${b} ${x-116},${y} ${x},${y}`;
      paths.push(`<g class="${lit?'lit':''}"><path d="${d}"/><path d="${d}"/><path d="${d}"/></g>`);
    });
    const artId={forge:9,rest:11}[room.type];
    const drawing=artId?`<span class="land land${artId}"></span>`:sprite(room.team.at(-1),room.type==='boss'?127:94);
    const title=nameOf(room.name);
    const note=room.type==='elite'?' · '+nameOf(Charms[room.charm].slice(2)):'';
    nodes.push(`<${tag} ${args} class="node ${active?'selectable':''} ${visited?'visited':''} ${j<rooms&&!visited?'dim':''} ${room.type}" style="left:${x}px;top:${y}px" title="${describeRoom(room)+note}">
      <span class="seal">${drawing}<i>${icon(cleared?'check':room.type,24)}</i></span>
      <span class="plaque">${title}<small>${t('ROOM','关卡')} ${j+1} · ${({rest:t('Rest','休整'),forge:t('Forge','锻造'),elite:t('Elite','精英'),battle:t('Battle','战斗'),boss:t('Boss','首领')})[room.type]}</small></span>
    </${tag}>`);
  }));
  const footer=choose?join(run.rooms[rooms].map((room,i)=>button('go',
    `<b>${i+1}</b> ${nameOf(room.name)} <span>${describeRoom(room)}</span> ${icon('next',21)}`,'roadchoice',i))):
    button('close',t('Return','返回'),'primary');
  return `<section class="road">
    <div class="mapTitle"><small>${choose?t('CHOOSE ROOM ','选择关卡 ')+(rooms+1)+' / 5':t('JOURNEY','旅程')+' · '+rooms+' / 5'}</small>
      <h1>${t('Path of the Eclipse','蚀月之路')}</h1></div>
    <div class="mapHp">${icon('heart',20)} ${run.hero.hp} / ${run.hero.max}</div>
    <svg width="1280" height="800" class="paths">${join(paths)}</svg>
    ${join(nodes)}
    <div class="choices">${footer}</div>
  </section>`;
}
function heading(eyebrow,title,sub) {
  return `<div class="heading"><small>◆ &nbsp; ${eyebrow} &nbsp; ◆</small><h1>${title}</h1><p>${sub}</p></div>`;
}
function draft() {
  const charm=Charms[run.loot];
  return `<section class="sanctum">
    ${heading(t('ROOM CLEARED','关卡已通过')+' · '+run.route.length+' / 5',t('Choose a card','选一张新牌'),
      charm?icon('stun',22)+' '+nameOf(charm)+' · '+nameOf(charm.slice(2)):t('Add one scroll to your deck for the rest of this run.','选中的牌将在本次旅途中加入牌组。'))}
    <div class="offers">${join(run.offer.map((id,i)=>paintedCard(id,'reward',i,i+1)))}</div>
    ${button('reward',t('Skip & heal 5','跳过并治疗 5')+' &nbsp; '+icon('heart',18)+' '+run.hero.hp+'/'+run.hero.max,'secondary',-1)}
  </section>`;
}
function shrineView() {
  const room=currentRoom(run), forge=room.type==='forge';
  return `<section class="sanctum">
    ${heading(t('SANCTUARY','休整')+' · '+run.route.length+' / 5',nameOf(room.name),
      t('Make one offering before you leave.','离开前，你可以进行一次供奉。'))}
    <div class="offers shrines">
      ${button('heal',`<span class="land land11"></span>${t('Rest','休息')}<small>${icon('heart',16)} ${run.hero.hp} → ${Math.min(run.hero.max,run.hero.hp+18)} HP</small>`,'tiles')}
      ${button('temper',`<span class="land land9"></span>${t('Temper','淬炼')}<small>${t('Upgrade a card','升级一张牌')}</small>`,'tiles')}
      ${forge?button('remove',`<span class="land land10"></span>${t('Release','放下')}<small>${t('Remove a card','移除一张牌')}</small>`,'tiles'):''}
    </div></section>`;
}
function ending() {
  const win=run.phase==='won', stats=run.stats;
  return `<section class="sanctum ending">
    ${heading(t('ROOM','关卡')+' '+run.route.length+' / 5   ·   '+nameOf(currentRoom(run).name),win?t('Dawn returns','破晓归来'):t('The flame fades','狐火熄灭'),
      win?t('The crown shatters. Yuki carries the first light home.','王冠碎裂，小雪携着第一缕曙光归来。'):t('The pass goes quiet. A new spark is waiting.','山道归于寂静，新火种仍在等待。'))}
    ${sprite(win?0:run.foes.find(f=>f.hp)?.id||1,235)}
    <div class="summary">${[[stats.wins,t('Battles won','胜场')],[stats.plays,t('Cards played','出牌')],[stats.echoes,t('Echoes','回响')],[run.deck.length,t('Deck size','牌组')]].map(([v,s])=>`<span><b>${v}</b>${s}</span>`).join('')}</div>
    ${button('new',t('New journey','全新旅程'))} ${button('retry',t('Replay seed','同种重试'),'secondary')}
    ${button('night',icon('eclipse',20)+' '+t('Nightfall','永夜挑战'),'secondary')}
    <div class="seed">${run.night?t('NIGHTFALL','永夜'):t('NORMAL','普通')} · ${t('SEED','种子')} · ${run.seed.toString(16).toUpperCase()}</div>
  </section>`;
}
function cardBook() {
  const action=panel==='temper'||panel==='remove';
  const list=action?run.deck:run[panel];
  const cards=list.map((id,i)=>{
    if(panel==='temper' && id>=12)return '';
    return paintedCard(panel==='temper'?id+12:id,action?'choose':'',i);
  });
  if(panel==='draw') cards.sort();
  const labels={deck:t('Your deck','完整牌组'),draw:t('Draw pile','抽牌堆'),discard:t('Discard pile','弃牌堆'),
    temper:t('Choose an upgrade','选择升级后的牌'),remove:t('Remove one card','移除一张牌')};
  const sub={deck:t('All cards in this run','本局拥有的所有牌'),draw:t('In no particular order','不显示抽牌顺序'),discard:t('These return when the draw pile empties.','抽牌堆耗尽后，弃牌会洗回牌堆。'),
    temper:t('Previewing the upgraded cards. Pick one to keep.','展示升级后的效果，选择一张永久升级至本局结束。'),remove:t('This card leaves your deck for this run.','所选卡牌本局不再出现。')};
  return `<div class="book"><h2>${labels[panel]} · ${cards.filter(Boolean).length}</h2><p>${sub[panel]}</p><section class="collection">${join(cards)||t('Empty','暂无卡牌')}</section></div>`;
}
function guide() {
  const tips=[
    [t('Cross five rooms','走过五关'),t('Choose a route after battle. Elites grant charms. Rest to heal, upgrade a card, or visit the forge to thin your deck. Defeat the Hollow Crown.','战后选路，挑战精英可得护符。休整时治疗或升级，锻坊还能移除卡牌。第五关击败噬月王。')],
    [t('Aim & cast','选敌与出牌'),t('Click a foe to move the gold ring. Click a card or drag it onto a foe. Blue gems show cost. End Turn discards the hand and resets energy to 3.','点击敌人切换金圈，再点卡牌，或拖牌给敌人。蓝宝石标费用。结束回合弃掉手牌，能量重置为 3。')],
    [t('Echo','回响'),t('Every third card resolves twice for one cost. Charge carries between turns. Echo during Eclipse to cancel the boss attack.','每第三张牌免费再结算一次。进度跨回合保留。首领蓄力吞月时触发回响就能打断。')],
    [t('Block & Burn','格挡与灼烧'),t('Block lasts until your next turn. Burn bypasses Block before a foe acts, then drops by 1. Power increases future attacks.','格挡持续到自己下回合。灼烧在敌人行动前无视格挡造成伤害，随后减少一层。攻击提升持续整场战斗。')],
    [t('Hold & draw','留牌与洗牌'),t('Right-click or Shift + 1–7 to keep one card among your next 5. Hand limit 7. Discards reshuffle as needed. Vanish lasts one battle.','右键或 Shift + 数字键保留一张到下回合，占用五个起手位之一。手牌上限 7，抽完自动洗入弃牌。消散只持续本场战斗。')],
    [t('Controls','快捷键'),t('1–7 cast · ← → target · Space end turn · L battle log · D deck · A map · M mute · H help · R restart or Nightfall · Esc close','数字键出牌 · 左右选敌 · 空格结束回合 · L 战报 · D 牌组 · A 地图 · M 静音 · H 帮助 · R 重开或永夜挑战 · Esc 关闭')]
  ];
  return `<div class="dialog guide"><h2>${t('A lantern keeper’s guide','提灯手册')}</h2>${join(tips.map(([title,body])=>`<p><b>${title}</b><span>${body}</span></p>`))}</div>`;
}
function panelView() {
  if (panel==='route') return routeMap(false);
  const inside=panel==='log'?battleHistory():panel==='guide'?guide():panel==='reset'?
    `<section class="dialog"><h2>${t('Leave this journey?','放弃本次旅程？')}</h2>
    <p>${t('Your deck and progress will reset.','当前牌组和旅程进度将重置。')}</p>
    ${button('new',t('New journey','开启新旅程'))}
    ${button('night',icon('eclipse',20)+' '+t('Nightfall','永夜挑战'),'secondary')}
    ${button('close',t('Keep playing','继续游戏'),'secondary')}
    <p class="hard">${t('Nightfall gives enemies 20% more HP and +2 Power.','永夜模式中敌人生命提高 20%，攻击 +2。')}<br>
    ${t('Your opening hand and enemy patterns shift each run.','每局随机起手，普通敌人的行动起点也会改变。')}</p></section>`:cardBook();
  return `<div class="shade">${inside}${button('close',icon('close'),'close')}</div>`;
}

// Reconstruct localized history from numeric events, including after a language change.
function historyLine(event) {
  const [cue, index, amount, attacker] = event;
  const names = run.foes.map(foe => nameOf(Spirits[foe.id]));
  const who = index < 0 ? nameOf(Spirits[0]) : names[index];
  switch (cue) {
    case 'strike':
      return who + (amount ? ' −' + amount + ' HP' : t(' blocked', ' 格挡'));
    case 'hurt':
      return names[attacker] + ' → ' + who + (amount ? ' −' + amount + ' HP' : t(' blocked',' 格挡'));
    case 'scorch':
      return who + ' −' + amount + t(' from Burn',' 灼烧伤害');
    case 'burn':
      return who + ' +' + amount + t(' Burn',' 灼烧');
    case 'guard':
      return who + ' +' + amount + t(' Block',' 格挡');
    case 'rage':
      return who + ' +' + amount + t(' Power',' 攻击');
    case 'heal': return who + ' +' + amount + ' HP';
    case 'draw': return t('Draw ','抽牌 ') + amount;
    case 'spark': return t('+1 energy','能量 +1');
    case 'echo': return '<b>' + t('Echo','回响') + '</b>';
    case 'break': return t('Eclipse interrupted','吞月已打断');
    default: return '';
  }
}

function battleHistory() {
  const rows = run.combatLog.slice().reverse().map(entry => {
    const [action, ...effects] = entry.events;
    const turn = t('Turn ', '回合 ') + entry.turn;
    const title = action[0] === 'play' ? nameOf(card(action[2]).name) : t('End turn','结束回合');
    const detail = effects.map(historyLine).filter(Boolean).join('  ·  ');
    return '<li><span>' + turn + '</span><b>' + title + '</b><div>' +
      (detail || t('No effect','无效果')) + '</div></li>';
  });
  const list = rows.length ? rows.join('') : t('Play a card to begin.','打出第一张牌后开始记录。');
  const title = t('Battle log','战斗记录') + ' · ' + nameOf(currentRoom(run).name);
  const intro = t('Most recent actions first','最近的行动在上方');
  return '<section class="book"><h2>' + title + '</h2><p>' + intro +
    '</p><ol tabindex="0" class="history">' + list + '</ol></section>';
}
