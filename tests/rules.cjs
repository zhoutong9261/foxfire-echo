// Run from any directory with node --test tests/rules.cjs. Load the same scripts as Chrome.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const source = ['cards','journey','battle'].map(f => readFileSync(join(__dirname,'../game',f+'.js'),'utf8')).join('\n');
const {newJourney,playCard,endTurn,enterRoom,takeCard,tendShrine,startBattle,intent,card,incomingDamage} =
  runInNewContext(source+'\n;({newJourney,playCard,endTurn,enterRoom,takeCard,tendShrine,startBattle,intent,card,incomingDamage})');

function checkBattle(r) {
  const sorted = xs => [...xs].sort((a,b) => a-b);
  assert.deepEqual(sorted([...r.hand,...r.draw,...r.discard,...r.vanished]),sorted(r.deck));
  assert.ok(r.energy>=0 && r.hand.length<=7 && r.charge>=0 && r.charge<=2);
  assert.ok(r.held>=-1 && r.held<r.hand.length);
  for (const unit of [r.hero,...r.foes]) assert.ok(unit.hp>=0 && unit.hp<=unit.max && unit.block>=0);
}

test('Cinder → Bell → echoed Lotus clears Nightwing and spends exactly three energy', () => {
  const r = newJourney(123);
  assert.deepEqual([...r.hand],[0,1,2,3,5]);
  playCard(r,2); playCard(r,2);
  assert.equal(r.charge,2);
  playCard(r,2);
  assert.deepEqual([r.foes[0].hp,r.foes[1].hp,r.energy,r.vanished[0]],[0,15,0,3]);
  const snapshot = JSON.stringify(r);
  assert.equal(playCard(r,0).length,0);
  assert.equal(JSON.stringify(r),snapshot);
  checkBattle(r);
});

// Independent expectations for each rank. Check the actual state, not just the effect cues.
const effects = [
  ['Ember Claw',  1, 7,10, n => ({hit:n})],
  ['Spirit Veil', 1, 7,10, n => ({block:n})],
  ['Cinder Seal', 1, 4, 6, n => ({hit:3,burn:n})],
  ['Echo Bell',   0, 1, 2, n => ({draw:n,vanish:true})],
  ['Gale Step',   1, 5, 8, n => ({hit:n,draw:1})],
  ['Flame Lotus', 2, 8,11, (n,fire) => ({hit:n+(fire?6:0),other:n})],
  ['Koi Mirror',  1, 5, 8, (n,fire) => ({block:n+(fire?5:0)})],
  ['Twin Moons',  1, 4, 6, n => ({hit:2*n})],
  ['Wildfire',    2,13,18, n => ({hit:n,double:true})],
  ['Tide Gate',   2,12,16, n => ({block:n,carry:4})],
  ['Paper Wings', 0, 1, 2, n => ({energy:1,draw:n,vanish:true})],
  ['Bloom',       1, 4, 6, n => ({block:n,heal:n,vanish:true})]
];
effects.forEach(([name,cost,base,plus,effect],kind) => {
  test(name+' at both ranks, with and without Burn and Echo', () => {
    for (const id of [kind,kind+12]) for (const fire of [0,3]) for (const repeats of [1,2]) {
      const r = newJourney(42), [a,b] = r.foes;
      a.hp=a.max=b.hp=b.max=100;
      a.burn=fire;
      r.hero.hp=20;
      r.charge=repeats===2 ? 2 : 0;
      r.deck[r.deck.indexOf(r.hand[0])]=r.hand[0]=id;
      const e = effect(id>=12?plus:base,fire);
      const total = key => (e[key]||0)*repeats;
      const cues = playCard(r,0);
      assert.equal(cues.some(c=>c[0]==='echo'),repeats===2);
      assert.equal(r.energy,3-cost+total('energy'));
      assert.deepEqual([100-a.hp,100-b.hp],[total('hit'),total('other')]);
      assert.equal(a.burn,e.double ? fire*2**repeats : fire+total('burn'));
      assert.deepEqual([r.hero.block,r.hero.hp,r.carry],[total('block'),20+total('heal'),total('carry')]);
      assert.equal(r.hand.length,Math.min(7,4+total('draw')));
      assert.deepEqual([...(e.vanish?r.vanished:r.discard)],[id]);
      checkBattle(r);
      if (e.carry) { endTurn(r); assert.deepEqual([r.hero.block,r.carry],[total('carry'),0]); }
    }
  });
});

test('Hold tracks index changes, releases on play and preserves deck size across reshuffles', () => {
  const r = newJourney(0);
  r.held=2;
  playCard(r,0);
  assert.equal(r.held,1);
  endTurn(r);
  assert.deepEqual([r.hand[0],r.hand.length,r.held],[2,5,-1]);
  r.held=0;
  playCard(r,0);
  assert.equal(r.held,-1);
  endTurn(r);
  assert.equal(r.discard.length,0);
  assert.equal(r.hand.length,5);
  checkBattle(r);
});

test('If the first cast kills, the free repeat strikes the next living target', () => {
  const r = newJourney(4);
  r.foes[0].hp=1;
  r.charge=2;
  playCard(r,0);
  assert.deepEqual([r.aim,r.foes[0].hp,r.foes[1].hp],[1,0,24]);
});

test('Burn bypasses expired Block and kills before an enemy can attack', () => {
  const r = newJourney(1), foe = r.foes[0];
  foe.hp=foe.burn=7;
  foe.block=9;
  assert.equal(incomingDamage(r),0);
  endTurn(r);
  assert.deepEqual([r.hero.hp,foe.hp],[52,0]);
});

