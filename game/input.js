function fitStage() {
  const scale=Math.min(innerWidth/1280,innerHeight/800);
  $('game').style.transform=`scale(${scale}) translate(-50%,-50%)`;
}
function restart(seed=crypto.getRandomValues(new Uint32Array(1))[0], night=false) {
  panel='';
  run=newJourney(seed, night);
  $('effects').replaceChildren();
  $('toast').textContent='';
  display();
}
function togglePanel(name) {
  if(panel===name) panel='';
  else panel=name;
}
function interact(action,i) {
  if (busy) return;
  $('toast').textContent='';
  if (action==='lang') {cn=!cn;save('lang',cn?'zh':'en');}
  else if (action==='sound') {muted=!muted;save('sound',muted?'off':'on');Sound.setMuted(muted);}
  else if (['deck','guide','reset','route'].includes(action)) {
    if (action==='route' && run.phase==='map') panel='';
    else togglePanel(action);
  }
  else if (action==='close') panel='';
  else if (action==='new' || action==='retry' || action==='night') {
    if (action==='retry') restart(run.seed, run.night);
    else restart(undefined, action==='night');
    return;
  }
  else if (action==='log' && (run.phase==='battle'||panel==='log')) togglePanel('log');
  else if (panel) {
    if (['temper','remove'].includes(panel) && action==='choose') {
      tendShrine(run,panel,i);panel='';
    } else return;
  }
  else if (run.phase==='battle') {
    switch(action) {
      case 'target':
        if (!run.foes[i]?.hp) return;
        run.aim=i;
        break;
      case 'hold':
        if (run.hand[i]===undefined) return;
        run.held=run.held===i?-1:i;
        break;
      case 'cast':
        if(run.hand[i]===undefined) return;
        if(card(run.hand[i]).cost>run.energy) {toast(t('Not enough energy','能量不足'));return;}
        showAction(playCard(run,i));return;
      case 'end': showAction(endTurn(run));return;
      case 'draw': case 'discard': panel=action;break;
      default:return;
    }
  } else if(action==='reward') takeCard(run,i);
  else if(action==='go') enterRoom(run,i);
  else if(action==='heal') tendShrine(run,'heal');
  else if(['temper','remove'].includes(action)) panel=action;
  else return;
  Sound.play(action==='go'?'turn':action==='reward'||action==='choose'?'chime':'pick');
  display();
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-do]');
  if (!btn || drag?.moving) return;
  interact(btn.dataset.do,Number(btn.dataset.i));
});
document.addEventListener('pointerover',e=>{
  const btn=e.target.closest('button');
  if (!btn || btn.contains(e.relatedTarget) || busy) return;
  Sound.play('hover');
  if(!panel && run.phase==='battle') forecastAction(btn);
});
document.addEventListener('pointerout',e=>{
  const btn=e.target.closest('button');
  if(btn && !btn.contains(e.relatedTarget)) clearForecast();
});
document.addEventListener('contextmenu',e=>{
  const btn=e.target.closest('[data-do=cast]');
  if(btn) {
    e.preventDefault();
    if(!drag) interact('hold',Number(btn.dataset.i));
  }
});
let drag;
document.addEventListener('pointerdown',e=>{
  Sound.unlock();
  const btn=e.target.closest('[data-do=cast]');
  if (!btn||busy||panel||e.button!==0) return;
  drag={btn,base:btn.style.cssText,i:Number(btn.dataset.i),x:e.clientX,y:e.clientY};
});
document.addEventListener('pointermove',e=>{
  if (!drag) return;
  const scale=$('game').getBoundingClientRect().width/1280;
  const dx=(e.clientX-drag.x)/scale,dy=(e.clientY-drag.y)/scale;
  if (!drag.moving && Math.hypot(dx,dy)<12) return;
  drag.moving=true;
  Object.assign(drag.btn.style,{pointerEvents:'none',zIndex:'10',translate:dx+'px '+dy+'px',opacity:'.68'});
});
document.addEventListener('pointerup',e=>{
  if (!drag) return;
  if (drag.moving) {
    const target=e.target.closest('[data-do=target]');
    const index=drag.i;
    const ok=target && run.phase==='battle' && !busy && !panel;
    drag.btn.style.cssText=drag.base;
    if(ok && run.energy>=card(run.hand[index]).cost) {
      run.aim=Number(target.dataset.i);
      interact('cast',index);
    } else display();
  }
  drag=null;
});
function cancelDrag(){if(drag){drag=null;display();}}
window.addEventListener('blur',cancelDrag);
window.addEventListener('pointercancel',cancelDrag);
document.addEventListener('keydown',e=>{
  if (e.ctrlKey||e.altKey||e.metaKey) return;
  if (e.key===' ' && !panel && run.phase==='battle') e.preventDefault();
  if (busy||e.repeat||drag) return;
  Sound.unlock();
  const key=e.key.toLowerCase();
  const keys={h:'guide',d:'deck',a:'route',m:'sound',r:'reset',l:'log',escape:panel?'close':'guide'};
  if(keys[key]) {e.preventDefault();interact(keys[key]);return;}
  if(panel) return;
  const digit=e.code.startsWith('Digit')?Number(e.code.slice(-1))-1:Number(key)-1;
  if (run.phase==='battle') {
    if(key===' ') {e.preventDefault();interact('end');}
    else if (['arrowright','arrowleft'].includes(key)) interact('target',1-run.aim);
    else if (digit>=0) interact(e.shiftKey?'hold':'cast',digit);
  } else if (digit>=0 && digit<3) {
    if(run.phase==='reward') interact('reward',digit);
    else if(run.phase==='map' && digit<2) interact('go',digit);
  }
});
window.addEventListener('resize',fitStage);
fitStage();
scatterFireflies();
Sound.setMuted(muted);
restart();
