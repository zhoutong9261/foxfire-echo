// Five crossings per seed. Every route converges at the eclipse.
function newJourney(seed) {
  const run = {seed, rng:seed, phase:'map', route:[], deck:[0,0,0,1,1,1,2,3,4,5],
    hero:{id:0,hp:52,max:52,block:0}, charms:[], foes:[], stats:{wins:0,plays:0,echoes:0,turns:0}};
  const elite = shuffle(run,[1,2,3]);
  const shrine = {type:'rest',name:['Hot Springs','温泉']};
  const forge = {type:'forge',name:['Spirit Forge','灵火锻坊']};
  const relics=shuffle(run,[0,1,2,3]);
  const trial = {type:'elite',name:['Stag Trial','鹿神试炼'],team:[4],charm:relics[0]};
  const hunt = {type:'elite',name:['Wild Hunt','百鬼夜行'],team:[4,elite[0]],charm:relics[1]};
  const fork = [
    {type:'battle',name:['Lantern Marsh','灯沼'],team:[3,2]},
    {type:'battle',name:['Misty Ridge','雾岭'],team:[1,4]}
  ];
  run.rooms = [
    [{type:'battle',name:['Moonlit Pass','月见关'],team:[1,2]}],
    shuffle(run,[shrine,trial]), shuffle(run,fork), shuffle(run,[forge,hunt]),
    [{type:'boss',name:['Eclipse Keep','蚀月天守'],team:[5]}]
  ];
  enterRoom(run,0);
  return run;
}
function shuffle(run,xs) {
  const list = [...xs];
  for (let i=list.length-1;i>0;i--) {
    run.rng = (Math.imul(1664525,run.rng)+1013904223) >>> 0;
    const j = Math.floor((i+1)*run.rng/4294967296);
    [list[i],list[j]] = [list[j],list[i]];
  }
  return list;
}
function currentRoom(run) {
  return run.rooms[run.route.length-1][run.route.at(-1)];
}
function enterRoom(run,index) {
  if (run.phase !== 'map' || !run.rooms[run.route.length]?.[index]) return;
  run.route.push(index);
  const room = currentRoom(run);
  if (room.team) startBattle(run,room);
  else run.phase = 'shrine';
}
function earnReward(run) {
  run.stats.wins++;
  run.hero.block=0;
  if (run.route.length===5) { run.phase='won'; return; }
  const elite = currentRoom(run).type==='elite';
  run.loot = null;
  if (elite) {
    run.loot = currentRoom(run).charm;
    run.charms.push(run.loot);
  }
  run.offer = [shuffle(run,[2,5,7,8])[0],shuffle(run,[6,9,11])[0],shuffle(run,[3,4,10])[0]];
  if (elite) run.offer[0]+=12;
  run.phase='reward';
}
function takeCard(run,index) {
  if (run.phase!=='reward') return;
  if (index===-1) run.hero.hp=Math.min(run.hero.max,run.hero.hp+5);
  else if (run.offer[index]!==undefined) run.deck.push(run.offer[index]);
  else return;
  run.phase='map';
}
function tendShrine(run,choice,index) {
  if (run.phase!=='shrine') return;
  if (choice==='heal') run.hero.hp=Math.min(run.hero.max,run.hero.hp+18);
  else if (choice==='temper' && run.deck[index]<12) run.deck[index]+=12;
  else if (choice==='remove' && run.deck[index]!==undefined && currentRoom(run).type==='forge') run.deck.splice(index,1);
  else return;
  run.phase='map';
}
