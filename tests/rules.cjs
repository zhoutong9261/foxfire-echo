// Run from any directory with node tests/rules.cjs. Exercises the same classic scripts as Chrome.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const assert = require('node:assert/strict');
const source = ['cards','journey','battle'].map(f=>readFileSync(join(__dirname,'../game',f+'.js'),'utf8')).join('\n');
const rules = runInNewContext(source+'\n;({newJourney,playCard,endTurn,enterRoom,takeCard,tendShrine,startBattle,intent,card,incomingDamage})');
const {newJourney,playCard,endTurn,enterRoom,takeCard,tendShrine,startBattle,intent,card,incomingDamage}=rules;

function deckInvariant(r) {
  const sorted=xs=>[...xs].sort((a,b)=>a-b);
  assert.deepEqual(sorted([...r.hand,...r.draw,...r.discard,...r.vanished]),sorted(r.deck));
  assert.ok(r.energy>=0 && r.hand.length<=7 && r.charge>=0 && r.charge<=2);
  assert.ok(r.held<r.hand.length);
  for (const unit of [r.hero,...r.foes]) assert.ok(unit.hp>=0 && unit.hp<=unit.max && unit.block>=0);
}

const sample=newJourney(123);
assert.deepEqual(sample,newJourney(123));
playCard(sample,2);
playCard(sample,2);
assert.equal(sample.charge,2);
playCard(sample,2);
assert.equal(sample.foes[0].hp,0);
assert.equal(sample.foes[1].hp,15);
assert.equal(sample.vanished[0],3);
assert.equal(sample.energy,0);
assert.equal(playCard(sample,0).length,0);
deckInvariant(sample);

function bossTrial() {
  const r=newJourney(5);
  r.route=[0,0,0,0,0];
  startBattle(r,r.rooms[4][0]);
  endTurn(r);
  assert.equal(incomingDamage(r),28);
  return r;
}
const broken=bossTrial(), exposed=bossTrial();
broken.charge=2;
playCard(broken,0);
assert.equal(intent(broken.foes[0])[0],'stun');
assert.equal(incomingDamage(broken),0);
endTurn(broken);
endTurn(exposed);
assert.equal(broken.hero.hp-exposed.hero.hp,28);
assert.equal(intent(broken.foes[0])[0],'guard');

const kept=newJourney(0);
kept.held=2;
playCard(kept,0);
endTurn(kept);
assert.equal(kept.hand[0],2);
assert.equal(kept.hand.length,5);
deckInvariant(kept);

const fire=newJourney(1);
fire.foes[0].hp=fire.foes[0].burn=7;
fire.foes[0].block=9;
assert.equal(incomingDamage(fire),0);
endTurn(fire);
assert.equal(fire.hero.hp,52);
assert.equal(fire.foes[0].hp,0);

// Test every card at both ranks as the echoing play against a burning foe.
for (let id=0;id<24;id++) {
  const r=bossTrial();
  r.deck[r.deck.indexOf(r.hand[0])]=r.hand[0]=id;
  r.charge=2;
  r.foes[0].burn=3;
  r.charms=[1,3];
  const before=r.energy;
  assert.ok(playCard(r,0).some(c=>c[0]==='echo'));
  assert.equal(r.energy,before-card(id).cost+(id%12===10?2:0));
  assert.ok(r.hero.block>=4);
  deckInvariant(r);
}

// Walk branching routes, including both elite prizes and each shrine action.
let fights=0;
for(let seed=0;seed<400;seed++) {
  const r=newJourney(seed);
  let n=0;
  while(!['won','lost'].includes(r.phase)) {
    assert.ok(n++<500);
    if (r.phase==='battle') {
      deckInvariant(r);
      const k=r.hand.findIndex(id=>card(id).cost<=r.energy);
      if(k<0) endTurn(r);
      else playCard(r,k);
      if (r.phase==='lost') {
        assert.equal(r.hero.hp,0);
        break;
      }
      if (r.phase!=='battle') fights++;
    } else if(r.phase==='reward') {
      if (r.loot!==null) assert.equal(new Set(r.charms).size,r.charms.length);
      takeCard(r,seed%4-1);
    } else if(r.phase==='map') {
      const level=r.route.length;
      enterRoom(r,level===4?0:(seed>>(level-1))&1);
    } else {
      assert.equal(r.phase,'shrine');
      const forge=r.route.length===4 && r.rooms[3][r.route[3]].type==='forge';
      tendShrine(r,forge&&seed%3===0?'remove':seed%2?'heal':'temper',r.deck.findIndex(x=>x<12));
    }
  }
}
console.log('Rules passed. 24 card forms, burn, hold, reshuffle, both Eclipse outcomes, 400 journeys, '+fights+' victories in individual fights.');
