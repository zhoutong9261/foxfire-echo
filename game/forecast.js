// Simulate the real turn on a private copy, including Echo redirects and burns.
// Never spend a draw, a random number or a combat log entry on the live run.
function clearForecast() {
  $('preview')?.replaceChildren();
  document.querySelectorAll('.delta').forEach(el=>el.remove());
}

function markHealthChange(index, before, after) {
  if (before.hp===after.hp) return;
  const bar=$('unit'+index)?.querySelector('.hp');
  if (!bar) return;
  const delta=document.createElement('em');
  delta.className=after.hp>before.hp?'delta heal':'delta';
  delta.style.left=Math.min(before.hp,after.hp)/before.max*100+'%';
  delta.style.width=Math.abs(after.hp-before.hp)/before.max*100+'%';
  bar.append(delta);
}

function forecastAction(btn) {
  clearForecast();
  const place=$('preview');
  if (!place) return;
  const action=btn.dataset.do;
  const i=Number(btn.dataset.i);
  const keyboard=btn.matches(':focus-visible');
  if (action==='target' && !drag) {
    const next=structuredClone(run);
    const foe=next.foes[i];
    if (!foe?.hp) return;
    enemyAction(next,foe,i,[]);
    const desc=foe.hp?tell(foe):t('Falls to Burn before acting','行动前将被灼烧击败');
    const hint=keyboard?t('Enter to target','回车选定目标'):t('Click to target','点击选定目标');
    place.innerHTML=`<b>${t('Next turn','下回合')} · ${nameOf(Spirits[foe.id])}</b>${foe.hp?'':'<br>'}${desc}<small>${hint}</small>`;
    return;
  }
  const drop=drag?.moving && action==='target';
  const ending=action==='end';
  if (!drop && !ending && action!=='cast') return;

  const trial=structuredClone(run);
  if (drop) trial.aim=i;
  const index=drop?drag.i:i;
  const cues=ending?endTurn(trial):playCard(trial,index);
  const spell=ending?null:card(run.hand[index]);
  const lines=[];
  function change(a,b,slot) {
    if (!a.hp) return;
    const parts=[];
    function label(n,key,color) {
      if (n) parts.push(`<b class="${color}">${n>0?'+':''}${n} ${key}</b>`);
    }
    label(b.hp-a.hp,'HP',b.hp>a.hp?'gain':'loss');
    if (!ending && b.hp && trial.phase==='battle') {
      label(b.block-a.block,t('Block','格挡'),'shield');
      label(b.burn-a.burn,t('Burn','灼烧'),'loss');
    }
    if (parts.length) {
      lines.push(`<div class="row">${nameOf(Spirits[a.id])}<span class="numbers">${parts.join('')}</span></div>`);
      markHealthChange(slot,a,b);
    }
  }
  change(run.hero,trial.hero,-1);
  run.foes.forEach((f,j)=>change(f,trial.foes[j],j));

  let title=ending?t('End turn','结束回合'):nameOf(spell.name);
  if (cues.some(c=>c[0]==='echo')) title+=t(' · Echo',' · 回响');
  if (!cues.length) {
    const missing=spell.cost-run.energy;
    lines.push(`<b class="loss">${t('Need '+missing+' more energy','还差 '+missing+' 点能量')}</b>`);
  } else if (trial.phase==='lost') {
    lines.push(`<b class="loss">${t('Defeat','本局失败')}</b>`);
  } else if (trial.phase!=='battle') {
    lines.push(`<b class="gain">${t('Battle won','战斗胜利')}</b>`);
  } else if (ending) {
    if (trial.hero.hp===run.hero.hp) lines.push(t('No HP lost','不会损失生命'));
  } else {
    const draw=cues.filter(c=>c[0]==='draw').reduce((n,c)=>n+c[2],0);
    const gains=[];
    if (draw) gains.push(t('Draw '+draw,'抽 '+draw+' 张'));
    if (trial.energy>run.energy) gains.push('+'+(trial.energy-run.energy)+t(' Energy',' 能量'));
    if (trial.carry>run.carry) gains.push(t('+'+(trial.carry-run.carry)+' Block next turn','下回合格挡 +'+(trial.carry-run.carry)));
    if (gains.length) lines.push(`<div class="gain">${gains.join(' · ')}</div>`);
    if (cues.some(c=>c[0]==='break')) lines.push(`<b>${t('Eclipse cancelled','打断吞月')}</b>`);
    if (!lines.length) lines.push(t('No cards drawn','未抽到新牌'));
  }

  const release=run.held===index;
  const command=keyboard?'Shift + '+(index+1):t('Right-click','右键');
  const hint=ending?t('Space to confirm','按空格确认'):
    drop?(cues.length?t('Release to play','松开出牌'):t('Release to cancel','松开取消')):
    command+(release?t(' to release','取消保留'):t(' to hold','留到下回合'));
  place.innerHTML=`<span class="prediction">${title}</span>${lines.join('')}<small>${hint}</small>`;
}

document.addEventListener('focusin',e=>{
  if (!busy && !panel && run.phase==='battle' && e.target.matches('button:focus-visible')) forecastAction(e.target);
});
document.addEventListener('focusout',e=>{
  if (e.target.closest('#stage')) clearForecast();
});
