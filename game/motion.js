const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait=delay=>new Promise(done=>setTimeout(done,delay));
function scatterFireflies() {
  if (reduced) return;
  for(let i=0;i<38;i++) {
    const dot=document.createElement('span');
    const x=Math.random()*1280,y=210+Math.random()*285;
    dot.style.cssText='position:absolute;left:'+x+'px;top:'+y+'px;background:#ffffcd;border-radius:50%;width:3px;height:3px;box-shadow:0 0 6px 1px #ffae27';
    $('embers').append(dot);
    dot.animate([{opacity:0},{transform:'translate(18px,-46px)',opacity:1},{transform:'translate(-11px,-111px)',opacity:0}],
      {duration:3500+Math.random()*6500,delay:-Math.random()*9000,iterations:Infinity});
  }
}
let toastTimer;
function toast(message) {
  $('toast').textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').textContent='',1450);
}

// One lane per effect on each spirit. Twin hits and echoes update the same total.
function floatText(x,y,label,color,pop=document.createElement('span')) {
  if (!pop.parentNode) {
    pop.style.cssText='position:absolute;white-space:nowrap;translate:-50% -50%;display:flex;align-items:center;gap:6px;z-index:2;'+
      'line-height:1;text-shadow:0 2px 3px #100c16,0 0 6px #000;padding:2px 19px;background:linear-gradient(90deg,transparent,#120f1bdf 18% 82%,transparent)';
    pop.style.left=x+'px';
    pop.style.top=y+'px';
    $('effects').append(pop);
  }
  pop.style.color=color;
  pop.innerHTML=label;
  pop.getAnimations().forEach(a=>a.cancel());
  const frames=reduced?[{opacity:1},{opacity:1,offset:.8},{opacity:0}]:[
    {transform:'scale(.86)'},{transform:'scale(1.1)',offset:.1},
    {transform:'scale(1)',offset:.23},{opacity:1,offset:.72},{opacity:0,transform:'translateY(-8px)'}];
  pop.animate(frames,{duration:870,fill:'both'}).onfinish=()=>pop.remove();
  return pop;
}

function actionTotals() {
  const units=new Map();
  return ([kind,i,n])=>{
    if (!units.has(i)) units.set(i,new Map());
    const lanes=units.get(i);
    if (!lanes.has(kind)) lanes.set(kind,{total:0,count:0,slot:lanes.size});
    const row=lanes.get(kind);
    row.total+=n;
    row.count++;
    const damage=['strike','hurt','scorch'].includes(kind), blocked=damage&&!row.total;
    const type=blocked?'blocked':kind;
    const [symbol,color,word]={
      strike:['hit','#ffe1a8',''], hurt:['heart','#ff9989',''], scorch:['burn','#ffad52',t('Burn','灼烧')],
      blocked:['guard','#a6f5ff',t('Blocked','格挡')], guard:['guard','#a6f5ff',t('Block','格挡')],
      burn:['burn','#ffad52',t('Burn','灼烧')], rage:['rage','#f3bbff',t('Power','攻击')],
      heal:['heart','#baff95','HP'], draw:['deck','#ffecaa',t('Draw','抽牌')],
      break:['stun','#ffef9f',t('Interrupted','打断')], spark:['petal','#93e7ff',t('Energy','能量')]
    }[type];
    const number=row.total?(damage?'−':'+')+row.total:'';
    const repeats=damage && row.count>1?(blocked?word+' ×'+row.count:row.count+t(' hits',' 连击')):word;
    const label=icon(symbol,25)+'<b style="font:bold 33px/38px var(--serif)">'+number+'</b>'+
      '<b style="font:700 20px var(--sans)">'+repeats+'</b>';
    const x=$('unit'+i).offsetLeft;
    row.pop=floatText(x,238+row.slot*50,label,color,row.pop);
  };
}

function transient(x,y,style,frames,duration) {
  const mote=document.createElement('span');
  mote.style.cssText='position:absolute;translate:-50% -50%;border-radius:50%;left:'+x+'px;top:'+y+'px;'+style;
  $('effects').append(mote);
  mote.animate(frames,duration).onfinish=()=>mote.remove();
}

