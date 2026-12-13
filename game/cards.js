// Card ids 12–23 are the tempered forms. Both the rules and the text use these values.
const Cards = [
  ['Ember Claw','焰爪',       'fire',1, 7,10, 'Deal # damage.', '造成 # 点伤害。'],
  ['Spirit Veil','灵幕',      'tide',1, 7,10, 'Gain # Block.', '获得 # 点格挡。'],
  ['Cinder Seal','烬符',      'fire',1, 4, 6, 'Deal 3 damage.\nApply # Burn.', '造成 3 点伤害。\n施加 # 层灼烧。'],
  ['Echo Bell','回音铃',      'sun', 0, 1, 2, 'Draw #.\nVanish.', '抽 # 张牌。\n消散。'],
  ['Gale Step','逐风',        'tide',1, 5, 8, 'Deal # damage.\nDraw 1.', '造成 # 点伤害。\n抽 1 张牌。'],
  ['Flame Lotus','火莲',      'fire',2, 8,11, 'Hit all for #.\n+6 vs burning.', '全体受到 # 点伤害。\n对灼烧目标额外 +6。'],
  ['Koi Mirror','鲤镜',       'tide',1, 5, 8, 'Gain # Block.\n+5 if any Burn.', '获得 # 点格挡。\n场上有灼烧时额外 +5。'],
  ['Twin Moons','双月',       'moon',1, 4, 6, 'Deal # damage\ntwice.', '造成两次\n# 点伤害。'],
  ['Wildfire','野火',         'fire',2,13,18, 'Deal # damage.\nDouble Burn.', '造成 # 点伤害。\n灼烧层数翻倍。'],
  ['Tide Gate','潮之门',      'tide',2,12,16, 'Gain # Block.\n4 more next turn.', '获得 # 点格挡。\n下回合再获得 4 点。'],
  ['Paper Wings','纸鹤',      'sun', 0, 1, 2, '+1 energy. Draw #.\nVanish.', '能量 +1，抽 # 张牌。\n消散。'],
  ['Bloom','花信',            'moon',1, 4, 6, '# Block. Heal #.\nVanish.', '格挡 #，治疗 #。\n消散。']
];
function card(id) {
  const kind = id % 12, plus = id >= 12;
  const [en,zh,suit,cost,base,boost,desc,cn] = Cards[kind];
  const value = plus ? boost : base, sign = plus ? ' +' : '';
  return {kind, plus, suit, cost, value, vanish:[3,10,11].includes(kind),
    name:[en+sign,zh+sign], desc:[desc,cn].map(s=>s.replaceAll('#',value))};
}
const Charms = [
  ['Dawn Bell','晨铃','Start each battle with 1 Echo charge.','每场战斗开始时获得一格回响。'],
  ['Jade Scale','玉鳞','Every Echo also gives 4 Block.','每次回响再获得 4 点格挡。'],
  ['Sun Knot','日结','Start each battle with 1 extra energy.','每场战斗首回合额外获得一点能量。'],
  ['Fire Opal','火玉','Each hit deals 2 more damage to burning foes.','每次命中灼烧目标额外造成 2 点伤害。']
];
const Spirits = [
  ['Yuki','小雪'],
  ['Nightwing','夜鸦', 20, [['hit',7], ['guard',5], ['hit',10]]],
  ['Ash Oni','灰烬鬼', 31, [['guard',6], ['hit',12], ['hit',8]]],
  ['Wickling','灯妖', 25, [['hit',6], ['rage',3], ['hit',8]]],
  ['Mist Stag','雾中鹿', 47, [['hit',10], ['guard',9], ['hit',15]]],
  ['The Hollow Crown','噬月王', 108, [['hit',13], ['eclipse',28], ['guard',10], ['hit',18]]]
];
function intent(foe) {
  if (foe.stunned) return ['stun',0];
  const pattern = Spirits[foe.id][3];
  const [kind,base] = pattern[foe.step % pattern.length];
  const bonus = kind === 'hit' || kind === 'eclipse' ? foe.power : 0;
  return [kind,base+bonus];
}

// Spell effects emit one cue per hit. Guard is applied before the next actor moves.
function resolveCard(run, spell, events) {
  const amount = spell.value;
  const enemy = run.foes[run.aim];
  function strike(base, index = run.aim) {
    const target = run.foes[index];
    if (target.hp === 0) return;
    const opal = target.burn && run.charms.includes(3);
    const damage = absorb(target, base + (opal ? 2 : 0));
    events.push(['strike', index, damage]);
  }
  function protect(points) {
    run.hero.block += points;
    events.push(['guard', -1, points]);
  }
  function kindle(stacks) {
    if (enemy.hp > 0 && stacks > 0) {
      enemy.burn += stacks;
      events.push(['burn', run.aim, stacks]);
    }
  }
  function draw(requested) {
    const drawn = drawHand(run, requested);
    if (drawn > 0) events.push(['draw', -1, drawn]);
  }
  switch (spell.kind) {
    case 0: strike(amount); break;
    case 1: protect(amount); break;
    case 2:
      strike(3);
      kindle(amount);
      break;
    case 3: draw(amount); break;
    case 4:
      strike(amount);
      draw(1);
      break;
    case 5:
      run.foes.forEach((target, i) => strike(amount + (target.burn ? 6 : 0), i));
      break;
    case 6: {
      const flame = run.foes.some(target => target.hp > 0 && target.burn > 0);
      protect(amount + (flame ? 5 : 0));
      break;
    }
    case 7:
      strike(amount);
      strike(amount);
      break;
    case 8:
      strike(amount);
      kindle(enemy.burn);
      break;
    case 9:
      protect(amount);
      run.carry += 4;
      break;
    case 10:
      run.energy++;
      draw(amount);
      events.push(['spark', -1, 1]);
      break;
    case 11: {
      protect(amount);
      const healed = Math.min(amount, run.hero.max - run.hero.hp);
      run.hero.hp += healed;
      if (healed) events.push(['heal', -1, healed]);
      break;
    }
  }
}
