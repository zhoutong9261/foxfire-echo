// Combat is deterministic. A single cast or pass returns a list of cues for the stage.
// Keep rule decisions here so a hover preview can play the same action on a copy.
function summonSpirit(id, room, depth, night) {
  const leader = room.type === 'boss';
  const trial = room.type === 'elite';
  const health = Spirits[id][2] + (leader ? 0 : (depth - 1) * 3) + (trial ? 6 : 0);
  const max = night ? Math.ceil(health * 1.2) : health;
  const power = (leader ? 0 : Math.floor(depth / 2)) + (night ? 2 : 0);
  // Nightfall starts each ordinary foe at a seeded point in its pattern.
  const step = night && !leader ? room.offsets[id] : 0;
  return { id, step, max, hp: max, power, burn: 0, block: 0, stunned: false };
}

function startBattle(run, room) {
  const depth = run.route.length;
  run.phase = 'battle';
  run.foes = room.team.map(id => summonSpirit(id, room, depth, run.night));
  run.hero.block = 0;
  run.aim = 0;
  run.held = -1;
  run.turn = 1;
  run.carry = 0;
  run.charge = run.charms.includes(0) ? 1 : 0;
  run.energy = run.charms.includes(2) ? 4 : 3;
  run.draw = shuffle(run, run.deck);
  run.hand = [];
  run.discard = [];
  run.vanished = [];
  run.combatLog = [];
  if (depth === 1 && !run.night) {
    // A repeatable first puzzle. All later hands depend on the seed and draft.
    for (const id of [0, 1, 2, 3, 5]) {
      const at = run.draw.indexOf(id);
      if (at !== -1) run.hand.push(...run.draw.splice(at, 1));
    }
  }
  drawHand(run, 5 - run.hand.length);
}

function drawHand(run, requested) {
  let count = 0;
  while (count < requested && run.hand.length < 7) {
    if (!run.draw.length && run.discard.length) {
      run.draw = shuffle(run, run.discard);
      run.discard.length = 0;
    }
    if (!run.draw.length) break;
    run.hand.push(run.draw.pop());
    count++;
  }
  return count;
}

function liveTarget(run) {
  if (run.foes[run.aim]?.hp > 0) return run.foes[run.aim];
  run.aim = run.foes.findIndex(foe => foe.hp > 0);
  return run.foes[run.aim];
}

function absorb(unit, amount) {
  const blocked = Math.min(unit.block, amount);
  const lost = Math.min(unit.hp, amount - blocked);
  unit.block -= blocked;
  unit.hp -= lost;
  return lost;
}

function triggerEcho(run, spell, events) {
  run.stats.echoes++;
  events.push(['echo', -1, 2]);
  if (run.charms.includes(1)) {
    run.hero.block += 4;
    events.push(['guard', -1, 4]);
  }
  for (const [index, foe] of run.foes.entries()) {
    if (foe.hp && intent(foe)[0] === 'eclipse') {
      foe.stunned = true;
      events.push(['break', index, 0]);
    }
  }
  // If the first cast killed its target, redirect the free repeat to the next foe.
  if (liveTarget(run)) resolveCard(run, spell, events);
}

function recordAction(run, events) {
  run.combatLog.push({ turn: run.turn, events });
  if (run.combatLog.length > 40) run.combatLog.shift();
  return events;
}

function playCard(run, index) {
  if (run.phase !== 'battle' || !Number.isInteger(index) || index < 0 || index >= run.hand.length) return [];
  const id = run.hand[index];
  const spell = card(id);
  if (spell.cost > run.energy) return [];

  run.energy -= spell.cost;
  run.stats.plays++;
  run.hand.splice(index, 1);
  if (index === run.held) run.held = -1;
  if (index < run.held) run.held--;

  const events = [['play', index, id]];
  run.charge = (run.charge + 1) % 3;
  resolveCard(run, spell, events);
  if (run.charge === 0) triggerEcho(run, spell, events);

  // A card in flight never enters a reshuffle caused by its own draw.
  const destination = spell.vanish ? run.vanished : run.discard;
  destination.push(id);
  if (!liveTarget(run)) earnReward(run);
  return recordAction(run, events);
}

function enemyAction(run, foe, index, events) {
  if (foe.hp === 0) return;
  foe.block = 0;
  if (foe.burn > 0) {
    const damage = absorb(foe, foe.burn);
    foe.burn--;
    events.push(['scorch', index, damage]);
    if (foe.hp === 0) return;
  }

  const [kind, amount] = intent(foe);
  switch (kind) {
    case 'guard':
      foe.block = amount;
      events.push(['guard', index, amount]);
      break;
    case 'rage':
      foe.power += amount;
      events.push(['rage', index, amount]);
      break;
    case 'hit':
    case 'eclipse':
      events.push(['hurt', -1, absorb(run.hero, amount), index]);
      break;
  }
  foe.stunned = false;
  foe.step++;
  if (foe.id === 5 && foe.step % 4 === 0) foe.power += 3;
}

function endTurn(run) {
  if (run.phase !== 'battle') return [];
  const events = [['turn', -1, 0]];
  run.stats.turns++;
  const reserve = run.held >= 0 ? run.hand.splice(run.held, 1) : [];
  run.discard.push(...run.hand);
  run.held = -1;
  run.hand = reserve;
  for (const [i, foe] of run.foes.entries()) {
    enemyAction(run, foe, i, events);
    if (run.hero.hp === 0) {
      run.phase = 'lost';
      break;
    }
  }
  recordAction(run, events);
  if (run.phase === 'lost') return events;
  if (!liveTarget(run)) {
    earnReward(run);
    return events;
  }
  run.hero.block = run.carry;
  run.carry = 0;
  run.energy = 3;
  run.turn++;
  drawHand(run, 5 - run.hand.length);
  return events;
}

function incomingDamage(run) {
  let total = 0;
  for (const foe of run.foes) {
    if (foe.hp <= foe.burn) continue;
    const [action, amount] = intent(foe);
    if (action === 'hit' || action === 'eclipse') total += amount;
  }
  return total;
}