// Trace a quadratic arc. The luminous tip and its tail follow the local tangent.
function comet(from,to,color,ms,high) {
  const dx=to-from, lift=high?85:47;
  const frames=[];
  for (let i=0;i<=8;i++) {
    const u=i/8, y=-4*lift*u*(1-u);
    const angle=Math.atan(4*lift*(2*u-1)/dx)+(dx<0?Math.PI:0);
    frames.push({transform:'translate('+dx*u+'px,'+y+'px) rotate('+angle+'rad) scaleX('+(.32+.85*Math.sin(u*Math.PI))+')'});
  }
  transient(from,305,'width:153px;height:9px;transform-origin:right center;translate:-100% -50%;'+
    'background:linear-gradient(90deg,transparent,'+color+' 66%,#fffce3 96%);filter:drop-shadow(0 0 6px '+color+')',frames,ms);
}
function burst(x,y,color,ward,flame) {
  if (reduced) return;
  const start=ward?1.38:0.25,end=ward?0.93:1.55;
  transient(x,y,'width:144px;height:144px;border:3px solid '+color+';box-shadow:0 0 14px '+color+',inset 0 0 10px '+color,
    [{opacity:0,scale:start},{opacity:.95,offset:.22},{opacity:0,scale:end}],ward?355:245);
  for (let k=0;k<9;k++) {
    const a=k*2.4,r=53+65*Math.random();
    const dx=Math.cos(a)*r,dy=flame?-r:Math.sin(a)*r;
    const path='rotate('+Math.atan2(dy,dx)+'rad)';
    transient(x,y,'height:4px;width:'+(ward?6:23)+'px;background:#fffde3;box-shadow:0 0 6px 2px '+color,
      [{transform:path+' scale(0)'},{opacity:1,transform:'translate('+dx*.6+'px,'+dy*.6+'px) '+path,offset:.32},
        {opacity:0,transform:'translate('+dx+'px,'+dy+'px) '+path+' scale(.25)'}],220+Math.random()*160);
  }
}

function cue([kind,i,n],repeat) {
  const unit=$('unit'+i),x=unit.offsetLeft;
  const hit=['strike','hurt','scorch'].includes(kind), ward=kind==='guard'||(hit&&!n);
  const flame=kind==='scorch'||kind==='burn';
  Sound.play(ward?'guard':({heal:'chime',rage:'burn',scorch:'burn'})[kind]||kind);
  if (reduced) return;
  if (hit||ward||flame||kind==='break'||kind==='heal') {
    const col=ward?'#50daff':flame?'#ff720f':kind==='heal'?'#74ffba':repeat?'#ffda66':'#ff5738';
    burst(x,308,col,ward,flame);
  }
  if (hit&&!ward) {
    const d=i<0?-1:1;
    unit.querySelector('.spirit').animate([{filter:'brightness(2.2)'},{transform:'translateX('+d*12+'px)',offset:.24},
      {transform:'translateX('+d*-4+'px)',offset:.64},{transform:'none'}],146);
  }
}

// A volley strikes all its targets together. Repeat hits land on a separate beat.
async function volley(events,report,repeat) {
  const hits=events.filter(e=>e[0]==='strike'||e[0]==='hurt');
  if (!reduced && hits.length) {
    const source=hits[0][3]??-1;
    const from=$('unit'+source);
    const color=source>=0?'#ff505f':repeat?'#fff572':'#ff8d29';
    from.querySelector('.spirit').animate([{transform:'none'},
      {transform:'translateX('+(source<0?27:-27)+'px)',offset:.4},{transform:'none'}],175);
    for (const [,target] of hits) comet(from.offsetLeft,$('unit'+target).offsetLeft,color,105,repeat);
    await wait(105);
  }
  for (const e of events) {
    cue(e,repeat);
    report(e);
  }
}

async function showAction(events) {
  if (!events.length) return;
  busy=true;
  clearForecast();
  $('effects').replaceChildren();
  const report=actionTotals(), [first,...rest]=events;
  const turning=first[0]==='turn';
  if (turning) {
    Sound.play('turn');
    $('stage').querySelector('.hand').style.opacity=.35;
    for (const e of rest) {
      if (!reduced) await wait(e[0]==='hurt'?70:132);
      await volley([e],report,false);
    }
  } else {
    Sound.play('pick');
    const el=$('stage').querySelector('[data-do=cast][data-i="'+first[1]+'"]');
    if (!reduced) el?.animate([{translate:'0 0'},{translate:'0 -90px',scale:.64,opacity:0}],{duration:175,fill:'forwards'});
    let beat=[],repeat=false;
    for (const event of rest) {
      const [kind,i]=event;
      if (kind==='echo'||(kind==='strike'&&beat.some(e=>e[0]===kind&&e[1]===i))) {
        await volley(beat,report,repeat);
        beat=[];
        if (kind==='echo') {
          if (!reduced) await wait(114);
          repeat=true;
          Sound.play('echo');
          floatText(520,316,'<b style="font:bold 31px var(--serif)">'+t('Echo ×2','回响 ×2')+'</b>','#ffe487');
          burst(520,316,'#ffca4a',true,false);
          continue;
        }
      }
      beat.push(event);
    }
    await volley(beat,report,repeat);
  }
  await wait(reduced?40:run.phase!=='battle'?380:turning?174:135);
  if (run.phase!=='battle') {
    $('effects').replaceChildren();
    Sound.play(run.phase==='lost'?'lose':'win');
  }
  display();
  busy=false;
  if (turning && run.phase==='battle' && !reduced) {
    document.querySelectorAll('.hand .card').forEach((el,i)=>{
      el.animate([{translate:'-50px 80px',opacity:0},{translate:'0 0',opacity:1}],{duration:240,delay:i*35,fill:'backwards'});
    });
  }
}
