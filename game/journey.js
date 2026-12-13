// Only the seed and the player's decisions influence a run. Effects use a different RNG.
function shuffle(run, items) {
  const result = items.slice();
  for (let end = result.length - 1; end > 0; end--) {
    run.rng = (Math.imul(run.rng, 1664525) + 1013904223) >>> 0;
    const swap = Math.floor(run.rng * (end + 1) / 4294967296);
    [result[swap], result[end]] = [result[end], result[swap]];
  }
  return result;
}

function buildRoute(run) {
  const huntingParty = shuffle(run, [1, 2, 3]);
  const [first, second] = shuffle(run, [0, 1, 2, 3]);
  const start = { type: 'battle', name: ['Moonlit Pass','月见关'], team: [1, 2] };
  const springs = { type: 'rest', name: ['Hot Springs','温泉'] };
  const stag = { type: 'elite', name: ['Stag Trial','鹿神试炼'], team: [4], charm: first };
  const marsh = { type: 'battle', name: ['Lantern Marsh','灯沼'], team: [3, 2] };
  const ridge = { type: 'battle', name: ['Misty Ridge','雾岭'], team: [1, 4] };
  const forge = { type: 'forge', name: ['Spirit Forge','灵火锻坊'] };
  const hunt = { type: 'elite', name: ['Wild Hunt','百鬼夜行'], team: [4, huntingParty[0]], charm: second };
  const crown = { type: 'boss', name: ['Eclipse Keep','蚀月天守'], team: [5] };
  const route = [
    [start],
    shuffle(run, [springs, stag]),
    shuffle(run, [marsh, ridge]),
    shuffle(run, [forge, hunt]),
    [crown]
  ];
  if (run.night) {
    for (const room of route.flat()) {
      if (!room.team || room.type === 'boss') continue;
      room.offsets = {};
      for (const spirit of room.team) {
        room.offsets[spirit] = shuffle(run, [0, 1, 2])[0];
      }
    }
  }
  return route;
}

function newJourney(seed, night = false) {
  const run = {
    seed, rng: seed, night, phase: 'map',
    hero: { id: 0, hp: 52, max: 52, block: 0 },
    route: [], charms: [], foes: [],
    deck: [0, 0, 0, 1, 1, 1, 2, 3, 4, 5],
    stats: { wins: 0, plays: 0, echoes: 0, turns: 0 }
  };
  run.rooms = buildRoute(run);
  enterRoom(run, 0);
  return run;
}

function currentRoom(run) {
  const floor = run.route.length - 1;
  return run.rooms[floor][run.route[floor]];
}

function enterRoom(run, index) {
  if (run.phase !== 'map') return;
  const next = run.rooms[run.route.length]?.[index];
  if (!next) return;
  run.route.push(index);
  if (next.team) startBattle(run, next);
  else run.phase = 'shrine';
}

function earnReward(run) {
  run.stats.wins++;
  run.hero.block = 0;
  if (run.route.length === run.rooms.length) {
    run.phase = 'won';
    return;
  }
  const room = currentRoom(run);
  const trial = room.type === 'elite';
  run.loot = trial ? room.charm : null;
  if (trial) run.charms.push(room.charm);
  // Offer a damage card, a defensive option and a way to cycle the deck.
  const attack = shuffle(run, [2, 5, 7, 8])[0];
  const defense = shuffle(run, [6, 9, 11])[0];
  const cycle = shuffle(run, [3, 4, 10])[0];
  run.offer = [trial ? attack + 12 : attack, defense, cycle];
  run.phase = 'reward';
}

function healHero(run, amount) {
  const hero = run.hero;
  hero.hp = Math.min(hero.hp + amount, hero.max);
}

function takeCard(run, index) {
  if (run.phase !== 'reward') return;
  if (index === -1) healHero(run, 5);
  else if (run.offer[index] !== undefined) run.deck.push(run.offer[index]);
  else return;
  run.phase = 'map';
}

function tendShrine(run, choice, index) {
  if (run.phase !== 'shrine') return;
  const id = run.deck[index];
  if (choice === 'heal') healHero(run, 18);
  else if (choice === 'temper' && id < 12) run.deck[index] = id + 12;
  else if (choice === 'remove' && id !== undefined && currentRoom(run).type === 'forge') {
    run.deck.splice(index, 1);
  } else return;
  run.phase = 'map';
}
