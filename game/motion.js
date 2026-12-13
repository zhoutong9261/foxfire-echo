const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function scatterFireflies() {
  if (reduced) return;
  for(let i=0;i<38;i++) {
    const dot=document.createElement('span');
    const x=Math.random()*1280,y=210+Math.random()*285;
    dot.style.cssText=`position:absolute;left:${x}px;top:${y}px;background:#ffffcd;border-radius:50%;width:3px;height:3px;box-shadow:0 0 6px 1px #ffae27`;
    $('embers').append(dot);
    dot.animate([{opacity:0},{transform:'translate(18px,-46px)',opacity:1},{transform:'translate(-11px,-111px)',opacity:0}],
      {duration:3500+Math.random()*6500,delay:-Math.random()*9000,iterations:Infinity});
  }
}
function floatText(x,y,label,color,delay=0) {
  const pop=document.createElement('span');
  pop.textContent=label;
  pop.style.cssText=`position:absolute;left:${x}px;top:${y}px;white-space:nowrap;translate:-50% 0;font:bold 34px var(--serif);text-shadow:0 3px 3px #000,0 -1px 2px #000,0 0 9px #000;color:${color}`;
  $('effects').append(pop);
  pop.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'translateY(-18px) scale(1.23)',offset:.22},
    {opacity:1,transform:'translateY(-40px)',offset:.65},{opacity:0,transform:'translateY(-68px)'}],
    {duration:850,delay,fill:'both'}).onfinish=()=>pop.remove();
}
const wait=delay=>new Promise(done=>setTimeout(done,delay));
let toastTimer;
function toast(message) {
  $('toast').textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').textContent='',1450);
}
function burst(x,y,col) {
  if (reduced) return;
  const spark=document.createElement('div');
  spark.style.cssText=`position:absolute;left:${x}px;top:${y}px;translate:-50% -50%;width:145px;height:15px;border-radius:100%;background:#fff;box-shadow:0 0 18px 7px ${col},0 0 30px ${col}`;
  $('effects').append(spark);
  spark.animate([{transform:'rotate(-35deg) scale(0)'},{transform:'rotate(-35deg) scale(1.4)',offset:.42},{opacity:0,transform:'rotate(-35deg) scale(2,.2)'}],220).onfinish=()=>spark.remove();
}
function cue([kind,i,n,attacker],offset) {
  const unit=$('unit'+i), x=unit?.offsetLeft??550;
  if (kind==='echo') {Sound.play('echo'); floatText(524,335,t('Echo ×2','回响 ×2'),'#ffe487');return;}
  if (kind==='turn') {Sound.play('turn');return;}
  const hit=['strike','hurt','scorch'].includes(kind);
  const color={burn:'#ff9a43',rage:'#ffa6ff',heal:'#baff95',draw:'#ffecaa',break:'#ffe872',guard:'#a1ffff',spark:'#70ddff'}[kind]||'#fff2cd';
  const label=hit?(n?'−'+n:t('Blocked','格挡')):{
    guard:'+'+n+t(' Block',' 格挡'),burn:'+'+n+t(' Burn',' 灼烧'),rage:'+'+n+t(' Power',' 攻击'),
    draw:'+'+n+t(' Draw',' 抽牌'),heal:'+'+n+' HP',break:t('Interrupted','打断'),spark:'+1'+t(' Energy',' 能量')
  }[kind];
  Sound.play(({heal:'chime',rage:'burn',scorch:'burn'})[kind]||kind);
  if (attacker!==undefined && !reduced) {
    $('unit'+attacker)?.querySelector('.spirit')?.animate([{transform:'translateX(-48px)'},{transform:'none'}],240);
  }
  if (hit && unit) {
    burst(x,290,'#ff672b');
    if (!reduced) unit.querySelector('.spirit').animate([{filter:'brightness(2.7)',transform:'translateX(0)'},{transform:'translateX(13px)'},{transform:'translateX(-7px)'},{transform:'none'}],225);
  }
  if(label) floatText(x+offset*28,268+offset*35,label,color);
}
async function showAction(events) {
  if (!events.length) return;
  clearForecast();
  busy=true;
  const turning=events[0][0]==='turn';
  if (turning) $('stage').querySelector('.hand').style.opacity=.35;
  let counters={};
  for (const event of events) {
    const [kind,i]=event;
    if (kind==='play') {
      Sound.play('pick');
      const el=$('stage').querySelector('[data-do=cast][data-i="'+i+'"]');
      el?.animate([{translate:'0 0'},{translate:'0 -90px',scale:.64,opacity:0}],{duration:180,fill:'forwards'});
      if(!reduced) $('unit-1')?.querySelector('.spirit').animate([{transform:'none'},{transform:'translateX(32px)'},{transform:'none'}],200);
      continue;
    }
    if ((turning&&kind!=='turn')||kind==='echo') await wait(reduced?0:190);
    if (kind==='echo') counters={};
    else if (counters[i] && kind==='strike' && !reduced) await wait(85);
    const offset=(counters[i]||0);
    cue(event,offset);
    counters[i]=offset+1;
  }
  await wait(reduced?40:run.phase!=='battle'?370:turning?245:156);
  display();
  busy=false;
  if (run.phase!=='battle') Sound.play(run.phase==='lost'?'lose':'win');
  else if (turning) {
    document.querySelectorAll('.hand .card').forEach((el,i)=>{
      if(!reduced) el.animate([{translate:'-50px 80px',opacity:0},{translate:'0 0',opacity:1}],{duration:240,delay:i*35,fill:'backwards'});
    });
  }
}
