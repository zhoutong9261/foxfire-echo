// Reuse the rules on a private copy. A preview must never advance the real shuffle.
function clearForecast() {
  $('preview')?.replaceChildren();
  document.querySelectorAll('.delta').forEach(el=>el.remove());
}
function forecastAction(btn) {
  const place=$('preview');
  const action=btn.dataset.do;
  const i=Number(btn.dataset.i);
  clearForecast();
  if (!place) return;
  if (action==='target' && !drag) {
    const foe=run.foes[i], next={...foe,step:foe.step+1,stunned:false};
    if (intent(foe)[0]==='rage') next.power+=intent(foe)[1];
    if (next.id===5 && next.step%4===0) next.power+=3;
    place.innerHTML=`<b>${t('Next turn','下回合')} · ${nameOf(Spirits[foe.id])}</b>${tell(next)}<small>${t('Click to target','点击选定目标')}</small>`;
    return;
  }
  const drop=drag?.moving && action==='target';
  if (!drop && !['cast','end'].includes(action)) return;
  const trial=structuredClone(run),ending=action==='end';
  if (drop) trial.aim=i;
  const index=drop?drag.i:i;
  const cues=ending?endTurn(trial):playCard(trial,index);
  const lines=[];
  function change(a,b,index) {
    if (!a.hp) return;
    const parts=[];
    const label=(n,key)=>{if(n) parts.push((n>0?'+':'')+n+' '+key)};
    label(b.hp-a.hp,'HP');
    if (!ending && b.hp) {
      label(b.block-a.block,t('Block','格挡'));
      label(b.burn-a.burn,t('Burn','灼烧'));
    }
    if (parts.length) {
      lines.push(`<div>${nameOf(Spirits[a.id])} &nbsp; <b>${parts.join(' · ')}</b></div>`);
      if(b.hp<a.hp){
        const bar=$('unit'+index)?.querySelector('.hp');
        bar?.insertAdjacentHTML('beforeend',`<em class="delta" style="left:${b.hp/a.max*100}%;width:${(a.hp-b.hp)/a.max*100}%"></em>`);
      }
    }
  }
  change(run.hero,trial.hero,-1);
  run.foes.forEach((f,j)=>change(f,trial.foes[j],j));
  const draw=cues.filter(c=>c[0]==='draw').reduce((n,c)=>n+c[2],0);
  if(draw) lines.push('+'+draw+t(' Draw',' 抽牌'));
  if(cues.some(c=>c[0]==='break')) lines.push(t('Eclipse cancelled','打断吞月'));
  if(!cues.length) lines.push(t('Not enough energy','能量不足'));
  if(ending && trial.hero.hp===run.hero.hp)lines.push(t('No HP lost','不会损失生命'));
  if(!lines.length && !ending)lines.push(t('No cards drawn','未抽到新牌'));
  const hint=ending?t('End turn','结束回合'):drop?t('Release to play','松开出牌'):
    run.held===index?t('Right-click to release','右键取消保留'):t('Right-click to hold','右键留到下回合');
  place.innerHTML=lines.join('')+'<small>'+hint+'</small>';
}