test('Charms charge and energize once, guard once per Echo, boost every burning hit', () => {
  const r = newJourney(5);
  r.charms=[0,1,2,3];
  r.route.push(0,0,0,0);
  r.deck=Array(10).fill(7);
  startBattle(r,r.rooms[4][0]);
  assert.deepEqual([r.charge,r.energy],[1,4]);
  const f = r.foes[0];
  f.burn=1;
  playCard(r,0); playCard(r,0);
  assert.deepEqual([f.max-f.hp,r.hero.block],[36,4]);
  endTurn(r);
  assert.equal(r.energy,3);
});

test('Nightfall varies the teaching hand and increases pressure', () => {
  const hands = new Set(), patterns = new Set();
  for (let seed=0;seed<32;seed++) {
    const r = newJourney(seed,true);
    assert.ok(r.foes[0].max>newJourney(seed).foes[0].max);
    hands.add(r.hand.join());
    patterns.add(JSON.stringify(r.foes.map(intent)));
  }
  assert.ok(hands.size>1 && patterns.size>1);
});

// Mix first-playable runs with a second policy that can survive both elite encounters.
function choosePlay(r) {
  const usable = id => card(id).cost<=r.energy;
  if (r.seed<200) return r.hand.findIndex(usable);
  const [a,b] = r.foes;
  if (b?.hp && (a.hp<=a.burn || b.hp<a.hp)) r.aim=1;
  const guard = incomingDamage(r)-r.hero.block>=5 ? [6,1] : [];
  for (const kind of [10,3,11,...guard,2,8,7,4,5,0,6,1,9]) {
    const slot = r.hand.findIndex(id => id%12===kind && usable(id));
    if (slot>=0) return slot;
  }
  return -1;
}

for (const night of [false,true]) {
  const mode = night?'Nightfall':'Standard';
  test(mode+' Eclipse can be interrupted by Echo and returns stronger on turn six', () => {
    const r = newJourney(7,night);
    r.route.push(0,0,0,0);
    r.deck=Array(10).fill(0);
    startBattle(r,r.rooms[4][0]);
    endTurn(r);
    assert.equal(intent(r.foes[0])[0],'eclipse');
    const damage = incomingDamage(r), exposed = structuredClone(r);
    if (!night) assert.equal(damage,28);
    r.charge=2;
    playCard(r,0);
    assert.equal(intent(r.foes[0])[0],'stun');
    assert.equal(incomingDamage(r),0);
    endTurn(r); endTurn(exposed);
    assert.equal(r.hero.hp-exposed.hero.hp,damage);
    assert.equal(intent(r.foes[0])[0],'guard');
    for (let i=0;i<3;i++) { r.hero.block=50; endTurn(r); }
    assert.deepEqual([...intent(r.foes[0])],['eclipse',damage+3]);
  });

  test(mode+' 400 seeded journeys cover all room paths, rewards and shrine choices', t => {
    const paths = new Set(), shrines = new Set(), charms = new Set(), offers = new Set();
    let wins=0, fights=0;
    for (let seed=0;seed<400;seed++) {
      const r = newJourney(seed,night);
      assert.deepEqual(r,newJourney(seed,night));
      for (let n=0; !['won','lost'].includes(r.phase); n++) {
        assert.ok(n<500,'stalled seed '+seed);
        if (r.phase==='battle') {
          checkBattle(r);
          const k = choosePlay(r);
          if (k<0) endTurn(r); else playCard(r,k);
        } else if (r.phase==='reward') {
          assert.equal(new Set(r.offer).size,3);
          if (r.loot!==null) {
            assert.equal(r.loot,r.charms.at(-1));
            assert.equal(new Set(r.charms).size,r.charms.length);
            assert.ok(r.offer[0]>=12);
            charms.add(r.loot);
          }
          const pick = (seed>>3)%4-1, deck = [...r.deck], hp = r.hero.hp;
          offers.add(r.offer.join());
          if (pick>=0) deck.push(r.offer[pick]);
          takeCard(r,pick);
          assert.deepEqual([...r.deck],deck);
          assert.equal(r.hero.hp,Math.min(r.hero.max,hp+(pick<0?5:0)));
          assert.equal(r.phase,'map');
        } else if (r.phase==='map') {
          const level = r.route.length;
          enterRoom(r,level===4?0:(seed>>(level-1))&1);
        } else {
          assert.equal(r.phase,'shrine');
          const forge = r.route.length===4;
          const action = ['heal','temper',forge?'remove':'temper'][seed%3];
          const deck = [...r.deck], i = deck.findIndex(x=>x<12), hp = r.hero.hp;
          if (action==='remove') deck.splice(i,1);
          if (action==='temper') deck[i]+=12;
          shrines.add(action);
          tendShrine(r,action,i);
          assert.deepEqual([...r.deck],deck);
          assert.equal(r.hero.hp,Math.min(r.hero.max,hp+(action==='heal'?18:0)));
          assert.equal(r.phase,'map');
        }
      }
      if (r.route.length===5) paths.add(r.route.map((j,i)=>r.rooms[i][j].name[0]).join('/'));
      if (r.phase==='won') { wins++; assert.equal(r.route.length,5); }
      else assert.equal(r.hero.hp,0);
      fights+=r.stats.wins;
    }
    t.diagnostic(wins+' wins, '+fights+' battles cleared, '+paths.size+' routes to the boss');
    assert.deepEqual([paths.size,shrines.size,charms.size],[8,3,4]);
    assert.ok(wins>0 && wins<400 && offers.size>1);
  });
}
