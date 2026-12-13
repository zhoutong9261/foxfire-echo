// The rules have no timers. An action returns a sequence of cues for the renderer.
function startBattle(run,room) {
  run.phase='battle';
  const level = run.route.length, elite = room.type==='elite';
  run.foes=room.team.map((id)=>{
    const max=Spirits[id][2]+(level===5 ? 0 : 3*(level-1))+(elite ? 6 : 0);
    return {id,max,hp:max,step:0,power:level===5 ? 0 : Math.floor(level/2),burn:0,block:0};
  });
  Object.assign(run,{turn:1,aim:0,held:-1,charge:+run.charms.includes(0),carry:0,hand:[],
    draw:shuffle(run,run.deck),discard:[],vanished:[],energy:3+run.charms.includes(2)});
  // A teaching hand demonstrates how to mark a target, ring the bell and echo the lotus.
  if (level===1) {
    run.hand=[0,1,2,3,5];
    for (const id of run.hand) run.draw.splice(run.draw.indexOf(id),1);
  } else drawHand(run,5);
}
function drawHand(run,count) {
  while (count-- && run.hand.length<7) {
    if (!run.draw.length) {
      if (!run.discard.length) break;
      run.draw=shuffle(run,run.discard);
      run.discard=[];
    }
    run.hand.push(run.draw.pop());
  }
}
function liveTarget(run) {
  if (!run.foes[run.aim]?.hp) run.aim=run.foes.findIndex(f=>f.hp>0);
  return run.foes[run.aim];
}
function absorb(unit,amount) {
  const prevented=Math.min(unit.block,amount);
  unit.block-=prevented;
  const loss=Math.min(unit.hp,amount-prevented);
  unit.hp-=loss;
  return loss;
}
function resolveCard(run,c,events) {
  const n=c.value;
  function hit(amount,target=run.aim) {
    const f=run.foes[target];
    if (!f?.hp) return;
    if (f.burn && run.charms.includes(3)) amount+=2;
    const loss=absorb(f,amount);
    events.push(['strike',target,loss]);
  }
  function ward(amount) {
    run.hero.block+=amount;
    events.push(['guard',-1,amount]);
  }
  function burn(amount) {
    const f=run.foes[run.aim];
    if (!f?.hp || !amount) return;
    f.burn+=amount;
    events.push(['burn',run.aim,amount]);
  }
  function draw(n) {
    const before=run.hand.length;
    drawHand(run,n);
    if (run.hand.length>before) events.push(['draw',-1,run.hand.length-before]);
  }
  switch(c.kind) {
    case 0: hit(n); break;
    case 1: ward(n); break;
    case 2: hit(3); burn(n); break;
    case 3: draw(n); break;
    case 4: hit(n); draw(1); break;
    case 5: run.foes.forEach((f,i)=>hit(n+(f.burn?6:0),i)); break;
    case 6: ward(n+(run.foes.some(f=>f.hp&&f.burn)?5:0)); break;
    case 7: hit(n); hit(n); break;
    case 8: hit(n); burn(run.foes[run.aim]?.burn); break;
    case 9: ward(n); run.carry+=4; break;
    case 10: run.energy++; draw(n); events.push(['spark',-1,1]); break;
    case 11: {
      ward(n);
      const gain=Math.min(n,run.hero.max-run.hero.hp);
      run.hero.hp+=gain;
      if (gain) events.push(['heal',-1,gain]);
      break;
    }
  }
}
function playCard(run,index) {
  if (run.phase!=='battle' || run.hand[index]===undefined) return [];
  const id=run.hand[index], c=card(id);
  if (c.cost>run.energy) return [];
  const events=[['play',index,id]];
  run.energy-=c.cost;
  run.stats.plays++;
  run.hand.splice(index,1);
  if (index===run.held) run.held=-1;
  else if (index<run.held) run.held--;
  run.charge=(run.charge+1)%3;
  resolveCard(run,c,events);
  if (!run.charge) {
    run.stats.echoes++;
    events.push(['echo',-1,2]);
    if (run.charms.includes(1)) { run.hero.block+=4; events.push(['guard',-1,4]); }
    run.foes.forEach((foe,i)=>{
      if (foe.hp && intent(foe)[0]==='eclipse') {
        foe.stunned=true;
        events.push(['break',i,0]);
      }
    });
    if (liveTarget(run)) resolveCard(run,c,events);
  }
  (c.vanish?run.vanished:run.discard).push(id);
  if (!liveTarget(run)) earnReward(run);
  return events;
}
function endTurn(run) {
  if (run.phase!=='battle') return [];
  const events=[['turn',-1,0]];
  run.stats.turns++;
  const kept=run.held<0?[]:run.hand.splice(run.held,1);
  run.discard.push(...run.hand);
  run.hand=kept;
  run.held=-1;
  for (const [i,foe] of run.foes.entries()) {
    if (!foe.hp) continue;
    foe.block=0;
    if (foe.burn) {
      const loss=absorb(foe,foe.burn--);
      events.push(['scorch',i,loss]);
      if (!foe.hp) continue;
    }
    const [kind,amount]=intent(foe);
    if (kind==='guard') {foe.block=amount; events.push(['guard',i,amount]);}
    if (kind==='rage') {foe.power+=amount; events.push(['rage',i,amount]);}
    if (kind==='hit' || kind==='eclipse') {
      const loss=absorb(run.hero,amount);
      events.push(['hurt',-1,loss,i]);
      if (!run.hero.hp) {run.phase='lost'; return events;}
    }
    foe.stunned=false;
    foe.step++;
    if (foe.id===5 && foe.step%4===0) foe.power+=3;
  }
  if (!liveTarget(run)) {earnReward(run); return events;}
  run.hero.block=run.carry;
  run.carry=0;
  run.turn++;
  run.energy=3;
  drawHand(run,5-run.hand.length);
  return events;
}
function incomingDamage(run) {
  return run.foes.reduce((sum,f)=>{
    const [kind,n]=intent(f);
    return sum+(f.hp>f.burn && ['hit','eclipse'].includes(kind)?n:0);
  },0);
}
