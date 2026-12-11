/* SambaParty · proves (minijocs). Cada prova dura ~1-2 minuts i retorna la classificació.
   La tele dibuixa la prova; els mòbils reben {t:'ui',mode:'mg',g:<joc>,...} i responen amb {t:'act',a,v}. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* --- per poder saltar un joc a mig fer: cada joc té una "època"; si canvia, tot s'atura --- */
let EPOCH=0;const SKIP={skip:true};
const sleep=ms=>new Promise((r,j)=>{const e=EPOCH;setTimeout(()=>e===EPOCH?r():j(SKIP),ms)});
const hash01=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const pickOne=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(a,n)=>shuffle(a).slice(0,n);
/* tria elements que fa temps que no surten (es recorda entre partides) */
function fresh(key,arr,n){
  let used=[];try{used=JSON.parse(localStorage.getItem('sp-used-'+key)||'[]')}catch(e){}
  used=used.filter(i=>i<arr.length);
  let av=arr.map((x,i)=>i).filter(i=>!used.includes(i));
  if(av.length<n){used=[];av=arr.map((x,i)=>i)}
  const pick=shuffle(av).slice(0,n);used=used.concat(pick);
  try{localStorage.setItem('sp-used-'+key,JSON.stringify(used))}catch(e){}
  return pick.map(i=>arr[i]);
}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,'').trim();
const charOf=p=>window.CHARS&&CHARS.find(c=>c.id===p.char);
const headHTML=(p,s)=>p.avatar?`<img src="${p.avatar}" alt="" style="height:${s}px;width:${s}px;border-radius:50%;object-fit:cover;border:2px solid ${p.color||'#fff'}">`:charOf(p)?`<img src="${charOf(p).img}" alt="" style="height:${s}px;width:auto">`:`<b style="display:inline-grid;place-items:center;width:${s}px;height:${s}px;border-radius:50%;background:${p.color};color:#fff;font:400 ${s*.5}px 'Lilita One'">${esc(p.name[0])}</b>`;

let X=null; /* context de game.js: {ui, players, sfx, listen} */
let handler=null;
function listen(fn){handler=fn}
function stop(){handler=null}
function mg(p,data){X.ui(p,'mg',data)}
function mgAll(list,data){list.forEach(p=>mg(p,data))}

/* ---------- pantalla de la prova a la tele ---------- */
function css(){
  if($('#mgCss'))return;const st=document.createElement('style');st.id='mgCss';st.textContent=`
#mg{position:fixed;inset:0;z-index:40;display:grid;grid-template-rows:auto 1fr auto;background:linear-gradient(160deg,rgba(11,40,60,.92),rgba(20,70,95,.9));color:#fff;padding:10px 14px;gap:8px;font-family:Nunito,sans-serif}
#mg h2{margin:0;font:400 clamp(28px,3.4vw,44px) "Lilita One",sans-serif;paint-order:stroke fill;-webkit-text-stroke:6px #1f2d3d;text-shadow:0 4px 0 rgba(31,45,61,.35);display:flex;justify-content:space-between;align-items:center;gap:12px}
#mg h2 small{font:800 16px Nunito,sans-serif;opacity:.8}
#mg .mgBody{min-height:0;display:grid;place-items:center;position:relative}
#mg .mgFoot{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#mg .chip{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.14);border-radius:99px;padding:4px 12px 4px 4px;font-weight:800}
#mg .chip.ok{background:#2ec4b6}#mg .chip.bad{background:#ff5a5f}#mg .chip.out{opacity:.35}
#mg .big{font:400 clamp(40px,6vw,86px) "Lilita One",sans-serif;text-align:center;line-height:1.05}
#mg .timer{height:10px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden;width:min(700px,90%)}#mg .timer i{display:block;height:100%;background:#ffd166;transition:width .25s linear}
.lanes{display:grid;gap:10px;width:min(980px,100%)}
.lane{position:relative;height:56px;border-radius:16px;background:repeating-linear-gradient(90deg,#f4d48c 0 40px,#ecc677 40px 80px);overflow:hidden;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)}
.lane .rn{position:absolute;top:2px;transition:left .15s linear}
.lane .fin{position:absolute;right:0;top:0;bottom:0;width:16px;background:repeating-linear-gradient(0deg,#fff 0 8px,#1f2d3d 8px 16px)}
.lane .nm{position:absolute;left:10px;bottom:4px;font:800 13px Nunito;color:#5e3d27;opacity:.7}
.simon{display:grid;grid-template-columns:1fr 1fr;gap:16px;width:min(420px,60vh)}
.simon i{aspect-ratio:1;border-radius:28px;opacity:.35;transition:opacity .12s,transform .12s;border:5px solid rgba(255,255,255,.4)}
.simon i.on{opacity:1;transform:scale(1.06);box-shadow:0 0 40px currentColor}
.zoomBox{width:min(380px,52vh);aspect-ratio:1;border-radius:30px;overflow:hidden;background:#fff3d1;border:6px solid #fff;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.zoomBox img{width:100%;height:100%;object-fit:contain;transition:transform 9s linear}
.qopts{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(900px,100%)}
#mg.intro{background:repeating-conic-gradient(from 0deg at 50% 45%,rgba(255,255,255,.08) 0 10deg,transparent 10deg 20deg),radial-gradient(circle at 50% 40%,#5fd0ff,#1c6fd6)!important}
#mg.intro h2{visibility:hidden}
#mg .icard{position:relative;width:min(1100px,96%);background:#fff8e8;border:4px solid #1f2d3d;border-radius:26px;box-shadow:0 8px 0 rgba(31,45,61,.35);padding:64px 30px 26px;color:#1f2d3d;display:grid;gap:20px;justify-items:center;margin-top:30px}
#mg .iban{position:absolute;left:50%;top:-44px;transform:translateX(-50%) rotate(-2deg);white-space:nowrap;font:400 clamp(40px,4.6vw,64px) "Lilita One",sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:8px #1f2d3d;background:#ffc93c;border:4px solid #1f2d3d;border-radius:20px;padding:2px 40px;box-shadow:0 7px 0 rgba(31,45,61,.35)}
#mg .irow{display:flex;gap:16px;align-items:stretch;width:100%}
#mg .irule{flex:1;background:#fff;border:4px solid #1f2d3d;border-radius:18px;box-shadow:0 5px 0 rgba(31,45,61,.3);padding:14px;font:800 clamp(15px,1.4vw,20px) Nunito;text-align:left}
#mg .irule b{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#ff5a5f;color:#fff;border:3px solid #1f2d3d;font:400 22px "Lilita One";margin-bottom:8px}
#mg .iplayers{display:flex;gap:18px;flex-wrap:wrap;justify-content:center}
#mg .ipl{display:grid;justify-items:center;gap:6px}
#mg .ihd{width:70px;height:70px;border-radius:50%;border:4px solid #1f2d3d;overflow:hidden;display:grid;place-items:end center}
#mg .itag{font:800 13px Nunito;background:#d9dde6;border:3px solid #1f2d3d;border-radius:9px;padding:1px 8px}#mg .itag.ok{background:#6fd34e}
#mg .ibtn{font:400 22px "Lilita One",sans-serif;background:#ff5a5f;color:#fff;border:4px solid #1f2d3d;border-radius:18px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18),0 6px 0 #1f2d3d;min-height:52px;padding:0 26px}
#mg.show{background:radial-gradient(ellipse 30% 70% at 18% 0%,rgba(255,230,150,.28),transparent 70%),radial-gradient(ellipse 30% 70% at 82% 0%,rgba(150,200,255,.28),transparent 70%),radial-gradient(ellipse 60% 25% at 50% 100%,rgba(255,90,140,.35),transparent 70%),linear-gradient(180deg,#2a1450 0%,#1a0d38 60%,#12082a 100%)!important}
#mg.show::before{content:'';position:absolute;left:0;right:0;top:0;height:14px;background:radial-gradient(circle,#ffe38a 0 4px,rgba(255,227,138,.25) 5px,transparent 7px) 0 0/28px 14px;animation:bulbs 1.2s steps(2) infinite;pointer-events:none}
@keyframes bulbs{50%{filter:hue-rotate(120deg) brightness(1.3)}}
#mg.show .big{text-shadow:0 4px 0 rgba(0,0,0,.35)}
#mg.show .qopts div{background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,.08));border:2px solid rgba(255,255,255,.25);box-shadow:0 6px 0 rgba(0,0,0,.3)}
#mg .chip .fg{display:none}
#mg.show .mgFoot{gap:14px;align-items:flex-end}
#mg.show .chip{flex-direction:column;gap:0;padding:0;background:none;border-radius:0}
#mg.show .chip .fg{display:block;height:130px;margin-bottom:-8px;filter:drop-shadow(0 4px 2px rgba(0,0,0,.4))}
#mg.show .chip .hd{display:none}
#mg.show .chip .desk{background:linear-gradient(180deg,#ff5a8a,#c2185b);border:3px solid #ffd166;border-radius:10px 10px 4px 4px;padding:4px 12px;min-width:96px;text-align:center;font:800 14px Nunito;box-shadow:0 6px 0 rgba(0,0,0,.35)}
#mg.show .chip.ok .desk{background:linear-gradient(180deg,#3ee0c8,#1b8a80)}#mg.show .chip.bad .desk{background:linear-gradient(180deg,#ff7b7b,#b8343a)}
.qopts div{background:rgba(255,255,255,.14);border-radius:18px;padding:14px 18px;font:400 26px "Lilita One";display:flex;gap:12px;align-items:center}
.qopts div b{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;font-size:22px;flex:none}
.qopts div.ok{background:#2ec4b6;outline:8px solid #6fd34e;outline-offset:4px;box-shadow:0 0 0 16px rgba(111,211,78,.35),0 0 40px #6fd34e;transform:scale(1.07);position:relative;z-index:1}.qopts div.ok::after{content:'✔';position:absolute;right:-18px;top:-18px;width:44px;height:44px;border-radius:50%;background:#6fd34e;color:#fff;font:900 28px/44px Nunito;text-align:center;border:4px solid #1f2d3d}.qopts.rev div:not(.ok){opacity:.35}
.draw{width:min(440px,56vh);aspect-ratio:1;background:#fffdf6;border-radius:26px;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.draw path,.draw circle,.draw ellipse{stroke:#1f2d3d;stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.tbl{display:grid;gap:8px;width:min(720px,100%)}
.tbl div{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:12px;align-items:center;background:rgba(255,255,255,.12);border-radius:14px;padding:6px 14px;font:400 24px "Lilita One"}
/* mòbil */
.mgp h2{font-size:26px;margin:0 0 6px}.mgp p{margin:4px 0 14px}
.mgp .big{width:100%;min-height:150px;font-size:32px;border-radius:26px}
.mgp .grid4{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.mgp .grid4 button{min-height:110px;border-radius:22px;font-size:22px}
.mgp .opts{display:grid;gap:10px}.mgp .opts button{width:100%;min-height:58px;font-size:20px}
.mgp input{font-size:22px;text-align:center}
.mgp .row{display:flex;gap:8px;margin-top:10px}.mgp .row button{flex:1}
`;document.head.appendChild(st)}
function screen(title,sub,color){
  css();let el=$('#mg');if(!el){el=document.createElement('div');el.id='mg';$('#board').appendChild(el)}
  el.style.display='grid';el.style.background=`linear-gradient(160deg,${color||'#0b283c'}ee,rgba(11,40,60,.94))`;
  el.innerHTML=`<h2><span>${esc(title)}</span><small id="mgInfo">${esc(sub||'')}</small></h2><div class="mgBody" id="mgBody"></div><div class="mgFoot" id="mgFoot"></div>`;
}
function closeScreen(){const el=$('#mg');if(el)el.style.display='none'}
/* transició de cercle negre (iris), amb el títol del joc rebotant quan està tancat */
async function iris(close,title){
  let el=$('#iris');if(!el){el=document.createElement('div');el.id='iris';el.style.cssText='position:absolute;inset:0;z-index:8;pointer-events:none;display:grid;place-items:center';$('#board').appendChild(el)}
  const R=Math.hypot(innerWidth,innerHeight),t0=performance.now(),ms=650;
  el.innerHTML=title?`<div style="font:400 clamp(44px,6vw,80px) 'Lilita One',sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:8px #1f2d3d;background:#ffc93c;border:5px solid #fff;border-radius:22px;padding:4px 40px;opacity:0;transform:scale(.4);transition:opacity .2s,transform .5s cubic-bezier(.2,1.6,.4,1)">${esc(title)}</div>`:'';
  await new Promise(res=>{const f=now=>{const k=Math.min(1,(now-t0)/ms),e=k*k*(3-2*k),r=close?R*(1-e):R*e;el.style.background=`radial-gradient(circle at 50% 55%,transparent ${r}px,#1f2d3d ${r+1}px)`;if(k<1)requestAnimationFrame(f);else res()};requestAnimationFrame(f)});
  if(close&&title){const t=el.firstChild;t.style.opacity=1;t.style.transform='scale(1) rotate(-3deg)';await new Promise(r=>setTimeout(r,1100));t.style.opacity=0}
  if(!close)el.style.background='none';
}
const body=h=>{$('#mgBody').innerHTML=h};
const info=t=>{$('#mgInfo').textContent=t};
let lastFoot=null;
function foot(list,cls,extra){lastFoot=[list,cls,extra];$('#mgFoot').innerHTML=list.map(p=>{const cl=cls?cls(p):'',fi=figImg(p,cl==='ok'?'win':cl==='bad'?'sad':'');return `<span class="chip ${cls?cls(p):''}">${fi?`<img class="fg" src="${fi.src}" alt="">`:''}<span class="hd">${headHTML(p,30)}</span><span class="desk">${esc(p.name)}${extra?' · '+esc(extra(p)):''}</span></span>`}).join('')}
async function countdown(){for(const n of['3','2','1']){body(`<div class="big">${n}</div>`);X.sfx('tick');await sleep(700)}body(`<div class="big">Som-hi!</div>`);X.sfx('go');await sleep(500)}
async function timerBar(ms,stopIf){
  const t0=Date.now();if(!$('#mgTimer'))$('#mgBody').insertAdjacentHTML('beforeend','<div class="timer" id="mgTimer" style="position:absolute;bottom:0"><i style="width:100%"></i></div>');
  if(!$('#mgSecs'))$('#mgBody').insertAdjacentHTML('beforeend','<div id="mgSecs" style="position:absolute;right:6px;bottom:14px;font:400 44px \'Lilita One\';color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.3)"></div>');
  let lastS=-1;
  while(Date.now()-t0<ms){if(stopIf&&stopIf())break;const left=ms-(Date.now()-t0),sec=Math.ceil(left/1000),i=$('#mgTimer i');if(i){i.style.width=(100-(Date.now()-t0)/ms*100)+'%';i.style.background=sec<=5?'#ff5a5f':''}
    const sEl=$('#mgSecs');if(sEl){sEl.textContent=sec+' s';sEl.style.color=sec<=5?'#ff5a5f':'#fff';sEl.style.transform=sec<=5&&sec!==lastS?'scale(1.25)':'scale(1)';sEl.style.transition='transform .2s'}
    if(sec!==lastS){if(sec<=5&&sec>0)X.sfx('tick');lastS=sec}await sleep(200)}
  const sEl=$('#mgSecs');if(sEl)sEl.remove();
}
async function table(rows,title,ms){
  body(`<div style="display:grid;justify-items:center;gap:14px;width:100%"><div class="big" style="font-size:40px">${esc(title||'Puntuació')}</div><div class="tbl">${rows.map((r,i)=>`<div><span>${i+1}</span><span style="display:flex;align-items:center;gap:10px">${headHTML(r.p,40)}${esc(r.p.name)}</span><span>${esc(r.txt)}</span></div>`).join('')}</div></div>`);
  await sleep(ms||3200);
}
const rankBy=(list,score)=>[...list].sort((a,b)=>score(b)-score(a));

/* =============== 1. REFLEXOS (5 rondes) =============== */
async function reflexos(list){
  const pts=new Map(list.map(p=>[p,0]));
  for(let r=1;r<=5;r++){
    info('Ronda '+r+' de 5');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div class="big" style="background:#ff5a5f;padding:20px 50px;border-radius:30px">Atents...</div>`);X.sfx('ready');
    const res=new Map(),early=new Set();
    mgAll(list,{g:'reflex',phase:'wait'});
    listen((p,d)=>{if(d.a!=='press'||res.has(p)||early.has(p))return;if(d.v&&d.v.early){early.add(p);mg(p,{g:'msg',msg:'T\'has avançat!'})}else res.set(p,d.v)});
    await sleep(1500+Math.random()*2800);
    body(`<div class="big" style="background:#2ec4b6;padding:20px 50px;border-radius:30px">ARA!</div>`);X.sfx('go');
    list.forEach(p=>{if(!early.has(p))mg(p,{g:'reflex',phase:'go'})});
    list.forEach(p=>{if(p.bot&&!early.has(p))setTimeout(()=>{if(!res.has(p))res.set(p,Math.round(240+Math.random()*420))},250+Math.random()*420)});
    const t0=Date.now();while(Date.now()-t0<4000&&res.size+early.size<list.length)await sleep(100);
    stop();
    const ord=[...res.entries()].sort((a,b)=>a[1]-b[1]);
    ord.forEach(([p],i)=>pts.set(p,pts.get(p)+(list.length-i)));
    await table(ord.map(([p,ms])=>({p,txt:ms+' ms'})).concat([...early].map(p=>({p,txt:'massa d\'hora'}))),'Ronda '+r,2200);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 2. CURSA DE COCOS (tocar ràpid) =============== */
async function cursa(list){
  const GOAL=200,taps=new Map(list.map(p=>[p,0])),done=new Map();
  info('Toqueu el botó tan ràpid com pugueu! Arribada: '+GOAL);
  await countdown();
  body(`<div class="lanes">${list.map((p,i)=>`<div class="lane"><span class="nm">${esc(p.name)}</span><span class="fin"></span><span class="rn" id="rn${i}" style="left:0">${headHTML(p,52)}</span></div>`).join('')}</div>`);
  mgAll(list,{g:'tap',goal:GOAL});
  listen((p,d)=>{if(d.a!=='tap'||done.has(p))return;taps.set(p,Math.min(GOAL,taps.get(p)+Math.max(0,Math.min(12,d.v|0))));if(taps.get(p)>=GOAL){done.set(p,Date.now());mg(p,{g:'msg',msg:'Arribat! '+(done.size)+'è lloc'});X.sfx('good')}});
  const bots=list.filter(p=>p.bot).map(p=>({p,rate:5+Math.random()*3.5}));
  const t0=Date.now();
  while(Date.now()-t0<45000&&done.size<list.length){
    bots.forEach(b=>{if(!done.has(b.p)){taps.set(b.p,Math.min(GOAL,taps.get(b.p)+b.rate*.15*(0.7+Math.random()*.6)));if(taps.get(b.p)>=GOAL)done.set(b.p,Date.now())}});
    list.forEach((p,i)=>{const e=$('#rn'+i);if(e)e.style.left=`calc(${taps.get(p)/GOAL*100}% - ${taps.get(p)/GOAL*70}px)`});
    await sleep(150);
  }
  stop();mgAll(list,{g:'msg',msg:'Fi de la cursa!'});
  const ranked=[...list].sort((a,b)=>{const da=done.get(a),db=done.get(b);if(da&&db)return da-db;if(da)return -1;if(db)return 1;return taps.get(b)-taps.get(a)});
  ranked.forEach(p=>p.mgLabel=done.has(p)?((done.get(p)-t0)/1000).toFixed(1)+' s':Math.round(taps.get(p))+' tocs');
  return ranked;
}

/* =============== 3. MEMÒRIA DE COLORS =============== */
const COLS=[['#ff5a5f','vermell'],['#ffd166','groc'],['#2ec4b6','verd'],['#3a86ff','blau']];
async function memoria(list){
  let alive=[...list];const outAt=new Map(),seq=[];
  for(let i=0;i<2;i++)seq.push(Math.floor(Math.random()*4));
  let level=0;
  while(alive.length>(list.length>1?1:0)&&level<12){
    level++;seq.push(Math.floor(Math.random()*4));
    info('Nivell '+level+' · seqüència de '+seq.length+' colors');foot(list,p=>outAt.has(p)?'out':'');
    body(`<div class="simon">${COLS.map((c,i)=>`<i id="sm${i}" style="background:${c[0]};color:${c[0]}"></i>`).join('')}</div>`);
    mgAll(alive,{g:'msg',msg:'Mira la tele i memoritza!'});
    await sleep(800);
    for(const c of seq){const e=$('#sm'+c);e.classList.add('on');X.sfx('tick');await sleep(520);e.classList.remove('on');await sleep(170)}
    const answers=new Map();
    mgAll(alive,{g:'simon',n:seq.length});
    listen((p,d)=>{if(d.a==='seq'&&alive.includes(p)&&!answers.has(p))answers.set(p,{v:d.v,t:Date.now()})});
    alive.filter(p=>p.bot).forEach(p=>setTimeout(()=>{const ok=Math.random()<Math.max(.25,.97-seq.length*.06);answers.set(p,{v:ok?seq:seq.map(x=>(x+1)%4),t:Date.now()})},1200+seq.length*400*Math.random()+seq.length*250));
    const lim=4000+seq.length*1100;body(`<div class="big">El vostre torn!</div>`);
    await timerBar(lim,()=>answers.size>=alive.length);
    stop();
    const ok=[],ko=[];
    alive.forEach(p=>{const a=answers.get(p);if(a&&Array.isArray(a.v)&&a.v.length===seq.length&&a.v.every((x,i)=>x===seq[i]))ok.push(p);else ko.push(p)});
    if(!ok.length&&alive.length>1){ /* tots fallen: empat, continuen tots */
      body(`<div class="big">Tothom ha fallat!<br><small style="font-size:30px">Ho tornem a provar</small></div>`);await sleep(1800);seq.pop();level--;continue;
    }
    ko.forEach(p=>{outAt.set(p,level);mg(p,{g:'msg',msg:'Eliminat al nivell '+level})});
    ok.forEach(p=>mg(p,{g:'msg',msg:'Correcte!'}));
    alive=ok;
    body(`<div class="big">${ok.length?'Continuen: '+ok.map(p=>esc(p.name)).join(', '):'Fi!'}</div>`);X.sfx(ko.length?'bad':'good');await sleep(1800);
  }
  alive.forEach(p=>outAt.set(p,99));
  const ranked=rankBy(list,p=>outAt.get(p));ranked.forEach(p=>p.mgLabel=outAt.get(p)===99?'guanya':'nivell '+outAt.get(p));return ranked;
}

/* =============== 4. QUI ÉS? =============== */
async function quies(list){
  const pts=new Map(list.map(p=>[p,0])),pool=(window.CHARS||[]).filter(c=>c.img),rounds=pickN(pool,Math.min(5,pool.length));
  let r=0;
  for(const c of rounds){
    r++;info('Ronda '+r+' de '+rounds.length+' · qui és aquesta persona?');foot(list,null,p=>pts.get(p)+' pts');
    const opts=shuffle([c,...pickN(pool.filter(x=>x!==c),5)]).map(x=>({id:x.id,name:x.name}));
    const fx=20+Math.random()*60,fy=25+Math.random()*45;
    body(`<div class="zoomBox"><img id="qz" src="${c.img}" alt="" style="transform-origin:${fx}% ${fy}%;transform:scale(7)"></div>`);
    await sleep(120);$('#qz').style.transform='scale(1)';
    const ans=new Map(),t0=Date.now();
    mgAll(list,{g:'choice',title:'Qui és?',opts});
    listen((p,d)=>{if(d.a==='choice'&&!ans.has(p)){ans.set(p,{v:d.v,t:Date.now()});mg(p,{g:'msg',msg:'Resposta enviada!'})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,{v:Math.random()<.7?c.id:opts[Math.floor(Math.random()*6)].id,t:Date.now()})},2000+Math.random()*6000));
    await timerBar(10000,()=>ans.size>=list.length);stop();
    const got=[];
    list.forEach(p=>{const a=ans.get(p);if(a&&a.v===c.id){const s=Math.max(10,100-Math.round((a.t-t0)/100));pts.set(p,pts.get(p)+s);got.push(p)}});
    $('#qz').style.transition='transform .3s';$('#qz').style.transform='scale(1)';
    foot(list,p=>got.includes(p)?'ok':(ans.has(p)?'bad':''),p=>pts.get(p)+' pts');
    info('Era '+c.name+'!');X.sfx(got.length?'good':'bad');
    mgAll(list,{g:'msg',msg:'Era '+c.name+'!'});
    await sleep(2400);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 5. PREGUNTA RÀPIDA =============== */
const QUIZ=[
  /* geografia */
  ['Quina és la capital d\'Austràlia?','Canberra|Sydney|Melbourne|Perth'],
  ['Quina és la capital del Canadà?','Ottawa|Toronto|Mont-real|Vancouver'],
  ['Quina és la capital de Mongòlia?','Ulan Bator|Astana|Bixkek|Taixkent'],
  ['Quin és el riu més llarg d\'Europa?','Volga|Danubi|Rin|Dnièper'],
  ['Quin és el país més gran d\'Àfrica?','Algèria|República Democràtica del Congo|Sudan|Líbia'],
  ['Quin és l\'oceà més profund?','Pacífic|Atlàntic|Índic|Àrtic'],
  ['Quin país té més illes del món?','Suècia|Indonèsia|Filipines|Noruega'],
  ['En quin país és Machu Picchu?','Perú|Bolívia|Xile|Equador'],
  ['Quin és el llac més gran d\'Àfrica?','Victòria|Tanganyika|Malawi|Txad'],
  ['Quina és la muntanya més alta de Catalunya?','Pica d\'Estats|Puigmal|Canigó|Aneto'],
  /* història */
  ['En quin any va caure el mur de Berlín?','1989|1991|1985|1979'],
  ['En quin any va començar la Primera Guerra Mundial?','1914|1912|1917|1918'],
  ['En quin any es va prendre la Bastilla?','1789|1792|1776|1815'],
  ['Qui va ser el primer emperador romà?','August|Juli Cèsar|Neró|Calígula'],
  ['En quin any va arribar l\'home a la Lluna?','1969|1965|1972|1959'],
  ['Quina civilització va construir Tenochtitlan?','Asteca|Maia|Inca|Olmeca'],
  ['Quin any es va dissoldre la Unió Soviètica?','1991|1989|1993|1985'],
  /* ciència i cos humà */
  ['Quin és el símbol químic del potassi?','K|P|Po|Pt'],
  ['Quin metall és líquid a temperatura ambient?','Mercuri|Gal·li|Cesi|Plom'],
  ['Quin és el gas més abundant a l\'atmosfera?','Nitrogen|Oxigen|Argó|Diòxid de carboni'],
  ['Quin és el planeta més calent del sistema solar?','Venus|Mercuri|Mart|Júpiter'],
  ['Quina velocitat té la llum, aproximadament?','300.000 km/s|30.000 km/s|3.000 km/s|3.000.000 km/s'],
  ['Quin és l\'os més petit del cos humà?','Estrep|Martell|Enclusa|Pisiforme'],
  ['Quin és el nervi més llarg del cos humà?','Ciàtic|Femoral|Vague|Radial'],
  ['Quin planeta té més llunes conegudes?','Saturn|Júpiter|Urà|Neptú'],
  ['Quina és l\'única lletra que no surt a la taula periòdica?','J|Q|W|X'],
  /* natura i animals */
  ['Quants cors té un pop?','3|1|2|4'],
  ['Quin és l\'animal terrestre més ràpid?','Guepard|Lleó|Antílop|Llebre'],
  ['Quin és el mamífer més gran del món?','Balena blava|Elefant africà|Orca|Catxalot'],
  ['Quantes potes té una aranya?','8|6|10|12'],
  ['Quin ocell no pot volar?','Kiwi|Albatros|Colibrí|Còndor'],
  /* art, literatura i música */
  ['Qui va pintar "El jardí de les delícies"?','El Bosco|Brueghel|Dürer|Goya'],
  ['Qui va pintar la volta de la Capella Sixtina?','Miquel Àngel|Rafael|Leonardo da Vinci|Botticelli'],
  ['Qui va dissenyar el Palau de la Música Catalana?','Domènech i Montaner|Gaudí|Puig i Cadafalch|Jujol'],
  ['Qui va escriure "Tirant lo Blanc"?','Joanot Martorell|Ausiàs March|Ramon Llull|Jacint Verdaguer'],
  ['Qui va escriure "Cien años de soledad"?','Gabriel García Márquez|Mario Vargas Llosa|Julio Cortázar|Isabel Allende'],
  ['Qui va compondre "Les quatre estacions"?','Vivaldi|Bach|Mozart|Händel'],
  ['Quin pintor es va tallar un tros d\'orella?','Van Gogh|Gauguin|Picasso|Dalí'],
  ['Qui va escriure "1984"?','George Orwell|Aldous Huxley|Ray Bradbury|H. G. Wells'],
  ['De quin grup era Freddie Mercury?','Queen|The Rolling Stones|Led Zeppelin|The Who'],
  ['Quants instruments de corda té un quartet de corda?','4|3|5|6'],
  /* cinema i tele */
  ['Quina pel·lícula va guanyar el primer Oscar d\'animació?','Shrek|Toy Story|Buscant en Nemo|El rei lleó'],
  ['Qui va dirigir "Parc Juràssic"?','Steven Spielberg|James Cameron|George Lucas|Ridley Scott'],
  ['Com es diu el cafè de la sèrie "Friends"?','Central Perk|Monk\'s Café|Luke\'s|The Max'],
  ['Quin actor fa de Jack a "Titanic"?','Leonardo DiCaprio|Brad Pitt|Matt Damon|Johnny Depp'],
  /* menjar i curiositats */
  ['De quin país és originari el formatge feta?','Grècia|Turquia|Itàlia|Xipre'],
  ['Quina espècia és la més cara del món?','Safrà|Vainilla|Cardamom|Canyella'],
  ['De quina planta s\'obté el tequila?','Agave|Cactus|Canya de sucre|Blat de moro'],
  ['Quin país va inventar el croissant (kipferl)?','Àustria|França|Bèlgica|Suïssa'],
  /* tecnologia i llengua */
  ['Què vol dir la "www" d\'una web?','World Wide Web|World Web Wire|Wide Web World|Web World Wide'],
  ['Quin any va sortir el primer iPhone?','2007|2005|2009|2010'],
  ['Quina llengua té més parlants nadius?','Xinès mandarí|Anglès|Castellà|Hindi'],
  ['Quantes lletres té l\'alfabet grec?','24|26|22|28'],
  /* esport (pocs) */
  ['Quin és l\'únic esport que s\'ha practicat a la Lluna?','Golf|Beisbol|Futbol|Tennis'],
  ['Quants jugadors té un equip de vòlei a la pista?','6|5|7|8'],
  ['On es van fer els Jocs Olímpics de 1992?','Barcelona|Atlanta|Seül|Sydney'],
['Quina és la capital de Nova Zelanda?','Wellington|Auckland|Christchurch|Hamilton'],
  ['Quina és la capital del Brasil?','Brasília|Rio de Janeiro|São Paulo|Salvador'],
  ['Quina és la capital de Turquia?','Ankara|Istanbul|Esmirna|Antalya'],
  ['Quina és la capital del Marroc?','Rabat|Casablanca|Marràqueix|Fes'],
  ['Quina és la capital de Suïssa?','Berna|Zuric|Ginebra|Basilea'],
  ['Quina és la capital d\'Escòcia?','Edimburg|Glasgow|Aberdeen|Dundee'],
  ['Quina és la capital de Noruega?','Oslo|Bergen|Estocolm|Copenhaguen'],
  ['Quina és la capital del Vietnam?','Hanoi|Ho Chi Minh|Da Nang|Hue'],
  ['Quina és la capital de Kenya?','Nairobi|Mombasa|Kampala|Addis Abeba'],
  ['Quina és la capital de Colòmbia?','Bogotà|Medellín|Cali|Cartagena'],
  ['Quin país té forma de bota?','Itàlia|Grècia|Portugal|Croàcia'],
  ['Quin és el país més poblat d\'Àfrica?','Nigèria|Egipte|Etiòpia|Sud-àfrica'],
  ['Quin estret separa Europa d\'Àfrica?','Gibraltar|Bòsfor|Magallanes|Bering'],
  ['Quina serralada separa Europa d\'Àsia?','Urals|Alps|Carpats|Pirineus'],
  ['Quin és el país més petit del món?','Vaticà|Mònaco|San Marino|Liechtenstein'],
  ['Quin riu passa per Londres?','Tàmesi|Sena|Rin|Danubi'],
  ['Quin riu passa per Lleida?','Segre|Ebre|Ter|Llobregat'],
  ['Quina és la muntanya més alta d\'Àfrica?','Kilimanjaro|Mont Kenya|Atles|Ruwenzori'],
  ['Quin mar banya Croàcia?','Adriàtic|Egeu|Jònic|Tirrè'],
  ['Quantes comarques té Catalunya?','43|41|42|39'],
  ['Quina ciutat és coneguda com la Gran Poma?','Nova York|Chicago|Los Angeles|Boston'],
  ['On és l\'Alhambra?','Granada|Sevilla|Còrdova|Toledo'],
  ['Quin és el país més gran del món?','Rússia|Canadà|Xina|Estats Units'],
  ['En quin país hi ha la ciutat de Marràqueix?','Marroc|Algèria|Tunísia|Egipte'],
  ['Qui va ser el primer president dels Estats Units?','George Washington|Thomas Jefferson|Abraham Lincoln|John Adams'],
  ['En quin any va acabar la Segona Guerra Mundial?','1945|1944|1946|1943'],
  ['Qui va descobrir la penicil·lina?','Alexander Fleming|Louis Pasteur|Marie Curie|Robert Koch'],
  ['Quina reina va regnar 70 anys al Regne Unit?','Elisabet II|Victòria|Anna|Maria I'],
  ['En quin any va morir Franco?','1975|1973|1978|1970'],
  ['Quina ciutat va quedar sepultada pel Vesuvi l\'any 79?','Pompeia|Roma|Nàpols|Siracusa'],
  ['Qui va ser l\'últim tsar de Rússia?','Nicolau II|Alexandre III|Pere el Gran|Ivan el Terrible'],
  ['Quin poble va construir Machu Picchu?','Inques|Asteques|Maies|Olmeques'],
  ['De quin faraó es va descobrir la tomba el 1922?','Tutankamon|Ramsès II|Kheops|Akhenaton'],
  ['Quin any recorda la Diada de l\'11 de setembre?','1714|1640|1701|1808'],
  ['Quina expedició va fer la primera volta al món?','Magallanes i Elcano|Cristòfor Colom|Vasco da Gama|Marco Polo'],
  ['Qui va ser el primer humà a l\'espai?','Iuri Gagarin|Neil Armstrong|Buzz Aldrin|John Glenn'],
  ['En quin segle va viure Jaume I?','XIII|XI|XV|XII'],
  ['Quin és el símbol químic de l\'or?','Au|Ag|Or|Go'],
  ['Quin és el símbol químic del ferro?','Fe|F|Fr|Ir'],
  ['Quants cromosomes té una cèl·lula humana?','46|23|44|48'],
  ['Quin òrgan produeix la insulina?','Pàncrees|Fetge|Ronyó|Estómac'],
  ['Quin és l\'òrgan més gran del cos humà?','Pell|Fetge|Pulmons|Intestí'],
  ['En quina unitat es mesura la força?','Newton|Joule|Watt|Pascal'],
  ['Qui va formular la teoria de la relativitat?','Albert Einstein|Isaac Newton|Niels Bohr|Stephen Hawking'],
  ['Quantes dents té un adult amb els queixals del seny?','32|28|30|36'],
  ['De quin element està fet sobretot el Sol?','Hidrogen|Heli|Oxigen|Carboni'],
  ['A quina temperatura es congela l\'aigua en graus Fahrenheit?','32 °F|0 °F|100 °F|12 °F'],
  ['Quin grup sanguini és el donant universal?','0 negatiu|AB positiu|A positiu|B negatiu'],
  ['Què mesura un sismògraf?','Terratrèmols|Pluja|Vent|Pressió'],
  ['Quin és el metall més abundant a l\'escorça terrestre?','Alumini|Ferro|Coure|Or'],
  ['Quants planetes té el sistema solar?','8|9|7|10'],
  ['Quina vitamina fabrica el cos amb el sol?','Vitamina D|Vitamina C|Vitamina A|Vitamina B12'],
  ['Quin és l\'animal més gran que ha existit mai?','Balena blava|Argentinosaure|Megalodó|Mamut'],
  ['Quin és l\'únic mamífer que pot volar de veritat?','Ratpenat|Esquirol volador|Colugo|Petaure'],
  ['De què s\'alimenta sobretot el panda gegant?','Bambú|Eucaliptus|Peix|Fruita'],
  ['Quantes potes té un insecte?','6|8|4|10'],
  ['Quin és l\'ocell més gran del món?','Estruç|Emú|Albatros|Còndor'],
  ['Com es diu la cria del cavall?','Poltre|Vedell|Xai|Garrí'],
  ['Quin arbre fa glans?','Alzina|Pi|Faig|Castanyer'],
  ['On viuen els cangurs en llibertat?','Austràlia|Sud-àfrica|Argentina|Índia'],
  ['Quin animal té empremtes dactilars gairebé com les humanes?','Koala|Ximpanzé|Goril·la|Orangutan'],
  ['Qui va escriure "Romeu i Julieta"?','William Shakespeare|Charles Dickens|Molière|Miguel de Cervantes'],
  ['Qui va pintar "Les senyoretes d\'Avinyó"?','Picasso|Miró|Dalí|Matisse'],
  ['Qui va pintar els rellotges tous de "La persistència de la memòria"?','Dalí|Magritte|Miró|Picasso'],
  ['Qui va escriure "Don Quixot"?','Miguel de Cervantes|Lope de Vega|Quevedo|Calderón de la Barca'],
  ['Qui va escriure "Harry Potter"?','J. K. Rowling|J. R. R. Tolkien|Roald Dahl|C. S. Lewis'],
  ['Qui va escriure "El Senyor dels Anells"?','J. R. R. Tolkien|C. S. Lewis|George R. R. Martin|J. K. Rowling'],
  ['On va néixer Beethoven?','Alemanya|Àustria|Itàlia|Polònia'],
  ['Quantes tecles té un piano estàndard?','88|76|92|64'],
  ['Quin artista té una fundació a Montjuïc?','Joan Miró|Salvador Dalí|Antoni Tàpies|Ramon Casas'],
  ['Qui va pintar "La nit estrellada"?','Van Gogh|Monet|Munch|Cézanne'],
  ['Qui va pintar "El crit"?','Edvard Munch|Gustav Klimt|Van Gogh|Kandinsky'],
  ['En quina ciutat hi ha el Teatre-Museu Dalí?','Figueres|Cadaqués|Girona|Barcelona'],
  ['Qui va escriure "La plaça del Diamant"?','Mercè Rodoreda|Montserrat Roig|Maria Aurèlia Capmany|Víctor Català'],
  ['A qui deien "el Rei del Rock"?','Elvis Presley|Chuck Berry|Little Richard|Jerry Lee Lewis'],
  ['Quin grup va cantar "Hey Jude"?','The Beatles|The Rolling Stones|Queen|The Beach Boys'],
  ['De quin país era el grup ABBA?','Suècia|Noruega|Dinamarca|Finlàndia'],
  ['Quin instrument tocava Jimi Hendrix?','Guitarra|Bateria|Baix|Piano'],
  ['Qui va pintar "Las Meninas"?','Velázquez|Goya|El Greco|Murillo'],
  ['Com es diu el protagonista de "El rei lleó"?','Simba|Mufasa|Nala|Scar'],
  ['Quina pel·lícula va guanyar 11 Oscars com Titanic i Ben-Hur?','El retorn del rei|Avatar|El Padrí|Forrest Gump'],
  ['Com es diu el vaquer de "Toy Story"?','Woody|Buzz|Jessie|Rex'],
  ['En quina ciutat viuen els Simpson?','Springfield|Shelbyville|Quahog|South Park'],
  ['Qui va dirigir "Pulp Fiction"?','Quentin Tarantino|Martin Scorsese|Francis Ford Coppola|Steven Spielberg'],
  ['Quin actor fa de Jack Sparrow?','Johnny Depp|Orlando Bloom|Brad Pitt|Tom Cruise'],
  ['Com es diu el mag que guia la Comunitat de l\'Anell?','Gandalf|Saruman|Dumbledore|Merlí'],
  ['A quina sèrie surt Walter White?','Breaking Bad|Narcos|Ozark|The Wire'],
  ['Quina sèrie va d\'un atracament a la Fàbrica de Moneda?','La casa de papel|Élite|Vis a vis|El ministerio del tiempo'],
  ['De quin color és la píndola que es pren Neo a Matrix?','Vermella|Blava|Verda|Groga'],
  ['De quin país és originari el sushi?','Japó|Xina|Corea|Tailàndia'],
  ['Quin és l\'ingredient principal del guacamole?','Alvocat|Pebrot|Tomàquet|Ceba'],
  ['De què es fa l\'hummus?','Cigrons|Llenties|Mongetes|Pèsols'],
  ['De quina fruita es fa la sidra?','Poma|Pera|Raïm|Préssec'],
  ['Quin formatge porta la pizza margarita?','Mozzarella|Parmesà|Gouda|Cheddar'],
  ['De quin país és el ceviche?','Perú|Mèxic|Xile|Argentina'],
  ['Quin fruit sec porta el torró de Xixona?','Ametlla|Avellana|Nou|Pinyó'],
  ['Quina beguda es fa amb llúpol?','Cervesa|Vi|Sidra|Rom'],
  ['De quina planta surt la xocolata?','Cacau|Cafè|Vainilla|Canyella'],
  ['Qui va fundar Microsoft?','Bill Gates|Steve Jobs|Elon Musk|Mark Zuckerberg'],
  ['Quina empresa fa la PlayStation?','Sony|Nintendo|Microsoft|Sega'],
  ['En quin any es va fundar Google?','1998|2001|1995|2004'],
  ['Quina xarxa social tenia un ocell blau de logotip?','Twitter|Facebook|Instagram|Snapchat'],
  ['Quants bits té un byte?','8|4|16|10'],
  ['Com es diu el germà de Mario a Super Mario?','Luigi|Wario|Toad|Yoshi'],
  ['Com es diu "gràcies" en japonès?','Arigatō|Konnichiwa|Sayōnara|Kanpai'],
  ['Quina és la llengua oficial del Brasil?','Portuguès|Castellà|Brasiler|Anglès'],
  ['Quantes llengües oficials té Suïssa?','4|3|2|5'],
  ['Com es diu "sandía" en català?','Síndria|Meló|Pinya|Préssec'],
  ['Quants anells té la bandera olímpica?','5|4|6|7'],
  ['Cada quants anys es fa el Mundial de futbol?','4|2|3|5']
];
async function quiz(list){
  const pts=new Map(list.map(p=>[p,0])),qs=fresh('quiz',QUIZ,3),L=['A','B','C','D'],LC=['#ff5a5f','#ffb400','#2ec4b6','#3a86ff'];
  let n=0;
  for(const [q,o] of qs){
    n++;const opts=Array.isArray(o)?o:o.split('|');const right=opts[0];const sh=shuffle(opts);
    info('Pregunta '+n+' de '+qs.length);foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;gap:22px;justify-items:center;width:100%"><div class="big" style="font-size:clamp(28px,3.4vw,48px);max-width:900px">${esc(q)}</div><div class="qopts">${sh.map((x,i)=>`<div id="qo${i}"><b style="background:${LC[i]}">${L[i]}</b>${esc(x)}</div>`).join('')}</div></div>`);
    const ans=new Map(),t0=Date.now();
    mgAll(list,{g:'quiz',opts:sh.map((x,i)=>({id:String(i),name:x}))});
    listen((p,d)=>{if(d.a==='choice'&&!ans.has(p)){ans.set(p,{v:+d.v,t:Date.now()});mg(p,{g:'msg',msg:'Resposta enviada!'})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,{v:Math.random()<.6?sh.indexOf(right):Math.floor(Math.random()*4),t:Date.now()})},1500+Math.random()*7000));
    await timerBar(12000,()=>ans.size>=list.length);stop();
    const ri=sh.indexOf(right);$('#qo'+ri).classList.add('ok');$('#qo'+ri).parentNode.classList.add('rev');
    const got=[];list.forEach(p=>{const a=ans.get(p);if(a&&a.v===ri){pts.set(p,pts.get(p)+50+Math.max(0,50-Math.round((a.t-t0)/240)));got.push(p)}});
    foot(list,p=>got.includes(p)?'ok':(ans.has(p)?'bad':''),p=>pts.get(p)+' pts');X.sfx(got.length?'good':'bad');
    mgAll(list,{g:'msg',msg:'Resposta: '+right});
    await sleep(2600);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 6. CALCULA =============== */
const EST=[
  ['En quin any es van fer els Jocs Olímpics de Barcelona?',1992,''],
  ['Quants metres té una marató?',42195,'m'],
  ['A quina alçada està la cistella de bàsquet?',305,'cm'],
  ['Quants ossos té un adult?',206,''],
  ['Quants metres fa de llarg una pista de bàsquet FIBA?',28,'m'],
  ['A quina alçada està la xarxa de voleibol masculí?',243,'cm'],
  ['A quina distància està la línia de 3 punts FIBA?',675,'cm'],
  ['Quants km fa la Terra de perímetre a l\'equador?',40075,'km'],
  ['En quin any es va fundar el FC Barcelona?',1899,''],
  ['Quants països té la Unió Europea?',27,''],
  ['Quants metres fa d\'alt l\'Everest?',8849,'m'],
  ['Quantes caselles té el tauler de SambaParty?',60,''],
['Quantes tecles té un piano?',88,''],
  ['Quants km hi ha per carretera de Barcelona a Madrid?',620,'km'],
  ['Quants anys va durar la Guerra dels Cent Anys?',116,'anys'],
  ['Quants grams pesa una pilota de tennis?',58,'g'],
  ['A quina temperatura bull l\'aigua al cim de l\'Everest?',70,'°C'],
  ['Quants milions d\'habitants té Catalunya?',8,'milions'],
  ['Quantes caselles té un tauler d\'escacs?',64,''],
  ['Quantes cartes té una baralla de pòquer (sense comodins)?',52,''],
  ['En quin any es va inaugurar la Torre Eiffel?',1889,''],
  ['Quants litres de sang té un adult?',5,'litres'],
  ['En quin any va néixer Gaudí?',1852,''],
  ['Quants metres fa la Torre Eiffel?',330,'m'],
  ['Quants països són membres de l\'ONU?',193,''],
  ['A quina velocitat pot córrer un guepard?',110,'km/h'],
  ['Quants anys va viure Picasso?',91,'anys'],
  ['Quantes estrelles té la bandera de la UE?',12,''],
  ['En quin any va sortir la primera Game Boy?',1989,''],
  ['Quants pisos té el Burj Khalifa?',163,''],
  ['Quantes hores té una setmana?',168,'h'],
  ['Quants ossos té una mà humana?',27,''],
  ['A quina temperatura es fon el ferro?',1538,'°C'],
  ['Quants grams de sucre porta una llauna de Coca-Cola?',35,'g'],
  ['Quants metres fa el Tibidabo?',512,'m'],
  ['En quin any es va fer el primer Mundial de futbol?',1930,''],
  ['Quantes síl·labes té "electroencefalograma"?',8,''],
  ['En quin any va arribar Colom a Amèrica?',1492,''],
  ['Quants dies triga la Lluna a fer una volta a la Terra (aprox.)?',27,'dies'],
  ['Quants km fa de llarg la Gran Muralla xinesa (aprox.)?',21000,'km'],
  ['Quants metres de profunditat té la fossa de les Mariannes?',11000,'m'],
  ['En quin any es va estrenar la primera pel·lícula de Star Wars?',1977,''],
  ['Quants llibres té la saga de Harry Potter?',7,''],
  ['Quants anys té la Terra (milions d\'anys)?',4500,'milions'],
  ['Quants metres fa la Sagrada Família amb la torre de Jesús?',172,'m'],
  ['Quants grams pesa un ou de gallina mitjà?',60,'g']
];
async function calcula(list){
  const pts=new Map(list.map(p=>[p,0])),qs=fresh('est',EST,3);let n=0;
  for(const [q,ansV,unit] of qs){
    n++;info('Pregunta '+n+' de '+qs.length+' · guanya qui s\'hi acosta més');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div class="big" style="font-size:clamp(30px,3.6vw,52px);max-width:900px">${esc(q)}${unit?`<br><small style="font-size:26px;opacity:.7">(en ${esc(unit)})</small>`:''}</div>`);
    const ans=new Map();
    mgAll(list,{g:'number',q});
    listen((p,d)=>{if(d.a==='number'&&!ans.has(p)&&isFinite(+d.v)){ans.set(p,+d.v);mg(p,{g:'msg',msg:'Has dit '+d.v})}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,Math.round(ansV*(.6+Math.random()*.8)))},2000+Math.random()*9000));
    await timerBar(18000,()=>ans.size>=list.length);stop();
    const ord=[...ans.entries()].sort((a,b)=>Math.abs(a[1]-ansV)-Math.abs(b[1]-ansV));
    ord.forEach(([p,v],i)=>pts.set(p,pts.get(p)+(Math.abs(v-ansV)===0?list.length+2:list.length-i)));
    X.sfx('good');mgAll(list,{g:'msg',msg:'Resposta: '+ansV});
    await table([{p:{name:'Resposta correcta',char:null,color:'#ffd166'},txt:String(ansV)+(unit?' '+unit:'')}].concat(ord.map(([p,v])=>({p,txt:String(v)}))),'Resposta: '+ansV,3400);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 7. PINTURILLO =============== */
/* dibuixos: cada peça es traça i després s'omple de color. p=path, c=cercle "cx cy r", e=el·lipse "cx cy rx ry" */
const DRAW=[
  {w:['cohet','coet','cohete','nau','nau espacial','cohetes'],d:[['p','M100 20C130 50 135 110 125 150H75C65 110 70 50 100 20Z','#f2f2f2'],['p','M100 20C112 32 118 42 120 50H80C82 42 88 32 100 20Z','#ff5a5f'],['c','100 82 14','#5bc0eb'],['p','M75 118L48 165L78 150Z','#ff5a5f'],['p','M125 118L152 165L122 150Z','#ff5a5f'],['p','M84 152Q100 205 116 152Z','#ffb400'],['p','M92 152Q100 180 108 152Z','#ff7a1a']]},
  {w:['far','faro'],d:[['p','M20 178Q40 168 60 178T100 178T140 178T180 178V195H20Z','#19b5c9'],['p','M80 172L90 62H110L120 172Z','#ffffff'],['p','M84 138H116L118 154H82Z','#ff5a5f'],['p','M87 100H113L115 116H85Z','#ff5a5f'],['p','M88 40H112V62H88Z','#ffd166'],['p','M84 40L100 20L116 40Z','#ff5a5f'],['p','M88 51L38 34L38 68Z','#fff3b0'],['p','M112 51L162 34L162 68Z','#fff3b0']]},
  {w:['cactus'],d:[['p','M70 150H130L122 186H78Z','#d98c4a'],['p','M88 150V62Q100 38 112 62V150Z','#3cb35c'],['p','M88 112H72Q60 112 60 100V80Q60 70 68 70Q76 70 76 80V96H88Z','#3cb35c'],['p','M112 96H128Q140 96 140 84V64Q140 54 132 54Q124 54 124 64V80H112Z','#3cb35c'],['c','100 52 7','#ff8fab'],['p','M95 82l-5-2M105 102l5-2M95 126l-5 2M105 70l5-2',null]]},
  {w:['pop','pulpo','polp'],d:[['p','M70 98C60 130 84 140 66 168','#b388ff'],['p','M88 100C84 136 102 142 90 172','#b388ff'],['p','M112 100C116 136 98 142 110 172','#b388ff'],['p','M130 98C140 130 116 140 134 168','#b388ff'],['p','M58 102C50 38 150 38 142 102Z','#b388ff'],['c','84 80 7','#1f2d3d'],['c','116 80 7','#1f2d3d'],['p','M88 94Q100 104 112 94',null]]},
  {w:['castell','castillo'],d:[['p','M50 100H150V172H50Z','#c9d6dc'],['p','M50 100V88H62V100H74V88H86V100H98V88H110V100H122V88H134V100H150V88',null],['p','M28 172V70H60V172Z','#b0bec5'],['p','M140 172V70H172V172Z','#b0bec5'],['p','M24 70L44 32L64 70Z','#ff5a5f'],['p','M136 70L156 32L176 70Z','#ff5a5f'],['p','M86 172V136Q100 118 114 136V172Z','#8a5a2b'],['p','M44 32V14L60 20L44 26','#ffd166'],['p','M156 32V14L172 20L156 26','#ffd166']]},
  {w:['tortuga'],d:[['p','M55 128Q50 152 62 152Q72 152 70 128Z','#9be38b'],['p','M130 128Q128 152 140 152Q152 152 146 128Z','#9be38b'],['p','M40 130C40 66 160 66 160 130Z','#3cb35c'],['p','M70 130L80 100L100 90L120 100L130 130M80 100L100 116L120 100M100 116V130',null],['c','172 116 14','#9be38b'],['c','176 112 2.5','#1f2d3d'],['p','M40 126L24 134L40 136Z','#9be38b']]},
  {w:['hamburguesa','burger','hamburger'],d:[['p','M40 96C40 48 160 48 160 96Z','#f4a259'],['p','M38 100Q50 92 62 100T86 100T110 100T134 100T162 100V108H38Z','#6cbf5a'],['p','M42 108H158L140 124L120 110L100 126L80 110L60 124Z','#ffd166'],['p','M40 118H160V136Q160 142 154 142H46Q40 142 40 136Z','#7a4a1e'],['p','M40 146H160V158Q160 168 150 168H50Q40 168 40 158Z','#f4a259'],['c','80 70 2.5','#fff'],['c','100 62 2.5','#fff'],['c','120 70 2.5','#fff'],['c','96 80 2.5','#fff'],['c','132 82 2.5','#fff'],['c','66 84 2.5','#fff']]},
  {w:['pingui','pinguino','pinguins'],d:[['p','M56 100Q38 132 60 152Z','#1f2d3d'],['p','M144 100Q162 132 140 152Z','#1f2d3d'],['e','100 110 45 66','#1f2d3d'],['e','100 124 30 48','#ffffff'],['c','88 76 7','#ffffff'],['c','112 76 7','#ffffff'],['c','89 77 3','#1f2d3d'],['c','111 77 3','#1f2d3d'],['p','M90 88L110 88L100 102Z','#ffb400'],['p','M76 174Q88 186 100 174Z','#ffb400'],['p','M100 174Q112 186 124 174Z','#ffb400']]},
  {w:['guitarra','guitarres'],d:[['p','M100 94C78 94 72 114 82 124C54 132 58 176 100 179C142 176 146 132 118 124C128 114 122 94 100 94Z','#d98c4a'],['c','100 144 11','#5e3d27'],['p','M95 98V30H105V98Z','#8a5a2b'],['p','M91 30V10H109V30Z','#5e3d27'],['p','M86 164H114',null],['p','M98 30V164M102 30V164',null]]},
  {w:['dinosaure','dinosaurio','dino','trex','t rex','tiranosaure'],d:[['p','M40 140Q60 120 80 120L90 80Q95 55 125 55Q150 55 155 75L150 90L120 92L118 110Q130 130 120 150L125 175H110L105 155H85L82 175H68L70 150Q50 150 40 140Z','#6cbf5a'],['c','135 68 4','#1f2d3d'],['p','M118 112L132 118L126 126',null],['p','M128 90L131 96L134 90L137 96L140 90',null],['p','M92 78L84 68L96 73M98 64L94 52L104 59M108 58L108 46L116 55','#ffd166']]},
  {w:['bicicleta','bici'],d:[['c','52 138 30','#ffffff'],['c','148 138 30','#ffffff'],['c','52 138 4','#1f2d3d'],['c','148 138 4','#1f2d3d'],['p','M52 138L86 88H134L148 138M86 88L108 138L134 88M108 138H52',null],['p','M78 78H98','#ff5a5f'],['p','M134 88L128 66H146','#ff5a5f']]},
  {w:['sol','platja','sol i platja'],d:[['p','M0 150Q50 140 100 150T200 150V200H0Z','#19b5c9'],['p','M0 170H200V200H0Z','#f4d48c'],['c','100 80 32','#ffd166'],['p','M100 32V14M100 128V146M52 80H34M148 80H166M66 46L54 34M134 46L146 34M66 114L54 126M134 114L146 126',null],['p','M86 76a4 4 0 1 0 1 0M114 76a4 4 0 1 0 1 0M86 92Q100 104 114 92',null]]},
{w:['casa','caseta','casa'],d:[['p','M40 100L100 45L160 100Z','#ff5a5f'],['p','M50 100H150V175H50Z','#ffd166'],['p','M88 175V135H112V175Z','#8a5a2b'],['p','M62 115H82V135H62Z','#5bc0eb'],['p','M118 115H138V135H118Z','#5bc0eb'],['p','M125 70V45H140V82Z','#b0bec5']]},
  {w:['arbre','pomera','arbol'],d:[['p','M90 190V120H110V190Z','#8a5a2b'],['c','100 85 50','#3cb35c'],['c','70 100 28','#2e9e4f'],['c','132 100 28','#2e9e4f'],['c','85 70 6','#ff5a5f'],['c','120 90 6','#ff5a5f']]},
  {w:['peix','pez','peixos'],d:[['e','95 100 55 32','#ffb400'],['p','M148 100L185 70V130Z','#f77f00'],['c','68 92 7','#ffffff'],['c','68 92 3','#1f2d3d'],['p','M90 80Q100 100 90 120',null],['p','M40 108Q50 114 58 108',null]]},
  {w:['gelat','helado','gelats','cucurull'],d:[['p','M70 105L100 185L130 105Z','#e0a96d'],['c','100 92 32','#ff8fab'],['c','100 55 26','#fff3b0'],['c','100 30 7','#ff5a5f'],['p','M80 120L120 140M85 140L115 125',null]]},
  {w:['sol','sun'],d:[['c','100 100 40','#ffd166'],['p','M100 20V45M100 155V180M20 100H45M155 100H180M43 43L61 61M139 139L157 157M157 43L139 61M61 139L43 157',null],['c','86 92 4','#1f2d3d'],['c','114 92 4','#1f2d3d'],['p','M84 112Q100 126 116 112',null]]},
  {w:['cotxe','coche','cotxes','auto'],d:[['p','M30 140V115Q30 105 45 105L65 80Q72 72 85 72H120Q132 72 140 82L158 105Q172 106 172 118V140Z','#3a86ff'],['p','M72 103L86 84H112V103Z','#c8f0fc'],['p','M120 84H134L148 103H120Z','#c8f0fc'],['c','62 142 16','#1f2d3d'],['c','140 142 16','#1f2d3d'],['c','62 142 6','#b0bec5'],['c','140 142 6','#b0bec5']]}
];
async function pintura(list){
  const pts=new Map(list.map(p=>[p,0])),rounds=fresh('draw',DRAW,4);/* ~17 s per dibuix */let n=0;
  for(const dr of rounds){
    n++;info('Dibuix '+n+' de '+rounds.length+' · escriviu què és!');foot(list,null,p=>pts.get(p)+' pts');
    const el=(x,i)=>{const [t,a,f]=x,st=`stroke-dasharray:1;stroke-dashoffset:1;fill:${f||'none'};fill-opacity:0`;if(t==='c'){const [cx,cy,r]=a.split(' ');return `<circle id="dp${i}" cx="${cx}" cy="${cy}" r="${r}" pathLength="1" style="${st}"/>`}if(t==='e'){const [cx,cy,rx,ry]=a.split(' ');return `<ellipse id="dp${i}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" pathLength="1" style="${st}"/>`}return `<path id="dp${i}" d="${a}" pathLength="1" style="${st}"/>`};
    body(`<svg class="draw" viewBox="0 0 200 200">${dr.d.map(el).join('')}</svg>`);
    const got=new Map(),t0=Date.now(),D=16000;
    mgAll(list,{g:'text',title:'Què és el dibuix?'});
    listen((p,d)=>{if(d.a!=='text'||got.has(p))return;if(dr.w.includes(norm(d.v))||dr.w.some(w=>norm(d.v).split(' ').includes(w))){got.set(p,Date.now());mg(p,{g:'msg',msg:'Correcte!'});X.sfx('good');foot(list,q=>got.has(q)?'ok':'',q=>pts.get(q)+' pts')}else mg(p,{g:'text',title:'No... torna-ho a provar!'})});
    list.filter(p=>p.bot).forEach(p=>{if(Math.random()<.75)setTimeout(()=>{if(!got.has(p)){got.set(p,Date.now());foot(list,q=>got.has(q)?'ok':'',q=>pts.get(q)+' pts')}},4000+Math.random()*10000)});
    /* el dibuix es fa traç a traç */
    const per=(D*.75)/dr.d.length;
    (async()=>{for(let i=0;i<dr.d.length;i++){const e=$('#dp'+i);if(!e)return;e.style.transition=`stroke-dashoffset ${per*.7}ms linear, fill-opacity ${per*.3}ms ease ${per*.7}ms`;e.style.strokeDashoffset='0';e.style.fillOpacity='1';await sleep(per)}})();
    await timerBar(D,()=>got.size>=list.length);stop();
    dr.d.forEach((_,i)=>{const e=$('#dp'+i);if(e){e.style.transition='none';e.style.strokeDashoffset='0';e.style.fillOpacity='1'}});
    [...got.entries()].forEach(([p,t])=>pts.set(p,pts.get(p)+Math.max(20,100-Math.round((t-t0)/170))));
    info('Era: '+dr.w[0].toUpperCase());foot(list,q=>got.has(q)?'ok':'bad',q=>pts.get(q)+' pts');
    mgAll(list,{g:'msg',msg:'Era: '+dr.w[0]});
    await sleep(2400);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 8. RESPOSTA RARA =============== */
const RARA=[
  'Un objecte de fusta','Una capital d\'Europa','Un animal que viu al mar','Una cosa que trobes a la cuina','Un esport',
  'Una fruita','Una cosa que es pot portar al cap','Un instrument musical','Un país d\'Amèrica','Una cosa de color vermell',
  'Un animal amb potes','Una professió','Una cosa que hi ha a la platja','Un menjar que es pot fregir','Una cosa que fa soroll',
  'Una eina','Un mitjà de transport','Una cosa que cap dins d\'una motxilla','Un ocell','Una part del cos',
'Una cosa que trobes en un hospital','Un personatge de dibuixos animats','Una cosa freda','Un animal de granja','Una marca de cotxes',
  'Una cosa que fa olor','Un esmorzar','Una cosa rodona','Un superpoder','Un ingredient de pizza',
  'Una ciutat de Catalunya','Una cosa que es pot llegir','Un regal d\'aniversari','Una cosa que hi ha al lavabo','Un insecte',
  'Un color','Una cosa que es pot trencar','Un joc de taula','Una cosa de plàstic','Un animal de la selva',
  'Una cosa que et poses als peus','Una cosa que fa por','Una cosa enganxosa','Un lloc per anar de vacances','Una verdura',
  'Una cosa que es pot inflar','Un dolç','Una cosa que hi ha al cel','Una cosa que es pot llançar','Un ball',
  'Una cosa que portes a la butxaca','Un animal que fa molt soroll','Una cosa que fas a l\'estiu','Un objecte de metall','Una beguda',
  'Una cosa que hi ha en una oficina','Un nom de gos','Una cosa punxeguda','Una cosa que es pot plegar','Un país d\'Àsia'
];
const BOT_RARA=['ornitorinc','xilòfon','Liechtenstein','escuradents','boomerang','quimono','periscopi','espàtula','granota','Andorra',
'tamborí','zepelí','cleptòman','periquito','Uzbekistan','carbassó','bumerang','didal','escafandra','xumet'
];
async function rara(list){
  const pts=new Map(list.map(p=>[p,0])),qs=fresh('rara',RARA,3);let n=0;
  for(const q of qs){
    n++;info('Ronda '+n+' de '+qs.length+' · guanya la resposta més rara');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;justify-items:center;gap:16px"><div class="big" style="font-size:clamp(34px,4.4vw,64px);max-width:950px">“${esc(q)}”</div><div style="font:800 20px Nunito;opacity:.85">Una sola paraula: la més rara que encaixi amb la consigna!</div></div>`);
    const ans=new Map();
    mgAll(list,{g:'word',title:q,sub:'Una sola paraula, la més rara que encaixi'});
    listen((p,d)=>{if(d.a==='text'&&!ans.has(p)&&String(d.v).trim()){ans.set(p,String(d.v).trim().split(/\s+/)[0].slice(0,30));mg(p,{g:'msg',msg:'Resposta enviada! Mira la tele'});foot(list,x=>ans.has(x)?'ok':'',x=>pts.get(x)+' pts')}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,BOT_RARA[Math.floor(Math.random()*BOT_RARA.length)])},3000+Math.random()*15000));
    await timerBar(35000,()=>ans.size>=list.length);stop();
    const entries=shuffle([...ans.entries()]);
    if(!entries.length){body('<div class="big">Ningú ha respost!</div>');await sleep(1500);continue}
    const L='ABCDEFGH';
    body(`<div style="display:grid;gap:10px;width:min(900px,100%)">${entries.map(([p,t],i)=>`<div style="background:rgba(255,255,255,.14);border-radius:16px;padding:12px 18px;font:400 28px 'Lilita One'"><b style="color:#ffd166">${L[i]}</b> · ${esc(t)}</div>`).join('')}</div>`);
    let order=null,comment='';
    if(window.AI&&AI.on()){
      info('La IA està decidint...');
      const r=await AI.json(`Ets el jutge d'un joc de festa entre amics catalans. La consigna era: "${q}". Cada jugador havia d'escriure UNA paraula que COMPLEIXI la consigna de veritat i que sigui com més rara i inesperada millor.
Respostes:\n${entries.map(([p,t],i)=>L[i]+': '+t).join('\n')}
Criteris, en aquest ordre:
1) VALIDESA (sigues estricte): una resposta és vàlida només si de veritat encaixa amb la consigna en el món real. Descarta-la si no hi encaixa, si és inventada, si és un acudit sense sentit o si està molt fora de context. Accepta faltes d'ortografia petites i paraules en castellà o anglès si són correctes.
2) RARESA (entre les vàlides): guanya la que menys gent pensaria però que és 100% correcta i enginyosa. Les respostes òbvies o més típiques van al final. Una resposta rara però incorrecta NO pot guanyar mai.
Respon NOMÉS amb JSON: {"ordre":["lletres de les vàlides, de la més rara a la més típica"],"no_valides":["lletres"],"motius":{"lletra":"per què no val, molt curt"},"comentari":"una frase curta i graciosa en català sobre la guanyadora"}`);
      if(r&&Array.isArray(r.ordre)){order=r.ordre.map(x=>L.indexOf(String(x).trim().toUpperCase()[0])).filter(i=>i>=0&&i<entries.length);entries.forEach((_,i)=>{if(!order.includes(i))order.push(i)});comment=r.comentari||'';const bad=(r.no_valides||[]).map(x=>L.indexOf(String(x).trim().toUpperCase()[0]));bad.forEach(i=>{if(i>=0){entries[i].bad=true;const m=r.motius&&(r.motius[L[i]]||r.motius[L[i].toLowerCase()]);if(m)entries[i].why=String(m).slice(0,60)}});order=order.filter(i=>!entries[i].bad).concat(order.filter(i=>entries[i].bad))}
    }
    if(!order){ /* votació entre vosaltres */
      info('Voteu al mòbil la resposta més rara (no pots votar la teva)');
      const votes=new Map();
      list.forEach(p=>mg(p,{g:'choice',title:'Quina és la més rara?',opts:entries.map(([q2,t],i)=>({id:String(i),name:L[i]+' · '+t})).filter((o,i)=>entries[i][0]!==p)}));
      listen((p,d)=>{if(d.a==='choice'&&!votes.has(p)){votes.set(p,+d.v);mg(p,{g:'msg',msg:'Vot enviat!'})}});
      list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!votes.has(p)){const c=entries.map((e,i)=>i).filter(i=>entries[i][0]!==p);votes.set(p,c[Math.floor(Math.random()*c.length)])}},1500+Math.random()*6000));
      await timerBar(20000,()=>votes.size>=list.length);stop();
      const cnt=entries.map((_,i)=>[...votes.values()].filter(v=>v===i).length);
      order=entries.map((_,i)=>i).sort((a,b)=>cnt[b]-cnt[a]);
      comment=cnt[order[0]]+' vots';
    }
    order.forEach((i,k)=>{const p=entries[i][0];if(!entries[i].bad)pts.set(p,pts.get(p)+Math.max(1,list.length-k)*10)});
    const w=entries[order[0]];X.sfx('fanfare');
    mgAll(list,{g:'msg',msg:'Guanya '+w[0].name+': '+w[1]});
    await table(order.map(i=>({p:entries[i][0],txt:entries[i][1]+(entries[i].bad?' ✗ no val'+(entries[i].why?': '+entries[i].why:''):'')})),'Guanya '+w[0].name+(comment?' · '+comment:''),4800);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 9. DE PARAULA A PARAULA =============== */
const PAIRS=[['vaixell','formiga'],['platja','neu'],['pilota','lluna'],['gat','avió'],['pizza','muntanya'],['rellotge','peix'],['guitarra','bosc'],['cotxe','mar'],['llibre','foc'],['sabata','estrella'],['pa','tren'],['bicicleta','xocolata'],['hospital','festa'],['ordinador','platan'],['volcà','gelat'],
['mòbil','vaca'],['escola','oceà'],['cadira','núvol'],['dinosaure','telèfon'],['formatge','lluna'],['bombeta','abella'],['rellotge','platja'],['jungla','ordinador'],['tren','poma'],['tomàquet','avió'],['paraigua','desert'],['castell','pizza'],['nas','tren'],['ou','ciutat'],['bruixa','supermercat'],['gos','espai'],['sabó','volcà'],['nevera','pirata'],['cine','granja'],['guitarra','hospital'],['mitjó','tempesta'],['pinya','metro'],['mapa','galeta'],['ploma','camió'],['vampir','platja']
];
const BOT_W=['aigua','mar','sol','casa','arbre','foc','vent','terra','llum','cel','fusta','sal','sorra','roda','camí'];
async function paraules(list){
  const pts=new Map(list.map(p=>[p,0])),rounds=fresh('pairs',PAIRS,2);let n=0;
  for(const [a,b] of rounds){
    n++;info('Ronda '+n+' de '+rounds.length+' · connecteu les paraules amb el mínim de passes');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;justify-items:center;gap:18px"><div class="big" style="font-size:clamp(40px,6vw,90px)"><span style="color:#ffd166">${esc(a.toUpperCase())}</span> → … → <span style="color:#2ec4b6">${esc(b.toUpperCase())}</span></div><div style="font:800 20px Nunito;opacity:.85;max-width:760px;text-align:center">Al mòbil, escriviu paraules relacionades una darrere l'altra fins que la darrera es pugui relacionar amb ${esc(b)}. Com menys paraules, millor!</div><div id="prog" class="mgFoot"></div></div>`);
    const res=new Map(),prog=new Map(),t0=Date.now();
    mgAll(list,{g:'chain',a,b,secs:60});
    const showProg=()=>{const e=$('#prog');if(e)e.innerHTML=list.map(p=>`<span class="chip ${res.has(p)?'ok':''}">${headHTML(p,28)}${esc(p.name)} · ${res.has(p)?res.get(p).c.length+' paraules':(prog.get(p)||0)+'...'}</span>`).join('')};
    showProg();
    listen((p,d)=>{if(d.a==='prog'){prog.set(p,d.v|0);showProg()}if(d.a==='chain'&&!res.has(p)&&Array.isArray(d.v)){res.set(p,{c:d.v.map(x=>String(x).slice(0,30)).filter(Boolean).slice(0,12),t:Date.now()-t0});mg(p,{g:'msg',msg:'Cadena enviada!'});showProg()}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!res.has(p)){res.set(p,{c:pickN(BOT_W,2+Math.floor(Math.random()*4)),t:Date.now()-t0});showProg()}},12000+Math.random()*40000));
    await timerBar(60000,()=>res.size>=list.length);stop();
    mgAll(list,{g:'msg',msg:'Temps! Mira la tele'});
    const entries=[...res.entries()];
    let valid=new Map(entries.map(([p])=>[p,{ok:true,why:''}]));
    if(entries.length&&window.AI&&AI.on()){
      info('La IA revisa les cadenes...');
      body('<div class="big">La IA revisa les cadenes...</div>');
      const r=await AI.json(`Joc de paraules en català. Cada jugador havia d'anar de "${a}" a "${b}" amb paraules on cada parella consecutiva estigui clarament relacionada (significat, associació habitual, part-tot, lloc, etc.). Sigues just però generós. Cadenes:\n${entries.map(([p,r],i)=>(i+1)+': '+[a,...r.c,b].join(' → ')).join('\n')}\nRespon NOMÉS JSON: {"resultats":[{"n":1,"valida":true,"motiu":"frase curta en català"}]}`);
      if(r&&Array.isArray(r.resultats))r.resultats.forEach(x=>{const e=entries[(x.n|0)-1];if(e)valid.set(e[0],{ok:!!x.valida,why:x.motiu||''})});
    }
    const ord=entries.sort((x,y)=>{const vx=valid.get(x[0]).ok,vy=valid.get(y[0]).ok;if(vx!==vy)return vx?-1:1;return x[1].c.length-y[1].c.length||x[1].t-y[1].t});
    ord.forEach(([p],k)=>{if(valid.get(p).ok)pts.set(p,pts.get(p)+Math.max(1,list.length-k)*10+20)});
    X.sfx('fanfare');
    body(`<div style="display:grid;gap:10px;width:min(980px,100%)">${ord.map(([p,r])=>{const v=valid.get(p);return `<div style="display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;background:${v.ok?'rgba(46,196,182,.35)':'rgba(255,90,95,.3)'};border-radius:16px;padding:10px 16px">${headHTML(p,40)}<span style="font:400 22px 'Lilita One'">${esc([a,...r.c,b].join(' → '))}${v.why?`<br><small style="font:700 14px Nunito;opacity:.85">${esc(v.why)}</small>`:''}</span><b style="font:400 24px 'Lilita One'">${v.ok?r.c.length+' paraules':'no val'}</b></div>`}).join('')||'<div class="big">Ningú ha enviat cap cadena</div>'}</div>`);
    await sleep(6500);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== utilitats per a proves amb llenç =============== */
const HIMG={};
function headImg(p){const c=charOf(p);if(!c)return null;if(!HIMG[c.id]){const i=new Image();i.src=c.img;HIMG[c.id]=i}return HIMG[c.id].complete&&HIMG[c.id].naturalWidth?HIMG[c.id]:null}
function drawHead(g,p,x,y,s){const im=headImg(p);if(im){const r=im.naturalWidth/im.naturalHeight;g.drawImage(im,x-s*r/2,y-s/2,s*r,s)}else{g.fillStyle=p.color||'#888';g.beginPath();g.arc(x,y,s/2,0,7);g.fill();g.fillStyle='#fff';g.font=`${s*.5}px Lilita One`;g.textAlign='center';g.textBaseline='middle';g.fillText((p.name||'?')[0],x,y)}}
function canvas(){body('<canvas id="cv" style="width:100%;height:100%;border-radius:22px;display:block"></canvas>');const c=$('#cv'),d=Math.min(2,devicePixelRatio||1);c.width=c.clientWidth*d;c.height=c.clientHeight*d;const g=c.getContext('2d');g.scale(d,d);return {c,g,W:c.clientWidth,H:c.clientHeight}}
const loop=(ms,fn)=>new Promise((res,rej)=>{const e=EPOCH,t0=performance.now();let last=t0;const f=now=>{if(e!==EPOCH){rej(SKIP);return}const dt=Math.min(.05,(now-last)/1000);last=now;const el=now-t0;if(fn(dt,el)===false||el>=ms){res();return}requestAnimationFrame(f)};requestAnimationFrame(f)});

/* =============== 10. SURF ESQUIVANT (inclinar) =============== */
async function surf(list){
  info('Gireu el mòbil com un volant per esquivar roques i taurons · 3 vides');
  mgAll(list,{g:'tilt',wheel:1,title:'Surf: gira el mòbil',sub:'Gira\'l com un volant: on l\'inclinis, hi anirà el surfista'});
  await sleep(2500);await countdown();
  const {g,W,H}=canvas();
  const st=new Map(list.map((p,i)=>[p,{x:(i/(Math.max(1,list.length-1))-.5)*1.2,t:0,lives:3,inv:0,out:null}]));
  listen((p,d)=>{if(d.a==='tilt'&&st.has(p))st.get(p).t=Math.max(-1,Math.min(1,+d.v||0))});
  const obs=[];let spawn=0,elapsed=0;const DUR=60000;
  await loop(DUR,(dt,el)=>{
    elapsed=el;const sp=.28+el/DUR*.5;
    spawn-=dt;if(spawn<=0){spawn=Math.max(.21,.66-el/DUR*.42);const big=Math.random()<.15;obs.push({x:Math.random()*2-1,y:-.1,k:Math.random()<.45?'shark':'rock',r:big?.15:.08+Math.random()*.05,ph:Math.random()*6});
      /* de tant en tant, una paret de roques amb un forat */
      if(el>15000&&Math.random()<.09){const gap=Math.random()*1.6-.8;for(let x=-1;x<=1;x+=.22)if(Math.abs(x-gap)>.36)obs.push({x,y:-.1,k:'rock',r:.08,ph:0})}}
    obs.forEach(o=>{o.y+=sp*dt*(o.k==='shark'?1.25:1);if(o.k==='shark')o.x=Math.max(-1,Math.min(1,o.x+Math.sin(el/400+o.ph)*dt*.5))});
    for(let i=obs.length-1;i>=0;i--)if(obs[i].y>1.15)obs.splice(i,1);
    st.forEach((s,p)=>{
      if(s.out)return;
      if(p.bot){const near=obs.filter(o=>o.y>.4&&o.y<.85).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];s.t=near&&Math.abs(near.x-s.x)<.25?(near.x>s.x?-1:1)*(.6+Math.random()*.4):s.t*.9+(Math.random()-.5)*.2}
      if(p.bot)s.x=Math.max(-1,Math.min(1,s.x+s.t*dt*1.6));else s.x+=(s.t-s.x)*Math.min(1,dt*9);s.inv=Math.max(0,s.inv-dt);
      if(!s.inv)for(const o of obs){if(Math.abs(o.y-.82)<o.r*1.1&&Math.abs(o.x-s.x)<o.r+.045){s.lives--;s.inv=1.8;X.sfx('bad');if(s.lives<=0){s.out=el;mg(p,{g:'msg',msg:'Fora! Has aguantat '+(el/1000).toFixed(1)+' s'})}break}}
    });
    /* dibuix */
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#0e7f9e');gr.addColorStop(1,'#2fc3d6');g.fillStyle=gr;g.fillRect(0,0,W,H);
    g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;for(let k=0;k<9;k++){const y=((k/9+el/3000)%1)*H;g.beginPath();for(let x=0;x<=W;x+=20)g.lineTo(x,y+Math.sin(x/40+k)*6);g.stroke()}
    for(let k=0;k<26;k++){const x=(k*137)%W,y=((k*.13+el/2600)%1)*H;g.fillStyle=`rgba(255,255,255,${.4+.4*Math.sin(el/120+k)})`;g.fillRect(x,y,3,3)}
    for(const side of[0,1]){const x0=side?W-W*.045:0,sw=W*.045;const sg2=g.createLinearGradient(side?x0:x0+sw,0,side?x0+sw:x0,0);sg2.addColorStop(0,'#f6dc9c');sg2.addColorStop(1,'#e9c47a');g.fillStyle=sg2;g.fillRect(x0,0,sw,H);
      g.fillStyle='rgba(255,255,255,.7)';g.beginPath();for(let y=0;y<=H;y+=12)g.lineTo(side?x0-3+Math.sin(y/20+el/300)*3:x0+sw+3+Math.sin(y/20+el/300)*3,y);g.lineTo(side?x0:x0+sw,H);g.lineTo(side?x0:x0+sw,0);g.fill();
      for(let k=0;k<4;k++){const py=((k/4+el/3000)%1)*H,px=x0+sw/2;g.strokeStyle='#8a5a2b';g.lineWidth=4;g.beginPath();g.moveTo(px,py);g.lineTo(px+(side?-6:6),py-26);g.stroke();g.fillStyle='#2e9e4f';for(let l=0;l<5;l++){g.save();g.translate(px+(side?-6:6),py-26);g.rotate(l*1.25);g.beginPath();g.ellipse(9,0,11,3.5,0,0,7);g.fill();g.restore()}}}
    const X2=x=>W/2+x*W*.44,Y2=y=>y*H;
    obs.forEach(o=>{const x=X2(o.x),y=Y2(o.y),r=o.r*W*.44;if(o.k==='rock'){g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(x,y+r*.55,r*1.25,r*.38,0,0,7);g.fill();const rg=g.createLinearGradient(x,y-r,x,y+r);rg.addColorStop(0,'#9aa5ad');rg.addColorStop(1,'#4a545c');g.fillStyle=rg;g.beginPath();g.moveTo(x-r,y+r*.6);g.quadraticCurveTo(x-r*.9,y-r*.4,x-r*.4,y-r*.75);g.quadraticCurveTo(x+r*.1,y-r*1.05,x+r*.5,y-r*.6);g.quadraticCurveTo(x+r*1.05,y-r*.1,x+r,y+r*.6);g.fill();g.fillStyle='rgba(255,255,255,.25)';g.beginPath();g.ellipse(x-r*.3,y-r*.45,r*.25,r*.12,-.4,0,7);g.fill()}
      else{const wv=Math.sin(el/150+o.ph);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.moveTo(x-r*1.1,y+r*.55);g.quadraticCurveTo(x,y+r*.25+wv*3,x+r*1.1,y+r*.55);g.stroke();const sg=g.createLinearGradient(x,y-r,x,y+r*.5);sg.addColorStop(0,'#5b6b78');sg.addColorStop(1,'#2a3640');g.fillStyle=sg;g.beginPath();g.moveTo(x-r*.65,y+r*.5);g.quadraticCurveTo(x-r*.1,y-r*.2,x+r*.25,y-r*1.05);g.quadraticCurveTo(x+r*.3,y-r*.2,x+r*.7,y+r*.5);g.fill()}});
    st.forEach((s,p)=>{if(s.out)return;const x=X2(s.x),y=Y2(.82);if(s.inv&&Math.floor(el/120)%2)return;g.fillStyle='rgba(255,255,255,.6)';for(let k=0;k<4;k++){g.beginPath();g.ellipse(x+(k-1.5)*10,y+30+k*8,10-k*2,4,0,0,7);g.fill()}
      g.save();g.translate(x,y+20);g.rotate(s.t*.35);g.fillStyle=p.color||'#ffb400';g.beginPath();g.ellipse(0,0,40,11,0,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(-34,0);g.lineTo(34,0);g.stroke();g.strokeStyle='#1f2d3d';g.lineWidth=2;g.beginPath();g.ellipse(0,0,40,11,0,0,7);g.stroke();g.restore();
      g.save();g.translate(x,y+18);g.rotate(s.t*.25);walker(g,p,0,0,70,0,false,1);g.restore();g.fillStyle='#fff';g.font='14px Nunito';g.textAlign='center';g.fillText('♥'.repeat(s.lives),x,y+44)});
    g.fillStyle='#fff';g.font='22px Lilita One';g.textAlign='left';g.fillText(Math.ceil((DUR-el)/1000)+' s',16,30);
    if([...st.values()].filter(s=>!s.out).length<=(list.length>1?1:0))return false; /* si només en queda un, ja ha guanyat */
  });
  stop();mgAll(list,{g:'msg',msg:'Fi del surf!'});
  const ranked=[...list].sort((a,b)=>{const A=st.get(a),B=st.get(b);if(!A.out!==!B.out)return A.out?1:-1;if(!A.out)return B.lives-A.lives;return B.out-A.out});
  ranked.forEach(p=>{const s=st.get(p);p.mgLabel=s.out?(s.out/1000).toFixed(1)+' s':s.lives+' vides'});return ranked;
}

/* =============== 11. EQUILIBRI DEL COCO (inclinar) =============== */
async function equilibri(list){
  info('Moveu el joystick perquè el coco no caigui · compte amb el vent!');
  mgAll(list,{g:'tilt2',joy:1,title:'Equilibri del coco',sub:'Mou el joystick cap als costats per mantenir el coco al mig'});
  await sleep(2500);await countdown();
  const {g,W,H}=canvas();
  const st=new Map(list.map(p=>[p,{t:0,x:0,v:0,out:null,err:0}]));
  listen((p,d)=>{if(d.a==='mv'&&Array.isArray(d.v)&&st.has(p))st.get(p).t=Math.max(-1,Math.min(1,+d.v[0]||0))});
  let wind=0,wt=0;const DUR=60000;
  await loop(DUR,(dt,el)=>{
    wt-=dt;if(wt<=0){wt=1.5+Math.random()*2.5;wind=(Math.random()*2-1)*(.6+el/DUR*1.6)}
    st.forEach((s,p)=>{if(s.out)return;
      if(p.bot){const want=-(s.x*2.2+s.v*1.1)-wind*.35+(Math.random()-.5)*.5;s.t+=(Math.max(-1,Math.min(1,want))-s.t)*Math.min(1,dt*(3+Math.random()*3))}
      s.v+=(s.t*2.6+wind+(Math.random()-.5)*.3)*dt;s.v*=.995;s.x+=s.v*dt;s.err+=Math.abs(s.x)*dt;
      if(Math.abs(s.x)>1){s.out=el;X.sfx('bad');mg(p,{g:'msg',msg:'El coco ha caigut! '+(el/1000).toFixed(1)+' s'})}});
    g.fillStyle='#8fdcf5';g.fillRect(0,0,W,H);
    const n=list.length,cols=Math.min(n,3),rows=Math.ceil(n/cols),cw=W/cols,ch=H/rows;
    list.forEach((p,i)=>{const s=st.get(p),cx=(i%cols+.5)*cw,cy=(Math.floor(i/cols)+.5)*ch,L=Math.min(cw,ch*1.4)*.36,ang=s.t*.45;
      g.save();g.translate(cx,cy+ch*.12);
      g.fillStyle='#8a5a2b';g.fillRect(-8,0,16,ch*.38);
      g.rotate(ang);g.fillStyle='#2e9e4f';g.fillRect(-L,-8,L*2,16);g.strokeStyle='#1f6b35';g.lineWidth=3;g.strokeRect(-L,-8,L*2,16);
      if(!s.out){g.fillStyle='#6b4226';g.beginPath();g.arc(s.x*L,-26,18,0,7);g.fill();g.fillStyle='#8a5a2b';g.beginPath();g.arc(s.x*L-5,-31,5,0,7);g.fill()}
      g.restore();
      drawHead(g,p,cx,cy-ch*.3,40);g.fillStyle=s.out?'#ff5a5f':'#0b3c5d';g.font='18px Lilita One';g.textAlign='center';g.fillText(s.out?'Fora '+(s.out/1000).toFixed(1)+'s':p.name,cx,cy-ch*.3+38)});
    g.fillStyle='#0b3c5d';g.font='22px Lilita One';g.textAlign='left';g.fillText(Math.ceil((DUR-el)/1000)+' s · vent '+(wind>0?'→':'←').repeat(Math.min(3,Math.ceil(Math.abs(wind)))),16,30);
    if([...st.values()].filter(s=>!s.out).length<=(list.length>1?1:0))return false; /* si només en queda un, ja ha guanyat */
  });
  stop();mgAll(list,{g:'msg',msg:'Fi de l\'equilibri!'});
  const ranked=[...list].sort((a,b)=>{const A=st.get(a),B=st.get(b);if(!A.out!==!B.out)return A.out?1:-1;if(!A.out)return A.err-B.err;return B.out-A.out});
  ranked.forEach(p=>{const s=st.get(p);p.mgLabel=s.out?(s.out/1000).toFixed(1)+' s':'aguanta!'});return ranked;
}

/* =============== 12. DIBUIXA TU =============== */
const WORDS=['efecte dòmino','apagada','tsunami','embussament','jet lag','selfie','wifi','fotosíntesi','gol en pròpia porta','eclipsi solar','festa sorpresa','casa encantada','ciutat submarina','carrera de relleus','mal de cap','atracament','pícnic','ressaca','tempesta de neu','terratrèmol','allau','naufragi','abducció','reciclatge','gravetat','camuflatge','hibernació','migració','evolució','eco','reflex al mirall','ombra','miratge','arc de Sant Martí doble','llum de lluna','posta de sol','marea alta','vertigen','insomni','al·lèrgia','esternut','singlot','pessigolles','calfreds','gelosia','enveja','vergonya','nostàlgia','sorpresa','por a les altures','claustrofòbia','cita a cegues','primer petó','comiat de solter','embaràs','jubilació','herència','mudança','entrevista de feina','examen final','graduació','casament','divorci','funeral víking','coronació','revolució','vaga','manifestació','eleccions','frontera','duana','passaport','esclavitud','democràcia','monopoli','inflació','hipoteca','loteria','casino','borsa','criptomoneda','influencer','streamer','youtuber','fake news','spoiler','meme','emoji','hashtag','captcha','clau USB','núvol (informàtic)','realitat virtual','intel·ligència artificial','robot aspirador','dron','patinet elèctric','semàfor intel·ligent'];
/* paraules difícils d'una sola paraula (però dibuixables) */
/* paraules de nivell mitjà: fàcils de dibuixar però que no et vénen al cap de seguida */
const WORD1=['abella','aranya','arc de sant martí','arpa','aspiradora','astronauta','balena','banyera','barca','bigoti','bomber','bombeta','bruixa','bufanda','cactus','cadenat','cafetera','calaix','camell','cangur','cargol','carretó','castell','cistella','clau','cocodril','coet','cometa','corona','croissant','cuiner','cullera','drac','dutxa','eclipsi','endoll','eriçó','escala','escombra','espantaocells','esquelet','esquirol','fantasma','far','flamenc','foguera','formiga','girafa','granota','grapadora','gronxador','grua','hamaca','helicòpter','iglú','imant','jardí','llapis','mag','malabarista','maleta','medusa','mirall','molinet','monopatí','motxilla','mussol','ninot','niu','pagès','pallasso','papallona','paracaigudes','paraigua','patinet','petxina','pingüí','pinta','pinya','pinzell','pirata','piràmide','pissarra','planxa','pop','raqueta','ratpenat','rellotge','robot','semàfor','sirena','sobre','sofà','submarí','tambor','tauró','tenda','termòmetre','tireta','tisores','tobogan','tornado','tortuga','tractor','trompeta','tsunami','unicorn','vampir','ventilador','volcà','xiulet','xurro','àncora'].filter(w=>!w.includes(' '));
async function dibuixa(list){
  const pts=new Map(list.map(p=>[p,0])),order=shuffle(list);let n=0;
  for(const dr of order){
    n++;const botDraw=dr.bot?DRAW[Math.floor(Math.random()*DRAW.length)]:null;const word=botDraw?botDraw.w[0]:fresh('words1',WORD1,1)[0];
    info('Ronda '+n+' de '+order.length+' · dibuixa '+dr.name+'! Els altres, endevineu');foot(list,p=>p===dr?'ok':'',p=>pts.get(p)+' pts');
    body(`<div style="display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;gap:10px;width:100%"><canvas id="dc" width="900" height="600" style="width:min(720px,100%);aspect-ratio:3/2;background:#fffdf6;border-radius:24px;box-shadow:0 10px 0 rgba(0,0,0,.3)"></canvas></div>`);
    const c=$('#dc'),g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';
    let last=null;
    const got=new Map(),t0=Date.now(),D=list.length>=6?40000:50000;
    /* pista: quantes lletres té, i cada 10 s se'n destapa una */
    const shown=new Set();const hintEl=document.createElement('div');hintEl.style.cssText="position:fixed;right:18px;top:50%;transform:translateY(-50%);z-index:5;background:#fff;border-radius:16px;padding:10px 14px;box-shadow:0 5px 0 rgba(0,0,0,.2);font:400 22px 'Lilita One',sans-serif;letter-spacing:.25em;color:#1f2d3d;white-space:nowrap";
    const drawHint=()=>{hintEl.textContent=[...word].map((ch,i)=>ch===' '?'\u00a0':shown.has(i)?ch.toUpperCase():'_').join('')};drawHint();$('#mg').appendChild(hintEl);
    const hintIv=setInterval(()=>{const left=[...word].map((ch,i)=>i).filter(i=>!shown.has(i)&&word[i]!==' ');if(left.length>2){shown.add(left[Math.floor(Math.random()*left.length)]);drawHint();X.sfx('tick')}},10000);
    mg(dr,{g:'drawer',word});
    list.filter(p=>p!==dr).forEach(p=>mg(p,{g:'text',title:'Què dibuixa '+dr.name+'?'}));
    listen((p,d)=>{
      if(p===dr&&d.a==='stroke'&&d.v){const v=d.v;if(v.clear){g.clearRect(0,0,900,600);last=null;return}g.strokeStyle=v.c||'#1f2d3d';g.lineWidth=v.w||8;const ps=v.p||[];if(v.n)last=null;g.beginPath();if(last)g.moveTo(last[0]*900,last[1]*600);else if(ps[0])g.moveTo(ps[0][0]*900,ps[0][1]*600);ps.forEach(q=>g.lineTo(q[0]*900,q[1]*600));g.stroke();last=ps[ps.length-1]||last;return}
      if(p!==dr&&d.a==='text'&&!got.has(p)){const a=norm(d.v),w=norm(word);if(a===w||a.split(' ').includes(w)||(a.length>3&&w.startsWith(a)&&w.length-a.length<=1)){got.set(p,Date.now());mg(p,{g:'msg',msg:'Correcte!'});X.sfx('good');foot(list,q=>q===dr||got.has(q)?'ok':'',q=>pts.get(q)+' pts')}else mg(p,{g:'text',title:'No és "'+String(d.v).slice(0,20)+'"... prova una altra!'})}
    });
    if(botDraw){ /* el bot dibuixa amb el dibuix preparat */
      const img=new Image();const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="600" height="600">${botDraw.d.map(([t,a,f])=>t==='c'?`<circle cx="${a.split(' ')[0]}" cy="${a.split(' ')[1]}" r="${a.split(' ')[2]}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4"/>`:t==='e'?`<ellipse cx="${a.split(' ')[0]}" cy="${a.split(' ')[1]}" rx="${a.split(' ')[2]}" ry="${a.split(' ')[3]}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4"/>`:`<path d="${a}" fill="${f||'none'}" stroke="#1f2d3d" stroke-width="4" stroke-linecap="round"/>`).join('')}</svg>`;
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);img.onload=()=>{let k=0;const iv=setInterval(()=>{k++;g.clearRect(0,0,900,600);g.save();g.beginPath();g.rect(150,0,600*k/12,600);g.clip();g.drawImage(img,150,0,600,600);g.restore();if(k>=12)clearInterval(iv)},1200)};
    }
    list.filter(p=>p.bot&&p!==dr).forEach(p=>{if(Math.random()<.7)setTimeout(()=>{if(!got.has(p)){got.set(p,Date.now());foot(list,q=>q===dr||got.has(q)?'ok':'',q=>pts.get(q)+' pts')}},6000+Math.random()*25000)});
    await timerBar(D,()=>got.size>=list.length-1);stop();clearInterval(hintIv);hintEl.remove();
    [...got.entries()].forEach(([p,t])=>{pts.set(p,pts.get(p)+Math.max(20,100-Math.round((t-t0)/500)));pts.set(dr,pts.get(dr)+25)});
    info('Era: '+word.toUpperCase());X.sfx(got.size?'fanfare':'bad');mgAll(list,{g:'msg',msg:'Era: '+word});
    foot(list,q=>q===dr||got.has(q)?'ok':'bad',q=>pts.get(q)+' pts');await sleep(3000);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 13. TIR DE COCOS =============== */
async function tir(list){
  info('Apunteu amb el dit al mòbil i dispareu cocos a les dianes');
  mgAll(list,{g:'aim'});
  await sleep(2500);await countdown();
  const {g,W,H}=canvas();
  const st=new Map(list.map(p=>[p,{x:.5,y:.5,cd:0,score:0,fx:[],bt:{x:.5,y:.5,t:0}}]));
  const shots=[];
  listen((p,d)=>{const s=st.get(p);if(!s)return;if(d.a==='aim'&&d.v){s.x=Math.max(0,Math.min(1,+d.v[0]));s.y=Math.max(0,Math.min(1,+d.v[1]))}if(d.a==='shot')shots.push(p)});
  const tg=[];let sp=0;const DUR=50000;
  const fire=(p)=>{const s=st.get(p);if(s.cd>0)return;s.cd=.35;X.sfx('hop');let hit=false;
    for(let i=tg.length-1;i>=0;i--){const t=tg[i];if(Math.hypot((t.x-s.x)*W,(t.y-s.y)*H)<t.r){s.score+=t.v;s.fx.push({x:t.x,y:t.y,t:.6,v:t.v});tg.splice(i,1);hit=true;X.sfx('good');break}}
    if(!hit)s.fx.push({x:s.x,y:s.y,t:.3,v:0})};
  await loop(DUR,(dt,el)=>{
    sp-=dt;if(sp<=0&&tg.length<7){sp=.5+Math.random()*.6;const big=Math.random()<.55,dir=Math.random()<.5?1:-1;tg.push({x:dir>0?-.05:1.05,y:.15+Math.random()*.6,vx:dir*(.08+Math.random()*.12)*(big?1:1.6),ph:Math.random()*6,r:big?46:28,v:big?1:3,k:Math.random()<.3?'parrot':'target'})}
    tg.forEach(t=>{t.x+=t.vx*dt;t.ph+=dt*2});for(let i=tg.length-1;i>=0;i--)if(tg[i].x<-.1||tg[i].x>1.1)tg.splice(i,1);
    while(shots.length)fire(shots.shift());
    st.forEach((s,p)=>{s.cd=Math.max(0,s.cd-dt);s.fx.forEach(f=>f.t-=dt);s.fx=s.fx.filter(f=>f.t>0);
      if(p.bot){s.bt.t-=dt;const T=tg[0];if(T){s.x+=(T.x-s.x)*dt*2.5+(Math.random()-.5)*.01;s.y+=(T.y+Math.sin(T.ph)*.03-s.y)*dt*2.5}if(s.bt.t<=0){s.bt.t=.6+Math.random()*.9;fire(p)}}});
    /* dibuix */
    const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#7fd6f5');gr.addColorStop(1,'#c8f0fc');g.fillStyle=gr;g.fillRect(0,0,W,H);
    g.fillStyle='#3f9f50';g.fillRect(0,H*.88,W,H*.12);
    tg.forEach(t=>{const x=t.x*W,y=t.y*H+Math.sin(t.ph)*H*.03;if(t.k==='target'){['#ff5a5f','#fff','#ff5a5f','#fff'].forEach((c,i)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,t.r*(1-i*.24),0,7);g.fill()})}else{g.fillStyle='#2ec4b6';g.beginPath();g.ellipse(x,y,t.r,t.r*.7,0,0,7);g.fill();g.fillStyle='#ffd166';g.beginPath();g.moveTo(x+t.r*.8*Math.sign(t.vx),y);g.lineTo(x+t.r*1.3*Math.sign(t.vx),y+6);g.lineTo(x+t.r*.8*Math.sign(t.vx),y+12);g.fill();g.fillStyle='#ff5a5f';g.beginPath();g.ellipse(x-t.r*.2*Math.sign(t.vx),y-t.r*.2,t.r*.6,t.r*.25,Math.sin(t.ph*4)*.5,0,7);g.fill()}
      g.fillStyle='#1f2d3d';g.font='16px Lilita One';g.textAlign='center';g.fillText('+'+t.v,x,y+t.r+16)});
    list.forEach(p=>{const s=st.get(p),x=s.x*W,y=s.y*H;g.strokeStyle=p.color||'#fff';g.lineWidth=4;g.beginPath();g.arc(x,y,18,0,7);g.moveTo(x-28,y);g.lineTo(x-8,y);g.moveTo(x+8,y);g.lineTo(x+28,y);g.moveTo(x,y-28);g.lineTo(x,y-8);g.moveTo(x,y+8);g.lineTo(x,y+28);g.stroke();drawHead(g,p,x+26,y-26,26);
      s.fx.forEach(f=>{g.fillStyle=f.v?'#ffd166':'rgba(255,255,255,.7)';g.font='28px Lilita One';g.fillText(f.v?'+'+f.v:'·',f.x*W,f.y*H-(.6-f.t)*60)})});
    g.fillStyle='#0b3c5d';g.font='22px Lilita One';g.textAlign='left';g.fillText(Math.ceil((DUR-el)/1000)+' s',16,30);
    g.textAlign='right';g.fillText(list.map(p=>p.name+' '+st.get(p).score).join(' · '),W-16,30);
  });
  stop();mgAll(list,{g:'msg',msg:'Fi del tir!'});
  const ranked=rankBy(list,p=>st.get(p).score);ranked.forEach(p=>p.mgLabel=st.get(p).score+' pts');return ranked;
}

/* =============== ORDENA-HO =============== */
const ORD=[
  ['Del més antic al més modern',[['Impremta','1440'],['Telescopi','1608'],['Màquina de vapor','1712'],['Bombeta','1879'],['Avió','1903']]],
  ['Del més proper al Sol al més llunyà',[['Mercuri',''],['Venus',''],['Mart',''],['Júpiter',''],['Neptú','']]],
  ['Del més lleuger al més pesat',[['Colibrí','4 g'],['Conill','2 kg'],['Llop','40 kg'],['Lleó','190 kg'],['Hipopòtam','1.500 kg']]],
  ['De la més baixa a la més alta',[['Montserrat','1.236 m'],['Montseny','1.706 m'],['Puigmal','2.913 m'],['Mont Blanc','4.808 m'],['Everest','8.849 m']]],
  ['De menys a més habitants',[['Girona','105.000'],['Saragossa','680.000'],['Barcelona','1,6 M'],['París','2,1 M'],['Madrid','3,4 M']]],
  ['Del més antic al més recent',[['Piràmides de Gizeh','2560 aC'],['Fundació de Roma','753 aC'],['Arribada a Amèrica','1492'],['Revolució Francesa','1789'],['Primera Guerra Mundial','1914']]],
  ['Del més curt al més llarg',[['Tàmesi','346 km'],['Ebre','910 km'],['Danubi','2.850 km'],['Mississipí','3.730 km'],['Nil','6.650 km']]],
  ['De la més antiga a la més nova',[['Parc Juràssic','1993'],['Titanic','1997'],['Shrek','2001'],['Avatar','2009'],['Frozen','2013']]],
  ['Del més baix al més alt',[['Torre de Pisa','56 m'],['Sagrada Família','172 m'],['Torre Eiffel','330 m'],['Empire State','443 m'],['Burj Khalifa','828 m']]],
  ['Del més petit al més gran',[['Andorra','468 km²'],['Bèlgica','30.000 km²'],['Portugal','92.000 km²'],['Espanya','506.000 km²'],['Brasil','8,5 M km²']]],
  ['Del més antic al més modern',[['Ràdio','1895'],['Televisió','1927'],['Ordinador personal','1977'],['Internet a casa','1991'],['Smartphone (iPhone)','2007']]],
  ['De menys a més potes',[['Serp','0'],['Gallina','2'],['Gos','4'],['Formiga','6'],['Aranya','8']]],
['Del nord al sud',[['Oslo','59,9° N'],['Berlín','52,5° N'],['París','48,9° N'],['Roma','41,9° N'],['Barcelona','41,4° N']]],
  ['Del planeta més petit al més gran',[['Mercuri','4.879 km'],['Mart','6.779 km'],['Venus','12.104 km'],['Terra','12.742 km'],['Júpiter','139.820 km']]],
  ['De menys a més calories (per 100 g)',[['Enciam','15'],['Poma','52'],['Pa','265'],['Xocolata','546'],['Oli d\'oliva','884']]],
  ['Del més lent al més ràpid',[['Cargol','0,05 km/h'],['Tortuga','0,3 km/h'],['Gallina','14 km/h'],['Cavall','70 km/h'],['Guepard','110 km/h']]],
  ['Del que va néixer abans al que va néixer després',[['Leonardo da Vinci','1452'],['Mozart','1756'],['Gaudí','1852'],['Einstein','1879'],['Picasso','1881']]],
  ['De la consola més antiga a la més nova',[['Atari 2600','1977'],['NES','1983'],['Game Boy','1989'],['PlayStation','1994'],['Wii','2006']]],
  ['Del país menys poblat al més poblat',[['Andorra','80.000'],['Islàndia','390.000'],['Portugal','10 M'],['Espanya','48 M'],['Japó','124 M']]],
  ['Del més fred al més calent',[['Nitrogen líquid','-196 °C'],['Gel sec','-78 °C'],['Gel','0 °C'],['Aigua bullint','100 °C'],['Lava','1.100 °C']]],
  ['De la xarxa social més antiga a la més nova',[['Facebook','2004'],['YouTube','2005'],['Twitter','2006'],['Instagram','2010'],['TikTok','2016']]],
  ['De menys a més costats',[['Triangle','3'],['Quadrat','4'],['Pentàgon','5'],['Hexàgon','6'],['Octàgon','8']]],
  ['Del més proper al més llunyà de Barcelona',[['Girona','100 km'],['Andorra','150 km'],['Madrid','500 km'],['París','830 km'],['Londres','1.140 km']]],
  ['De l\'oceà més petit al més gran',[['Àrtic',''],['Antàrtic',''],['Índic',''],['Atlàntic',''],['Pacífic','']]]
];
async function ordena(list){
  const pts=new Map(list.map(p=>[p,0])),sets=fresh('ord',ORD,3);let n=0;
  for(const [crit,items] of sets){
    n++;const sh=shuffle(items.map((it,i)=>({i,name:it[0],val:it[1]})));
    info('Ronda '+n+' de '+sets.length+' · toqueu-los en ordre al mòbil');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;gap:22px;justify-items:center;width:100%"><div class="big" style="font-size:clamp(30px,3.6vw,52px)">${esc(crit)}</div><div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center">${sh.map(x=>`<div style="background:rgba(255,255,255,.16);border-radius:18px;padding:16px 22px;font:400 28px 'Lilita One'">${esc(x.name)}</div>`).join('')}</div></div>`);
    const ans=new Map(),t0=Date.now();
    mgAll(list,{g:'order',title:crit,items:sh.map(x=>({id:String(x.i),name:x.name}))});
    listen((p,d)=>{if(d.a==='order'&&!ans.has(p)&&Array.isArray(d.v)){ans.set(p,{o:d.v.map(Number),t:Date.now()-t0});mg(p,{g:'msg',msg:'Ordre enviat! Mira la tele'});foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(ans.has(p))return;const o=[0,1,2,3,4];if(Math.random()<.7){const a=Math.floor(Math.random()*4);[o[a],o[a+1]]=[o[a+1],o[a]]}if(Math.random()<.3){const a=Math.floor(Math.random()*4);[o[a],o[a+1]]=[o[a+1],o[a]]}ans.set(p,{o,t:Date.now()-t0});foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')},4000+Math.random()*12000));
    await timerBar(25000,()=>ans.size>=list.length);stop();
    const rows=list.map(p=>{const a=ans.get(p);if(!a)return{p,g:0,s:0};const g=a.o.filter((v,k)=>v===k).length;const s=g*20+(g===5?30:0)+(g>=3?Math.max(0,20-Math.round(a.t/1250)):0);pts.set(p,pts.get(p)+s);return{p,g,s}}).sort((a,b)=>b.s-a.s);
    X.sfx('good');mgAll(list,{g:'msg',msg:'Mira l\'ordre correcte a la tele!'});
    body(`<div style="display:grid;gap:18px;justify-items:center;width:100%"><div class="big" style="font-size:36px">${esc(crit)}</div><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">${items.map((it,k)=>`<div style="background:#2ec4b6;border-radius:18px;padding:12px 18px;font:400 24px 'Lilita One';text-align:center"><small style="opacity:.8">${k+1}</small><br>${esc(it[0])}${it[1]?`<br><small style="font:800 15px Nunito">${esc(it[1])}</small>`:''}</div>`).join('')}</div><div class="tbl">${rows.map((r,i)=>`<div><span>${i+1}</span><span style="display:flex;align-items:center;gap:10px">${headHTML(r.p,36)}${esc(r.p.name)}</span><span>${r.g}/5 · +${r.s}</span></div>`).join('')}</div></div>`);
    await sleep(5200);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== MENTIDER =============== */
const HINT={platja:'estiu',gat:'casa',pizza:'sopar',guitarra:'música',avió:'viatge',cafè:'matí',futbol:'equip',neu:'hivern',cervesa:'bar',sol:'cel',tren:'viatge',poma:'arbre',Nadal:'desembre',bicicleta:'roda',mar:'aigua',dutxa:'casa',hospital:'salut',cine:'cap de setmana',pluja:'núvol',lleó:'animal',xocolata:'dolç',escola:'llibres',bosc:'verd',rei:'història',Instagram:'mòbil',vampir:'nit',sofà:'casa',gelat:'fred',pilot:'altura',bolígraf:'paper',muntanya:'caminar',taxi:'ciutat',festa:'nit',mòbil:'butxaca',dentista:'consulta',bombers:'urgència'};
const LIAR=[
  ['platja','piscina',['sorra','onades','tovallola'],['gespa','trampolí','clor']],
  ['gat','gos',['miola','bigotis','arrauxat'],['borda','passeig','os']],
  ['pizza','hamburguesa',['forn','formatge','italiana'],['pa','carn','patates']],
  ['guitarra','violí',['cordes','acords','pua'],['arc','orquestra','cordes']],
  ['avió','helicòpter',['aeroport','ales','pilot'],['hèlix','rescat','pilot']],
  ['cafè','te',['matí','tassa','negre'],['tassa','bossa','herbes']],
  ['futbol','rugbi',['porteria','gol','pilota'],['melé','oval','pilota']],
  ['neu','gel',['blanc','esquí','fred'],['patinar','glaçó','fred']],
  ['cervesa','vi',['escuma','canya','bar'],['raïm','copa','bodega']],
  ['sol','lluna',['calor','dia','estiu'],['nit','fases','estrelles']],
  ['tren','metro',['via','estació','vagó'],['subterrani','parada','vagó']],
  ['poma','pera',['vermella','Newton','mossegada'],['verda','forma','fruita']],
  ['Nadal','Cap d\'Any',['regals','tió','pessebre'],['raïm','campanades','festa']],
  ['bicicleta','moto',['pedals','cadena','casc'],['motor','gasolina','casc']],
  ['mar','riu',['sal','vaixell','blau'],['pont','aigua','corrent']],
  ['dutxa','banyera',['aigua','sabó','ràpid'],['escuma','aigua','relax']],
['hospital','farmàcia',['metge','urgències','llit'],['pastilles','recepta','creu']],
  ['cine','teatre',['crispetes','pantalla','pel·lícula'],['escenari','actors','teló']],
  ['pluja','neu',['paraigua','bassal','gotes'],['blanc','fred','ninot']],
  ['lleó','tigre',['melena','sabana','rei'],['ratlles','selva','felí']],
  ['xocolata','caramel',['cacau','tableta','dolç'],['enganxós','dolç','embolcall']],
  ['escola','universitat',['nens','pati','mestra'],['campus','examen','carrera']],
  ['bosc','jungla',['arbres','bolets','pins'],['lianes','humitat','arbres']],
  ['rei','príncep',['corona','tron','reina'],['corona','castell','hereu']],
  ['Instagram','TikTok',['fotos','stories','filtres'],['vídeos','ball','scroll']],
  ['vampir','zombi',['sang','ullals','nit'],['cervells','morts','lent']],
  ['sofà','llit',['saló','tele','coixí'],['dormir','llençols','coixí']],
  ['gelat','granissat',['cucurull','bola','gelateria'],['gel','palleta','llimona']],
  ['pilot','astronauta',['avió','cabina','vol'],['espai','coet','casc']],
  ['bolígraf','llapis',['tinta','blau','escriure'],['goma','punta','escriure']],
  ['muntanya','turó',['cim','neu','escalar'],['petit','herba','pujada']],
  ['taxi','autobús',['groc','taxímetre','conductor'],['parada','línia','conductor']],
  ['festa','casament',['música','ballar','amics'],['nuvis','anells','vestit']],
  ['mòbil','ordinador',['trucar','pantalla','apps'],['teclat','ratolí','pantalla']],
  ['dentista','perruquer',['dents','càries','cadira'],['tisores','cabell','cadira']],
  ['bombers','policia',['foc','mànega','camió'],['sirena','multa','cotxe']]
];
async function mentider(list){
  if(list.length<3)return quiz(list);
  const pts=new Map(list.map(p=>[p,0])),rounds=2,pairs=fresh('liar',LIAR,rounds),liars=[0,1].map(()=>list[Math.floor(Math.random()*list.length)]); /* l'impostor pot repetir */
  for(let r=0;r<rounds;r++){
    const [w,lw,wc,lc]=pairs[r],liar=liars[r];
    info('Ronda '+(r+1)+' de '+rounds+' · hi ha un impostor entre vosaltres');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div class="big" style="font-size:clamp(30px,3.8vw,54px)">Mireu la vostra paraula al mòbil<br><small style="font:800 22px Nunito;opacity:.85">Escriviu UNA pista, sense dir la paraula. L\'impostor no la sap: només té una pista... i ha de dissimular!</small></div>`);
    const clue=new Map();
    list.forEach(p=>mg(p,{g:'word',title:p===liar?'Ets l\'IMPOSTOR! Pista: '+(HINT[w]||'?').toUpperCase():'La paraula és: '+w.toUpperCase(),sub:p===liar?'Escriu una paraula que encaixi sense que et descobreixin':'Escriu una pista d\'una sola paraula (no la paraula!)'}));
    listen((p,d)=>{if(d.a==='text'&&!clue.has(p)&&String(d.v).trim()){clue.set(p,String(d.v).trim().split(/\s+/)[0].slice(0,24));mg(p,{g:'msg',msg:'Pista enviada! Mira la tele'});foot(list,q=>clue.has(q)?'ok':'',q=>pts.get(q)+' pts')}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!clue.has(p)){const c=p===liar?lc:wc;clue.set(p,c[Math.floor(Math.random()*c.length)]);foot(list,q=>clue.has(q)?'ok':'',q=>pts.get(q)+' pts')}},3000+Math.random()*12000));
    await timerBar(40000,()=>clue.size>=list.length);stop();
    const clues=`<div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">${list.map(p=>`<div style="background:rgba(255,255,255,.16);border-radius:18px;padding:10px 18px;display:flex;align-items:center;gap:10px;font:400 26px 'Lilita One'">${headHTML(p,44)}<span><small style="font:800 14px Nunito;opacity:.8">${esc(p.name)}</small><br>${esc(clue.get(p)||'—')}</span></div>`).join('')}</div>`;
    body(`<div style="display:grid;gap:20px;justify-items:center;width:100%"><div class="big" style="font-size:40px">Qui és l\'impostor?</div>${clues}</div>`);
    X.sfx('ready');await sleep(2500);
    const vote=new Map();
    list.forEach(p=>mg(p,{g:'choice',title:'Qui és l\'impostor?',opts:list.filter(q=>q!==p).map(q=>({id:q.id,name:q.name}))}));
    listen((p,d)=>{if(d.a==='choice'&&!vote.has(p)){const q=list.find(x=>x.id===d.v);if(q&&q!==p){vote.set(p,q);mg(p,{g:'msg',msg:'Has votat '+q.name});foot(list,x=>vote.has(x)?'ok':'',x=>pts.get(x)+' pts')}}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(vote.has(p))return;const others=list.filter(q=>q!==p);vote.set(p,p!==liar&&Math.random()<.45?liar:others[Math.floor(Math.random()*others.length)]);foot(list,x=>vote.has(x)?'ok':'',x=>pts.get(x)+' pts')},2000+Math.random()*7000));
    await timerBar(25000,()=>vote.size>=list.length);stop();
    const cnt=new Map(list.map(p=>[p,0]));vote.forEach(q=>cnt.set(q,cnt.get(q)+1));
    const max=Math.max(...cnt.values()),caught=cnt.get(liar)===max&&max>0;
    vote.forEach((q,p)=>{if(p!==liar&&q===liar)pts.set(p,pts.get(p)+30)});
    pts.set(liar,pts.get(liar)+(list.length-1-cnt.get(liar))*10+(caught?0:40));
    X.sfx(caught?'good':'fanfare');
    mgAll(list,{g:'msg',msg:'L\'impostor era '+liar.name+'. La paraula: '+w});
    body(`<div style="display:grid;gap:16px;justify-items:center;width:100%"><div class="big" style="font-size:44px">${caught?'Enxampat!':'S\'ha escapat!'}</div><div style="display:flex;align-items:center;gap:16px;font:400 30px 'Lilita One'">${headHTML(liar,90)}<span>${esc(liar.name)} era l'impostor<br><small style="font:800 18px Nunito;opacity:.85">La paraula era <b style="color:#ffd166">${esc(w.toUpperCase())}</b> · la seva pista: ${esc(HINT[w]||'?')}</small></span></div><div class="tbl">${[...list].sort((a,b)=>cnt.get(b)-cnt.get(a)).map((p,i)=>`<div><span>${i+1}</span><span style="display:flex;align-items:center;gap:10px">${headHTML(p,34)}${esc(p.name)}</span><span>${cnt.get(p)} vots</span></div>`).join('')}</div></div>`);
    foot(list,p=>p===liar?'bad':'',p=>pts.get(p)+' pts');
    await sleep(5500);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== MÉS O MENYS =============== */
const MM=[
  {q:'Habitants',u:'hab.',it:[['Madrid',3400000],['Barcelona',1660000],['València',800000],['Bilbao',345000],['Girona',105000],['Lleida',143000],['Andorra la Vella',23000],['Palma',420000],['Sabadell',220000],['París',2100000],['Roma',2750000],['Londres',8900000],['Tòquio',14000000],['Vilafranca del Penedès',41000]]},
  {q:'Alçada',u:'m',it:[['Everest',8849],['Aneto',3404],['Mont Blanc',4808],['Montserrat',1236],['Teide',3715],['Kilimanjaro',5895],['Pica d\'Estats',3143],['Montseny',1706],['Tibidabo',512],['Aconcagua',6961],['Mont Fuji',3776],['Mulhacén',3479]]},
  {q:'Pes',u:'kg',it:[['Elefant africà',6000],['Hipopòtam',1500],['Girafa',1200],['Lleó',190],['Gat',4],['Ós polar',450],['Balena blava',150000],['Cavall',500],['Goril·la',160],['Rinoceront',2300],['Pingüí emperador',35],['Rata',0.3]]},
  {q:'Any',u:'',it:[['Arribada a la Lluna',1969],['Caiguda del mur de Berlín',1989],['Jocs de Barcelona',1992],['Primer iPhone',2007],['Revolució Francesa',1789],['Descobriment d\'Amèrica',1492],['Fi de la 2a Guerra Mundial',1945],['Naixement de Gaudí',1852],['Primer Mundial de futbol',1930],['Inici de WhatsApp',2009],['Titanic s\'enfonsa',1912],['Euro en monedes',2002]]},
  {q:'Longitud',u:'km',it:[['Nil',6650],['Amazones',6400],['Ebre',910],['Danubi',2850],['Tàmesi',346],['Llobregat',170],['Sena',777],['Volga',3530],['Ter',208],['Rin',1230],['Tajo',1007],['Mississipí',3730]]},
{q:'Velocitat màxima',u:'km/h',it:[['Guepard',110],['Lleó',80],['Cavall',70],['Usain Bolt',44],['Gat',48],['Elefant',40],['Cargol',0.05],['Tortuga',0.3],['Falcó pelegrí en picat',390],['Gallina',14],['Esquirol',20],['Dofí',55]]},
  {q:'Calories per 100 g',u:'kcal',it:[['Enciam',15],['Poma',52],['Plàtan',89],['Arròs bullit',130],['Pa',265],['Xocolata',546],['Oli d\'oliva',884],['Ou',155],['Patates fregides',312],['Fuet',450],['Iogurt natural',61],['Ametlles',579]]},
  {q:'Any de naixement',u:'',it:[['Leonardo da Vinci',1452],['Cervantes',1547],['Shakespeare',1564],['Mozart',1756],['Napoleó',1769],['Gaudí',1852],['Einstein',1879],['Picasso',1881],['Dalí',1904],['Freddie Mercury',1946],['Messi',1987],['Beethoven',1770]]}
];
const fmt=v=>v>=10000?Math.round(v).toLocaleString('ca-ES'):String(v);
async function mesmenys(list){
  const set=fresh('mm',MM,1)[0],pool=shuffle(set.it),seq=[pool.pop()];
  /* al principi les diferències són molt grans i cada ronda són més petites */
  const lv=v=>Math.log(Math.max(1e-9,Math.abs(+v)||1e-9));
  for(let i=0;i<10&&pool.length;i++){const tgt=Math.max(.04,1.8*Math.pow(.7,i)),c=lv(seq[seq.length-1][1]);let bi=-1,bd=1e9;
    pool.forEach((it,k)=>{if(+it[1]===+seq[seq.length-1][1])return;const d=Math.abs(Math.abs(lv(it[1])-c)-tgt);if(d<bd){bd=d;bi=k}});if(bi<0)break;seq.push(pool.splice(bi,1)[0])}
  const alive=new Set(list),surv=new Map(list.map(p=>[p,0])),spd=new Map(list.map(p=>[p,0]));
  let cur=seq[0];
  for(let i=1;i<seq.length&&alive.size>1;i++){
    const nx=seq[i],up=nx[1]>cur[1];
    info(set.q+' · ronda '+i+' · si falles, quedes eliminat');foot(list,p=>alive.has(p)?'':'out',p=>alive.has(p)?'viu':'fora');
    const card=(it,show,col)=>`<div style="background:${col};border-radius:24px;padding:22px 28px;min-width:300px;text-align:center"><div style="font:400 38px 'Lilita One'">${esc(it[0])}</div><div style="font:400 48px 'Lilita One';color:#ffd166">${show?esc(fmt(it[1]))+' '+esc(set.u):'?'}</div></div>`;
    const draw=show=>body(`<div style="display:grid;gap:18px;justify-items:center"><div class="big" style="font-size:34px">${esc(set.q)}: té MÉS o MENYS?</div><div style="display:flex;gap:26px;align-items:center;flex-wrap:wrap;justify-content:center">${card(cur,true,'rgba(255,255,255,.16)')}<div style="font:400 40px 'Lilita One'">vs</div>${card(nx,show,show?(up?'#2ec4b6':'#ff5a5f'):'rgba(255,255,255,.24)')}</div></div>`);
    draw(false);
    const ans=new Map(),t0=Date.now(),al=[...alive];
    al.forEach(p=>mg(p,{g:'choice',title:nx[0]+' té més o menys que '+cur[0]+'?',opts:[{id:'up',name:'MÉS ▲'},{id:'dn',name:'MENYS ▼'}]}));
    list.filter(p=>!alive.has(p)).forEach(p=>mg(p,{g:'msg',msg:'Estàs eliminat. Mira la tele!'}));
    listen((p,d)=>{if(d.a==='choice'&&alive.has(p)&&!ans.has(p)){ans.set(p,{v:d.v,t:Date.now()-t0});mg(p,{g:'msg',msg:'Resposta enviada!'})}});
    al.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,{v:(Math.random()<.72)===up?'up':'dn',t:Date.now()-t0})},1200+Math.random()*5000));
    await timerBar(10000,()=>ans.size>=al.length);stop();
    draw(true);
    const ok=al.filter(p=>{const a=ans.get(p);return a&&(a.v==='up')===up});
    if(ok.length){al.forEach(p=>{if(!ok.includes(p))alive.delete(p)})}
    ok.forEach(p=>{surv.set(p,surv.get(p)+1);spd.set(p,spd.get(p)+ans.get(p).t)});
    X.sfx(ok.length===al.length?'good':'bad');
    foot(list,p=>ok.includes(p)?'ok':alive.has(p)?'':'bad',p=>alive.has(p)?'viu':'fora');
    al.forEach(p=>mg(p,{g:'msg',msg:ok.includes(p)?'Correcte! Segueixes':(alive.has(p)?'Tothom ha fallat: seguiu tots!':'Eliminat!')}));
    await sleep(2600);cur=nx;
  }
  const ranked=[...list].sort((a,b)=>surv.get(b)-surv.get(a)||spd.get(a)-spd.get(b));
  ranked.forEach(p=>p.mgLabel=surv.get(p)+' encerts · '+(spd.get(p)/1000).toFixed(1)+' s');
  await table(ranked.map(p=>({p,txt:surv.get(p)+' encerts'+(alive.has(p)?' · viu':'')})),'Més o menys',3200);
  return ranked;
}

/* =============== PINTA EL COLOR =============== */
const hsl2rgb=(h,s,l)=>{s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return[255*f(0),255*f(8),255*f(4)]};
const cdist=(a,b)=>{const A=hsl2rgb(...a),B=hsl2rgb(...b),r=(A[0]+B[0])/2,dr=A[0]-B[0],dg=A[1]-B[1],db=A[2]-B[2];return Math.sqrt((2+r/256)*dr*dr+4*dg*dg+(2+(255-r)/256)*db*db)};
const hslS=c=>`hsl(${c[0]} ${c[1]}% ${c[2]}%)`;
async function color(list){
  const pts=new Map(list.map(p=>[p,0])),R=2,H0=Math.random()*360;
  for(let r=1;r<=R;r++){
    /* colors ben diferents entre rondes: tons separats 120° */
    const tg=[Math.floor((H0+r*120+(Math.random()-.5)*30)%360),45+Math.floor(Math.random()*45),35+Math.floor(Math.random()*35)];
    info('Color '+r+' de '+R+' · reprodueix-lo al mòbil');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;gap:18px;justify-items:center"><div style="width:min(420px,50vh);aspect-ratio:1;border-radius:40px;background:${hslS(tg)};border:8px solid #fff;box-shadow:0 12px 0 rgba(0,0,0,.3)"></div><div class="big" style="font-size:34px">Feu aquest color!</div></div>`);
    const ans=new Map(),prev=new Map();
    mgAll(list,{g:'color',secs:22});
    listen((p,d)=>{if(d.a==='cprev'&&Array.isArray(d.v))prev.set(p,d.v.map(Number));if(d.a==='color'&&!ans.has(p)&&Array.isArray(d.v)){ans.set(p,d.v.map(Number));mg(p,{g:'msg',msg:'Color enviat! Mira la tele'});foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p)){const e=()=>(Math.random()-.5)*2;ans.set(p,[(tg[0]+e()*35+360)%360,Math.max(0,Math.min(100,tg[1]+e()*25)),Math.max(0,Math.min(100,tg[2]+e()*18))]);foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')}},5000+Math.random()*12000));
    await timerBar(22000,()=>ans.size>=list.length);await sleep(600);stop();
    /* qui no ha premut Enviar: agafem el darrer color que tenia al mòbil */
    list.forEach(p=>{if(!ans.has(p)&&prev.has(p))ans.set(p,prev.get(p))});
    const rows=list.map(p=>{const a=ans.get(p);const s=a?Math.max(0,Math.round(100-cdist(a,tg)/3)):0;pts.set(p,pts.get(p)+s);return{p,a,s}}).sort((a,b)=>b.s-a.s);
    X.sfx('good');mgAll(list,{g:'msg',msg:'Mira la tele!'});foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;gap:18px;justify-items:center;width:100%"><div style="display:flex;align-items:center;gap:14px;font:400 30px 'Lilita One'"><span style="width:90px;height:90px;border-radius:22px;background:${hslS(tg)};border:5px solid #fff"></span>Objectiu</div><div style="display:flex;flex-wrap:wrap;gap:14px;justify-content:center">${rows.map(r=>`<div style="display:grid;justify-items:center;gap:6px;font:400 22px 'Lilita One'"><div style="position:relative;width:110px;height:110px;border-radius:24px;overflow:hidden;border:4px solid #fff"><i style="position:absolute;inset:0 50% 0 0;background:${hslS(tg)}"></i><i style="position:absolute;inset:0 0 0 50%;background:${r.a?hslS(r.a):'#555'}"></i></div><span style="display:flex;align-items:center;gap:6px">${headHTML(r.p,28)}${esc(r.p.name)}</span><span style="color:#ffd166">${r.s} pts</span></div>`).join('')}</div></div>`);
    await sleep(4600);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== BOMBA CALENTA =============== */
const TF=[['El Sol és una estrella',1],['Les aranyes són insectes',0],['Un any de traspàs té 365 dies',0],['La Mona Lisa és al Louvre',1],['Els pingüins viuen al Pol Nord',0],['El tomàquet és una fruita',1],['La balena és un peix',0],['Mart és el planeta vermell',1],['Shakespeare va escriure el Quixot',0],['El Danubi passa per Viena',1],['Un hexàgon té 8 costats',0],['Els ratpenats són mamífers',1],['La Gran Muralla és a la Xina',1],['L\'aigua bull a 90 °C al nivell del mar',0],['El cor humà té quatre cavitats',1],['Al Brasil es parla castellà',0],['Els taurons són mamífers',0],['Picasso va néixer a Màlaga',1],['La Lluna té llum pròpia',0],['El koala és un ós',0],['La Torre Eiffel és a París',1],['El diamant és carboni',1],['Els humans tenen tres pulmons',0],['Mozart era alemany',0],['L\'or és un metall',1],['Un triangle té tres costats',1],['Els dofins respiren aire',1],['La capital d\'Itàlia és Milà',0],['Júpiter és el planeta més gran',1],['Les plantes fan la fotosíntesi',1],['El Nil és a Amèrica',0],['La neu és aigua congelada',1],
['Els pops tenen tres cors',1],['L\'Everest és la muntanya més alta',1],['El tomàquet ve d\'Amèrica',1],['Londres és la capital d\'Escòcia',0],['La Terra gira al voltant del Sol',1],['Un quilo de palla pesa menys que un de ferro',0],['Els elefants poden saltar',0],['Setembre té 31 dies',0],['Blau i groc fan verd',1],['Un llamp és més calent que la superfície del Sol',1],['La Sagrada Família és de Gaudí',1],['El Barça juga al Bernabéu',0],['El cervell humà pesa uns 10 kg',0],['Les abelles fan mel',1],['La patata ve d\'Àfrica',0],['El català és llengua oficial a Andorra',1],['Mart té dues llunes',1],['Els flamencs són rosa pel que mengen',1],['L\'Antàrtida és un desert',1],['El cavallet de mar és un peix',1],['Les maduixes tenen les llavors per fora',1],['Els pingüins poden volar',0],['La Lluna és més gran que la Terra',0],['Neptú és el planeta més llunyà del Sol',1],['El Pacífic és l\'oceà més petit',0],['El Mont Blanc és als Pirineus',0],['Els Beatles eren de Liverpool',1],['Messi va néixer a Rosario',1],['La sang de les venes és blava',0],['L\'Ebre desemboca al Mediterrani',1],['El Ter passa per Girona',1],['Montserrat és més alt que el Puigmal',0],['Les aranyes tenen 8 potes',1],['Els dofins dormen amb mig cervell',1],['El Crist Redemptor és a Buenos Aires',0],['Barcelona té més habitants que Madrid',0],['El so viatja més ràpid que la llum',0],['L\'aigua del mar és salada',1],['Els escorpins són insectes',0],['Pi val exactament 3,14',0],['Un decàgon té 10 costats',1],['El diamant és el material natural més dur',1],['Tòquio és la capital del Japó',1],['Rússia és el país més gran del món',1],['L\'Amazones passa pel Brasil',1],['La Mona Lisa la va pintar Miquel Àngel',0],['Un any té 52 setmanes',1],['Les girafes tenen la llengua fosca',1],['Els cargols tenen dents',1],['Els ratolins són rosegadors',1]
,['La Torre de Pisa és a Florència',0],['El Kilimanjaro és a Kenya',0],['Lisboa és la capital de Portugal',1],['Els Pirineus separen Espanya i França',1],['El Danubi desemboca al mar Negre',1],['Islàndia té volcans actius',1],['El Sàhara és a Àsia',0],['Venècia té canals',1],['Hawaii és un estat dels Estats Units',1],['El Canadà té més llacs que cap altre país',1],['La Gran Barrera de Corall és a Austràlia',1],['Mongòlia té costa',0],['Els cangurs només viuen a Àfrica',0],['Les balenes respiren per uns forats a dalt del cap',1],['Els caragols poden dormir anys',1],['Els flamencs poden dormir sobre una pota',1],['Les serps tenen parpelles',0],['Els pops tenen tinta',1],['Les formigues poden aixecar molt més que el seu pes',1],['El cor de la balena blava és més gran que un cotxe petit',1],['Els gats poden veure-hi en la foscor absoluta',0],['L\'ós polar té la pell negra',1],['Leonardo da Vinci va pintar la Capella Sixtina',0],['Mozart va compondre de petit',1],['Gaudí va dissenyar el Park Güell',1],['Els Beatles eren quatre',1],['Harry Potter el va escriure Tolkien',0],['La Mona Lisa somriu',1],['Dalí era de Figueres',1],['Picasso va pintar el Guernica',1],['Cristòfor Colom va arribar a Amèrica el 1492',1],['Els romans parlaven llatí',1],['La Segona Guerra Mundial va acabar el 1945',1],['Napoleó era italià',0],['Les piràmides de Gizeh són a Mèxic',0],['El primer home a la Lluna va ser Neil Armstrong',1],['La Revolució Francesa va ser al segle XX',0],['Els vikings eren d\'Escandinàvia',1],['L\'aigua està formada per hidrogen i oxigen',1],['El so no es propaga al buit',1],['Un llamp pot caure dues vegades al mateix lloc',1],['La Lluna gira al voltant de Mart',0],['El ferro s\'oxida',1],['La sang humana és verda',0],['L\'os més llarg del cos és el fèmur',1],['Els humans tenen 206 ossos de grans',1],['La pell és un òrgan',1],['Els ulls dels nadons sempre són marrons',0],['El sushi és japonès',1],['La paella és un plat valencià',1],['El croissant és d\'origen austríac',1],['La pizza margarita porta pinya',0],['El cacau ve d\'un arbre',1],['La Coca-Cola es va inventar com a medicament',1],['El cafè ve d\'una planta',1],['L\'iPhone el fa Samsung',0],['Internet i la web són exactament el mateix',0],['El primer videojoc de Mario és dels anys 80',1],['Un byte té 8 bits',1],['El Barça té el Camp Nou',1],['Un partit de bàsquet NBA té 4 quarts',1],['El tennis es juga amb una pilota groga',1],['En el futbol, el porter pot agafar la pilota amb les mans a tot el camp',0],['Els Jocs Olímpics es fan cada 4 anys',1]];
function bombQ(){
  {const [q,v]=fresh('tf',TF,1)[0];return{q,opts:['Cert','Fals'],ok:v?0:1}}
  const R=n=>Math.floor(Math.random()*n),k=R(4);let q,r;
  if(k===0){const a=12+R(18),b=3+R(7);r=a*b;q=`${a} × ${b}`}
  else if(k===1){const a=37+R(160),b=28+R(150);r=a+b;q=`${a} + ${b}`}
  else if(k===2){const a=120+R(380),b=37+R(110);r=a-b;q=`${a} − ${b}`}
  else{const b=3+R(7),r0=8+R(17),a=b*r0;r=r0;q=`${a} ÷ ${b}`}
  const off=[1,2,10,-1,-2,-10][R(6)],shown=Math.random()<.5?r:r+off;
  return{q:`${q} = ${shown}`,opts:['Cert','Fals'],ok:shown===r?0:1};
}
async function bomba(list){
  const alive=[...list],out=[],good=new Map(list.map(p=>[p,0]));
  const blasts=Math.min(list.length-1,list.length<=4?3:Math.ceil(list.length/2));
  const fails=new Map(list.map(p=>[p,0])); /* els errors s'acumulen tota la partida: no es reinicien quan esclata la bomba */
  for(let b=0;b<blasts&&alive.length>1;b++){
    let holder=alive[Math.floor(Math.random()*alive.length)],qn=0,cur=null,pick=null,boom=false,busy=false,msg='';
    const fuse=20000+Math.random()*15000,t0=Date.now();
    info('Bomba '+(b+1)+' de '+blasts+' · encerta per passar-la · 3 errors i esclata!');
    const strikes=p=>'❌'.repeat(fails.get(p))+'<span style="opacity:.25">'+'❌'.repeat(3-fails.get(p))+'</span>';
    const draw=()=>{body(`<div style="display:grid;gap:12px;justify-items:center;width:100%">
      <div style="display:flex;align-items:center;gap:22px"><div style="font-size:120px;line-height:1;animation:bmb .45s infinite alternate">💣</div>
        <div style="display:grid;justify-items:center;gap:4px">${headHTML(holder,96)}<div style="font:400 40px 'Lilita One'">${esc(holder.name)}</div><div style="font-size:26px">${strikes(holder)}</div></div></div>
      <div style="font:400 clamp(30px,3.6vw,50px) 'Lilita One';text-align:center;max-width:1000px">${esc(cur.q)}</div>
      <div style="display:flex;gap:22px">${cur.opts.map((o,i)=>{const mine=pick&&pick.i===i,right=pick&&!pick.ok&&i===cur.ok;
        return `<div style="background:${i?'#ff5a5f':'#2ec4b6'};border-radius:18px;padding:10px 34px;font:400 30px 'Lilita One';${mine?`outline:7px solid ${pick.ok?'#6fd34e':'#ff1f1f'};outline-offset:5px;box-shadow:0 0 30px ${pick.ok?'#6fd34e':'#ff1f1f'};transform:scale(1.08)`:right?'outline:6px dashed #6fd34e;outline-offset:5px':''}${pick&&!mine&&!right?';opacity:.4':''}">${mine?(pick.ok?'✔ ':'✖ '):''}${esc(o)}</div>`}).join('')}</div>
      <div style="font:800 22px Nunito;min-height:30px;color:#ffd166">${esc(msg)}</div>
      <div style="width:min(700px,90%);height:22px;border-radius:12px;background:rgba(0,0,0,.35);position:relative;overflow:visible"><div id="fuse" style="position:absolute;left:0;top:7px;height:8px;border-radius:6px;background:repeating-linear-gradient(90deg,#c8a165 0 10px,#8a5a2b 10px 16px);width:${Math.max(0,(fuse-(Date.now()-t0))/fuse*100)}%"></div><div id="spark" style="position:absolute;top:-12px;font-size:30px;left:calc(${Math.max(0,(fuse-(Date.now()-t0))/fuse*100)}% - 16px)">✨</div></div></div><style>@keyframes bmb{to{transform:scale(1.12) rotate(6deg)}}</style>`);
      foot(list,p=>out.includes(p)?'out':p===holder?'bad':'',p=>good.get(p)+' encerts')};
    const ask=()=>{qn++;pick=null;cur=bombQ();cur.id='b'+qn;draw();
      mg(holder,{g:'choice',title:'💣 '+cur.q,opts:cur.opts.map((o,i)=>({id:cur.id+'_'+i,name:o}))});
      alive.filter(p=>p!==holder).forEach(p=>mg(p,{g:'msg',msg:'💣 La bomba la té '+holder.name+'... prepara\'t!'}));
      if(holder.bot){const id=cur.id;setTimeout(()=>{if(cur&&cur.id===id)answer(holder,id+'_'+(Math.random()<.78?cur.ok:1-cur.ok))},1400+Math.random()*2600)}};
    const pass=async(from)=>{busy=true;const others=alive.filter(q=>q!==from);const to=others[Math.floor(Math.random()*others.length)];
      body(`<div style="display:grid;gap:16px;justify-items:center"><div style="display:flex;align-items:center;gap:26px;font:400 44px 'Lilita One'">${headHTML(from,80)}<span style="font-size:90px">💣➜</span>${headHTML(to,110)}</div><div style="font:400 46px 'Lilita One'">Ara la té ${esc(to.name)}!</div></div>`);
      foot(list,p=>out.includes(p)?'out':p===to?'bad':'',p=>good.get(p)+' encerts');
      X.sfx('swap');await sleep(550);if(boom)return;holder=to;msg='';busy=false;ask()};
    const answer=(p,v)=>{if(busy||boom||p!==holder||!cur||!String(v).startsWith(cur.id+'_'))return;const i=+String(v).split('_')[1];
      if(i===cur.ok){good.set(p,good.get(p)+1);mg(p,{g:'msg',msg:'Correcte! Bomba passada'});busy=true;pick={i,ok:true};X.sfx('good');draw();setTimeout(()=>{if(!boom)pass(p)},750)} /* a la tele es veu què ha triat i si era bo */
      else{X.sfx('bad');fails.set(p,fails.get(p)+1);busy=true;pick={i,ok:false};
        if(fails.get(p)>=3){boom=true;return}
        msg='Malament! La resposta era "'+cur.opts[cur.ok]+'" · '+p.name+' es queda la bomba';draw();mg(p,{g:'msg',msg:'Malament! ('+fails.get(p)+'/3)'});
        setTimeout(()=>{busy=false;if(!boom&&holder===p){msg='';ask()}},1300)}};
    listen((p,d)=>{if(d.a==='choice')answer(p,d.v)});
    ask();
    let lt=0;while(!boom&&Date.now()-t0<fuse){const left=fuse-(Date.now()-t0),k=Math.max(0,left/fuse*100),f=$('#fuse'),sp=$('#spark');if(f)f.style.width=k+'%';if(sp){sp.style.left=`calc(${k}% - 16px)`;sp.style.transform=`scale(${1+Math.random()*.5}) rotate(${Math.random()*40-20}deg)`}
      const iv=left<5000?250:left<10000?450:800;if(Date.now()-lt>=iv){X.sfx('tick');lt=Date.now()}await sleep(60)}
    stop();const why=boom?'3 errors':'';boom=true;cur=null;
    X.sfx('crash');const loser=holder;alive.splice(alive.indexOf(loser),1);out.push(loser);
    body(`<div style="display:grid;gap:14px;justify-items:center"><div style="font-size:170px;line-height:1">💥</div><div style="display:flex;align-items:center;gap:14px;font:400 44px 'Lilita One'">${headHTML(loser,90)}<span>BOOM! ${esc(loser.name)} eliminat${why?' ('+why+')':''}</span></div></div>`);
    foot(list,p=>out.includes(p)?'out':'',p=>good.get(p)+' encerts');
    list.forEach(p=>mg(p,{g:'msg',msg:p===loser?'💥 BOOM! T\'ha esclatat':'💥 BOOM! Ha esclatat a '+loser.name}));
    await sleep(3000);
  }
  const ranked=[...alive.sort((a,b)=>good.get(b)-good.get(a)),...out.reverse()];
  ranked.forEach(p=>p.mgLabel=out.includes(p)?'esclatat a la bomba '+(out.length-out.indexOf(p)):'salvat · '+good.get(p)+' encerts');
  await table(ranked.map(p=>({p,txt:p.mgLabel})),'Bomba calenta',3000);
  return ranked;
}

/* ======================================================================
   JOCS D'ACCIÓ (sense escriure)
   ====================================================================== */
const rng=seed=>{let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const nextFrame=()=>new Promise((r,j)=>{const e=EPOCH;requestAnimationFrame(()=>e===EPOCH?r():j(SKIP))});
const HEADIMG={};
function headImg(p){const c=charOf(p);if(!c||!c.img)return null;if(!HEADIMG[c.img]){const im=new Image();im.src=c.img;HEADIMG[c.img]=im}return HEADIMG[c.img]}
function tok(g,p,x,y,r,alpha){
  if(!(r>4))return;
  g.save();g.globalAlpha=alpha==null?1:alpha;
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=p.color||'#ff5a5f';g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
  const im=headImg(p);
  if(im&&im.complete&&im.naturalWidth){g.save();g.beginPath();g.arc(x,y,r-2,0,Math.PI*2);g.clip();const h=r*2.05,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,x-w/2,y-h*.52,w,h);g.restore()}
  else{g.fillStyle='#fff';g.font=`400 ${r}px "Lilita One",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(p.name[0],x,y+1)}
  g.restore();
}
function label(g,t,x,y,size,col){g.save();g.font=`800 ${size||15}px Nunito,sans-serif`;g.textAlign='center';g.textBaseline='top';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.55)';g.strokeText(t,x,y);g.fillStyle=col||'#fff';g.fillText(t,x,y);g.restore()}
function canvasBody(w,h){body(`<canvas id="mgCv" width="${w}" height="${h}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:contain"></canvas>`);return $('#mgCv').getContext('2d')}
async function cvCountdown(drawBg){for(const n of['3','2','1','Som-hi!']){X.sfx(n==='Som-hi!'?'go':'tick');const t0=performance.now();while(performance.now()-t0<(n==='Som-hi!'?500:700)){const g=drawBg();g.save();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,g.canvas.width,g.canvas.height);label(g,n,g.canvas.width/2,g.canvas.height/2-50,90);g.restore();await nextFrame()}}}

/* ---------- control de moviment 2D (inclinació o joystick) ---------- */
function botSteer(me,tx,ty,skill){const dx=tx-me.x,dy=ty-me.y,d=Math.hypot(dx,dy)||1;return[dx/d*skill,dy/d*skill]}

/* =============== SUMO =============== */
async function sumo(list){
  const pts=new Map(list.map(p=>[p,0])),R=2;
  for(let r=1;r<=R;r++){
    info('Ronda '+r+' de '+R+' · empeny els altres fora de la plataforma!');foot(list,null,p=>pts.get(p)+' pts');
    const W=900,H=640,cx=W/2,cy=H/2,r0=34;let RAD=280;
    const bs=list.map((p,i)=>{const a=i/list.length*Math.PI*2-Math.PI/2;return{p,x:cx+Math.cos(a)*170,y:cy+Math.sin(a)*170,vx:0,vy:0,alive:true,fall:0,skill:.65+Math.random()*.3,wob:Math.random()*6}});
    const inp=new Map();
    mgAll(list,{g:'tilt2',joy:1,title:'Sumo!',sub:'Mou el joystick per empènyer els altres fora'});
    listen((p,d)=>{if(d.a==='mv'&&Array.isArray(d.v))inp.set(p,[clamp(+d.v[0]||0,-1,1),clamp(+d.v[1]||0,-1,1)])});
    const g=canvasBody(W,H);
    const draw=()=>{
      g.fillStyle='#1d8fb8';g.fillRect(0,0,W,H);
      for(let i=0;i<8;i++){g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=3;g.beginPath();g.arc(cx,cy,RAD+40+i*36+(performance.now()/40%36),0,Math.PI*2);g.stroke()}
      g.beginPath();g.arc(cx,cy+10,RAD,0,Math.PI*2);g.fillStyle='#8a5a2b';g.fill();
      g.beginPath();g.arc(cx,cy,RAD,0,Math.PI*2);g.fillStyle='#f4d48c';g.fill();g.lineWidth=10;g.strokeStyle='#ff5a5f';g.stroke();
      g.beginPath();g.arc(cx,cy,RAD*.55,0,Math.PI*2);g.lineWidth=4;g.strokeStyle='rgba(138,90,43,.35)';g.stroke();
      bs.forEach(b=>{if(!b.alive&&b.fall>=1)return;const s=b.alive?1:1-b.fall;tok(g,b.p,b.x,b.y,r0*s,b.alive?1:1-b.fall);if(b.alive)label(g,b.p.name,b.x,b.y+r0+4,14)});
      return g};
    await cvCountdown(draw);
    const out=[];let t0=performance.now(),last=t0;
    while(bs.filter(b=>b.alive).length>1&&performance.now()-t0<50000){
      await nextFrame();const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
      RAD=Math.max(130,280-(now-t0)/1000*4.2);
      const al=bs.filter(b=>b.alive);
      al.forEach(b=>{
        let [ix,iy]=inp.get(b.p)||[0,0];
        if(b.p.bot){const others=al.filter(o=>o!==b);const tgt=others.sort((a,c)=>Math.hypot(a.x-b.x,a.y-b.y)-Math.hypot(c.x-b.x,c.y-b.y))[0];
          const dc=Math.hypot(b.x-cx,b.y-cy);
          if(dc>RAD*.68)[ix,iy]=botSteer(b,cx,cy,1);else if(tgt){[ix,iy]=botSteer(b,tgt.x,tgt.y,b.skill);b.wob+=dt*3;ix+=Math.sin(b.wob)*.35;iy+=Math.cos(b.wob)*.35}}
        b.vx+=ix*950*dt;b.vy+=iy*950*dt;const f=Math.pow(.16,dt);b.vx*=f;b.vy*=f;
        const sp=Math.hypot(b.vx,b.vy);if(sp>430){b.vx*=430/sp;b.vy*=430/sp}
        b.x+=b.vx*dt;b.y+=b.vy*dt});
      for(let i=0;i<al.length;i++)for(let j=i+1;j<al.length;j++){const a=al[i],c=al[j],dx=c.x-a.x,dy=c.y-a.y,d=Math.hypot(dx,dy);
        if(d<r0*2&&d>0){const nx=dx/d,ny=dy/d,ov=r0*2-d;a.x-=nx*ov/2;a.y-=ny*ov/2;c.x+=nx*ov/2;c.y+=ny*ov/2;
          const vr=(c.vx-a.vx)*nx+(c.vy-a.vy)*ny;if(vr<0){const j2=-(1+1.5)*vr/2;a.vx-=j2*nx;a.vy-=j2*ny;c.vx+=j2*nx;c.vy+=j2*ny;if(-vr>120)X.sfx('hop')}}}
      al.forEach(b=>{if(Math.hypot(b.x-cx,b.y-cy)>RAD+r0*.2){b.alive=false;out.push(b.p);X.sfx('splash');foot(list,p=>out.includes(p)?'out':'',p=>pts.get(p)+' pts')}});
      bs.forEach(b=>{if(!b.alive&&b.fall<1){b.fall=Math.min(1,b.fall+dt*1.6);b.x+=b.vx*dt*.5;b.y+=b.vy*dt*.5}});
      draw();
    }
    stop();
    const al=bs.filter(b=>b.alive).sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy)).map(b=>b.p);
    const order=[...al,...out.slice().reverse()];
    order.forEach((p,i)=>pts.set(p,pts.get(p)+(list.length-i)*10));
    X.sfx('good');mgAll(list,{g:'msg',msg:order[0].name+' guanya la ronda!'});
    await table(order.map((p,i)=>({p,txt:(i===0?'🏆 ':'')+'+'+(list.length-i)*10})),'Ronda '+r+': guanya '+order[0].name,3200);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== PLUJA DE METEORITS =============== */
async function meteorits(list){
  const pts=new Map(list.map(p=>[p,0]));
  for(let rd=1;rd<=2;rd++){
  const W=1000,H=620,r0=26;
  info('Ronda '+rd+' de 2 · esquiva les roques del volcà! L\'últim viu guanya');foot(list,null,p=>pts.get(p)+' pts');
  const bs=list.map((p,i)=>({p,x:W*(i+1)/(list.length+1),y:H/2,alive:true,t:0,skill:.6+Math.random()*.35,wob:Math.random()*6}));
  const inp=new Map();
  mgAll(list,{g:'tilt2',joy:1,title:'Pluja de meteorits!',sub:'Mou el joystick i fuig de les ombres vermelles'});
  listen((p,d)=>{if(d.a==='mv'&&Array.isArray(d.v))inp.set(p,[clamp(+d.v[0]||0,-1,1),clamp(+d.v[1]||0,-1,1)])});
  const g=canvasBody(W,H);const mets=[],craters=[];let shake=0;
  const draw=()=>{
    g.save();if(shake>0)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    g.fillStyle='#3b2a24';g.fillRect(-20,-20,W+40,H+40);
    g.fillStyle='#4a362d';for(let i=0;i<14;i++){g.beginPath();g.arc((i*137)%W,(i*271)%H,40+(i%4)*14,0,Math.PI*2);g.fill()}
    craters.forEach(c=>{g.fillStyle=`rgba(20,12,10,${.5*c.a})`;g.beginPath();g.arc(c.x,c.y,c.r*.8,0,Math.PI*2);g.fill()});
    const now=performance.now();
    mets.forEach(m=>{const k=clamp((now-m.t0)/m.warn,0,1);
      g.beginPath();g.arc(m.x,m.y,m.r*(.3+.7*k),0,Math.PI*2);g.fillStyle=`rgba(255,60,30,${.18+.3*k})`;g.fill();g.lineWidth=4;g.strokeStyle=`rgba(255,90,40,${.5+.5*k})`;g.stroke();
      const hy=m.y-(1-k)*600;g.beginPath();g.arc(m.x+(1-k)*120,hy,16+k*10,0,Math.PI*2);g.fillStyle='#ff7a1a';g.fill();g.fillStyle='#ffd166';g.beginPath();g.arc(m.x+(1-k)*120,hy,8+k*5,0,Math.PI*2);g.fill()});
    bs.forEach(b=>{tok(g,b.p,b.x,b.y,r0,b.alive?1:.25);if(b.alive)label(g,b.p.name,b.x,b.y+r0+3,13)});
    g.restore();return g};
  await cvCountdown(draw);
  const out=[];const t0=performance.now();let last=t0,nextM=t0+900;
  while(bs.filter(b=>b.alive).length>(list.length>1?1:0)&&performance.now()-t0<70000){
    await nextFrame();const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;const el=(now-t0)/1000;
    shake=Math.max(0,shake-dt*40);
    if(now>=nextM){const al=bs.filter(b=>b.alive);const near=Math.random()<.55&&al.length;const tgt=near?al[Math.floor(Math.random()*al.length)]:null;
      const r=48+Math.random()*36+Math.min(30,el*.6);
      mets.push({x:tgt?clamp(tgt.x+(Math.random()-.5)*80,20,W-20):Math.random()*W,y:tgt?clamp(tgt.y+(Math.random()-.5)*80,20,H-20):Math.random()*H,r,t0:now,warn:Math.max(800,1450-el*12)});
      nextM=now+Math.max(280,1150-el*18)*(list.length>3?.85:1)}
    const al=bs.filter(b=>b.alive);
    al.forEach(b=>{let [ix,iy]=inp.get(b.p)||[0,0];
      if(b.p.bot){let fx=0,fy=0;mets.forEach(m=>{const dx=b.x-m.x,dy=b.y-m.y,d=Math.hypot(dx,dy)||1;if(d<m.r+70){fx+=dx/d*(m.r+70-d);fy+=dy/d*(m.r+70-d)}});
        fx+=(W/2-b.x)*.04;fy+=(H/2-b.y)*.04;b.wob+=dt*2;fx+=Math.sin(b.wob)*6;fy+=Math.cos(b.wob*1.3)*6;const d=Math.hypot(fx,fy)||1;ix=fx/d*b.skill;iy=fy/d*b.skill}
      b.x=clamp(b.x+ix*340*dt,r0,W-r0);b.y=clamp(b.y+iy*340*dt,r0,H-r0)});
    for(let i=mets.length-1;i>=0;i--){const m=mets[i];if(now-m.t0>=m.warn){mets.splice(i,1);craters.push({x:m.x,y:m.y,r:m.r,a:1});shake=14;X.sfx('crash');
      bs.filter(b=>b.alive).forEach(b=>{if(Math.hypot(b.x-m.x,b.y-m.y)<m.r+r0*.35){b.alive=false;b.t=el;out.push(b.p);foot(list,p=>out.includes(p)?'out':'',p=>out.includes(p)?'fora':'viu')}})}}
    craters.forEach(c=>c.a=Math.max(0,c.a-dt*.08));while(craters.length>40)craters.shift();
    draw();
  }
  stop();const el=(performance.now()-t0)/1000;
  const al=bs.filter(b=>b.alive).map(b=>b.p);bs.forEach(b=>{if(b.alive)b.t=el});
  const order=[...al,...out.slice().reverse()];
  const tOf=p=>bs.find(b=>b.p===p).t;
  order.forEach((p,i)=>pts.set(p,pts.get(p)+(al.includes(p)?list.length:list.length-i)*10));
  X.sfx('fanfare');mgAll(list,{g:'msg',msg:al.length===1?al[0].name+' ha sobreviscut!':'S\'ha acabat!'});
  await table(order.map(p=>({p,txt:(al.includes(p)?'viu · ':'')+tOf(p).toFixed(1)+' s'})),al.length===1?al[0].name+' sobreviu!':'Supervivents',3400);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== ATURA EL TEMPS =============== */
async function atura(list){
  const pts=new Map(list.map(p=>[p,0])),tg=(()=>{const a=5+Math.floor(Math.random()*6);let b;do b=5+Math.floor(Math.random()*6);while(b===a);return[a]})();let n=0; /* una sola ronda */
  for(const T of tg){
    n++;info('El comptador desapareix als 3 segons');foot(list,null,p=>pts.get(p)+' pts');
    const st=new Map(),res=new Map();
    const show=()=>body(`<div style="display:grid;gap:18px;justify-items:center"><div class="big" style="font-size:40px">Atureu el temps a</div><div style="font:400 150px 'Lilita One';line-height:1;color:#ffd166">${String(T).replace('.',',')} s</div><div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center">${list.map(p=>`<div style="display:grid;justify-items:center;gap:4px;font:800 16px Nunito;background:rgba(255,255,255,.12);border-radius:20px;padding:12px 16px;min-width:130px">${headHTML(p,58)}${esc(p.name)}<span id="sw-${p.id}" style="font:400 34px 'Lilita One';color:${res.has(p)?'#2ec4b6':st.has(p)?'#ffd166':'#c7d3dd'}">${res.has(p)?'Aturat!':st.has(p)?((Date.now()-st.get(p))/1000<3?((Date.now()-st.get(p))/1000).toFixed(2).replace('.',','):'???'):'—'}</span></div>`).join('')}</div></div>`);
    show();
    mgAll(list,{g:'msg',msg:'Atura el temps a '+String(T).replace('.',',')+' s · prepara\'t!'});
    await sleep(2200);
    for(const c of['3','2','1']){const e=$('#mgBody .big');if(e)e.innerHTML='Preparats... '+c;X.sfx('tick');await sleep(800)}
    const go=Date.now();list.forEach(p=>st.set(p,go));X.sfx('go');show();
    mgAll(list,{g:'stopwatch',target:T});
    listen((p,d)=>{if(d.a==='swstop'&&!res.has(p)&&isFinite(+d.v)){res.set(p,+d.v);mg(p,{g:'msg',msg:'Aturat! Mira la tele'});X.sfx('hop');show()}});
    list.filter(p=>p.bot).forEach(p=>{const v=Math.round(T*1000+(Math.random()+Math.random()-1)*900);setTimeout(()=>{if(!res.has(p)){res.set(p,v);show()}},v)});
    while(Date.now()-go<T*1000+12000&&res.size<list.length){list.forEach(p=>{if(!res.has(p)){const e=document.getElementById('sw-'+p.id);if(e){const el=(Date.now()-go)/1000;e.textContent=el<3?el.toFixed(2).replace('.',','):'???'}}});await sleep(50)}
    stop();
    const rows=list.map(p=>{const v=res.get(p);const diff=v==null?null:Math.abs(v/1000-T);const s=diff==null?0:Math.max(0,Math.round(100-diff*60))+(diff<.05?30:0);pts.set(p,pts.get(p)+s);return{p,v,diff,s}}).sort((a,b)=>(a.diff==null?99:a.diff)-(b.diff==null?99:b.diff));
    X.sfx('good');mgAll(list,{g:'msg',msg:'Objectiu: '+T+' s · mira la tele!'});
    const mx=T+2.5;
    body(`<div style="display:grid;gap:14px;justify-items:center;width:100%"><div class="big" style="font-size:38px">Objectiu: ${String(T).replace('.',',')} s</div>
      <div style="width:min(960px,100%);display:grid;gap:8px;position:relative">${rows.map(r=>`<div style="display:grid;grid-template-columns:150px 1fr 150px;gap:10px;align-items:center;font:400 22px 'Lilita One'"><span style="display:flex;align-items:center;gap:8px">${headHTML(r.p,34)}${esc(r.p.name)}</span><div style="position:relative;height:30px;background:rgba(255,255,255,.12);border-radius:10px"><i style="position:absolute;left:${T/mx*100}%;top:-6px;bottom:-6px;width:4px;background:#ffd166"></i>${r.v!=null?`<i style="position:absolute;left:0;top:4px;bottom:4px;width:${clamp(r.v/1000/mx,0,1)*100}%;background:${r.diff<.3?'#2ec4b6':r.diff<1?'#3a86ff':'#ff5a5f'};border-radius:8px"></i>`:''}</div><span>${r.v!=null?(r.v/1000).toFixed(2).replace('.',',')+' s · +'+r.s:'—'}</span></div>`).join('')}</div></div>`);
    await sleep(5200);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== CURSA A CEGUES (metres) =============== */
async function cegues(list){
  /* cursa a cegues: pantalla dividida, cada Mii camina mentre mantens premut; cartells fins a 30 m i després només arbres */
  const pts=new Map(list.map(p=>[p,0])),tg=pickN([47,53,58,63,67,72,77,81,86,92],2),SPD=5,VIS=30;let n=0;
  const trees=[...Array(80)].map((_,i)=>({m:-6+i*2.6+hash01(i*7)*2,k:hash01(i*13),s:.7+hash01(i*5)*.6}));
  /* dibuixa un tros de camí vist de costat: camM = metres al centre de la càmera, ppm = píxels per metre */
  const world=(g,x0,y0,w,h,camM,ppm,actors,signsTo,finish)=>{g.save();g.beginPath();g.rect(x0,y0,w,h);g.clip();
    const sk=g.createLinearGradient(0,y0,0,y0+h);sk.addColorStop(0,'#7fd0f5');sk.addColorStop(1,'#e2f6ff');g.fillStyle=sk;g.fillRect(x0,y0,w,h);
    const gy=y0+h*.78,X2=m=>x0+w*.5+(m-camM)*ppm;
    g.fillStyle='#a8d8a0';g.beginPath();g.moveTo(x0,gy);for(let x=0;x<=w;x+=24){const wm=camM*.3+(x-w/2)/ppm*.3;g.lineTo(x0+x,gy-h*.22-Math.abs(Math.sin(wm*.35))*h*.12)}g.lineTo(x0+w,gy);g.fill();
    trees.forEach(t=>{const x=x0+w*.5+(t.m-camM)*ppm*.75;if(x<x0-60||x>x0+w+60)return;const th=h*.34*t.s;g.fillStyle='#6b4226';g.fillRect(x-4*t.s,gy-th,8*t.s,th);g.fillStyle=t.k>.5?'#2e9e3e':'#3fae4a';g.beginPath();g.arc(x,gy-th,th*.42,0,7);g.fill();g.beginPath();g.arc(x-th*.25,gy-th*.82,th*.3,0,7);g.fill()});
    g.fillStyle='#d9b77a';g.fillRect(x0,gy,w,h*.08);g.fillStyle='#78c850';g.fillRect(x0,gy+h*.08,w,h);
    for(let m=0;m<=Math.max(signsTo,0);m+=10){const x=X2(m);if(x<x0-50||x>x0+w+50)continue;const sh=Math.max(14,h*.09);g.fillStyle='#8a5a2b';g.fillRect(x-3,gy-sh*2.6,6,sh*2.6);g.fillStyle='#fffdf6';g.fillRect(x-sh*1.6,gy-sh*3.4,sh*3.2,sh*1.3);g.strokeStyle='#8a5a2b';g.lineWidth=3;g.strokeRect(x-sh*1.6,gy-sh*3.4,sh*3.2,sh*1.3);label(g,m?m+' m':'SORTIDA',x,gy-sh*3.3,Math.round(sh*.8),'#5e3d27')}
    if(finish!=null){const x=X2(finish);g.fillStyle='#fff';g.fillRect(x-2,gy-h*.5,4,h*.5+h*.08);for(let k=0;k<6;k++){g.fillStyle=k%2?'#1f2d3d':'#fff';g.fillRect(x+2,gy-h*.5+k*8,26,8)}g.fillStyle='rgba(255,90,95,.5)';g.fillRect(x-3,gy,6,h*.08);label(g,'🏁 '+finish+' m',x,y0+8,Math.round(h*.07)+10,'#ff5a5f')}
    actors.forEach(a=>{const x=X2(a.m);if(x<x0-80||x>x0+w+80)return;walker(g,a.p,x,gy+(a.lane||0)*h*.05,Math.max(40,h*.42),performance.now(),a.moving,1)});
    g.restore()};
  for(const T of tg){
    n++;
    info('Ronda '+n+' de 2 · mantén premut per caminar i deixa anar quan creguis que has fet '+T+' m');foot(list,null,p=>pts.get(p)+' pts');
    const dist=new Map(list.map(p=>[p,0])),run=new Map(),done=new Map();
    mgAll(list,{g:'run',target:T,speed:SPD,secs:40});
    listen((p,d)=>{if(d.a==='dist'&&Array.isArray(d.v)&&!done.has(p)){dist.set(p,+d.v[0]||0);run.set(p,!!d.v[1])}if(d.a==='runend'&&!done.has(p)){dist.set(p,+d.v||0);done.set(p,1);mg(p,{g:'msg',msg:'Aturat! Mira la tele'})}});
    list.filter(p=>p.bot).forEach(p=>{const goal=T+(Math.random()+Math.random()-1)*9,s0=Date.now()+800+Math.random()*1500;const iv=setInterval(()=>{if(done.has(p)){clearInterval(iv);return}const t=(Date.now()-s0)/1000;if(t<0)return;const d=Math.min(goal,t*SPD);dist.set(p,d);run.set(p,d<goal);if(d>=goal){done.set(p,1);clearInterval(iv)}},150)});
    const W=1100,H=600,g=canvasBody(W,H),cols=list.length<=2?list.length:list.length<=4?2:3,rows=Math.ceil(list.length/cols),pw=W/cols,ph=H/rows;
    const cams=new Map(list.map(p=>[p,0]));const t0=performance.now();let last=t0;
    while(performance.now()-t0<44000&&done.size<list.length){const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
      g.fillStyle='#1f2d3d';g.fillRect(0,0,W,H);
      list.forEach((p,i)=>{const x0=(i%cols)*pw,y0=Math.floor(i/cols)*ph,m=dist.get(p);cams.set(p,cams.get(p)+(m+3-cams.get(p))*(1-Math.exp(-(now-(cams.t||now))/1000*8)));
        world(g,x0+3,y0+3,pw-6,ph-6,cams.get(p),Math.min(28,pw/22),[{p,m,moving:run.get(p)&&!done.has(p)}],VIS,null);
        g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x0+10,y0+10,pw-20,34);drawHead(g,p,x0+30,y0+27,26);label(g,p.name+(done.has(p)?'  ✔ aturat':''),x0+50+Math.min(160,pw*.25),y0+14,20,done.has(p)?'#6fd34e':'#fff');
        label(g,'Objectiu: '+T+' m',x0+pw-110,y0+14,20,'#ffd166');
        if(m>VIS&&!done.has(p))label(g,'???',x0+pw/2,y0+ph*.3,Math.round(ph*.12),'rgba(255,255,255,.8)')});
      cams.t=now;await nextFrame()}
    stop();X.sfx('whoosh');mgAll(list,{g:'msg',msg:'Objectiu: '+T+' m · mira la tele!'});
    /* cinemàtica: la càmera recorre el camí i es veu on s'ha quedat cadascú; al final, la línia */
    const actors=list.map((p,i)=>({p,m:dist.get(p),moving:false,lane:(i-(list.length-1)/2)*.9}));
    const far=Math.max(T,...actors.map(a=>a.m))+6;
    await anim2(Math.min(7000,2500+far*50),k=>{const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;world(g,0,0,W,H,-4+(far+4)*e,26,actors,200,k>.15?T:null);label(g,'On s\'ha quedat cadascú?',W/2,16,36,'#fff')});
    const rows2=list.map(p=>{const m=dist.get(p),diff=Math.abs(m-T),s=Math.max(0,Math.round(100-diff*5))+(diff<1?30:0);pts.set(p,pts.get(p)+s);return{p,m,diff,s}}).sort((a,b)=>a.diff-b.diff);
    X.sfx('fanfare');const best=rows2[0];
    await anim2(2600,k=>{const e=1-Math.pow(1-k,3);world(g,0,0,W,H,far+(T-far)*e,26+e*30,actors,200,T);label(g,best.p.name+' és qui s\'hi ha acostat més!',W/2,16,36,'#ffd166')});
    {const tr=performance.now();while(performance.now()-tr<1500){world(g,0,0,W,H,T,56,actors,200,T);label(g,best.p.name+' és qui s\'hi ha acostat més!',W/2,16,36,'#ffd166');await nextFrame()}}
    await table(rows2.map(r=>({p:r.p,txt:r.m.toFixed(1).replace('.',',')+' m · +'+r.s})),'Objectiu: '+T+' m',3600);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== MEMORY (parelles per torns) =============== */
async function memory(list){
  /* 10 parelles (20 cartes, 5x4), sense límit de temps: si encertes tornes a tirar, si falles passa el següent */
  const FACES=shuffle(['🐶','🐱','🦊','🐸','🐵','🐧','🦁','🐼','🐙','🦄','🐝','🐢','🍕','🍉','⚽','🎸','🚀','🌵','🍩','🎈','🐳','🦖','🍓','🎩','🐞','🌈','🍔','🎲','🦒','🐘','🦋','🍒','🍦','🏀','🚲','⭐','🦀','🍄','🌻','🐨']).slice(0,10);
  const N=FACES.length*2,cards=shuffle([...FACES,...FACES]).map(f=>({f,up:false,by:null})),pts=new Map(list.map(p=>[p,0])),seen=new Map();
  const W=1100,H=600,g=canvasBody(W,H),C=5,gap=12,oy=62,ch=(H-oy-50-3*gap)/4,cw=ch*1.25,ox=(W-(C*cw+(C-1)*gap))/2;
  const flip=new Map();let cur=0,msg='';
  const draw=()=>{const now=performance.now();g.fillStyle='#1d3557';g.fillRect(0,0,W,H);
    cards.forEach((c,i)=>{const x=ox+(i%C)*(cw+gap),y=oy+Math.floor(i/C)*(ch+gap),fa=flip.get(i);let k=c.up?1:0;if(fa){k=Math.min(1,(now-fa.t)/220);if(!fa.up)k=1-k}
      const sc=Math.abs(Math.cos(k*Math.PI)),showFace=k>.5;g.save();g.translate(x+cw/2,y+ch/2);g.scale(sc||.02,1);
      g.fillStyle=showFace?'#fffdf6':'#e63946';g.beginPath();g.roundRect(-cw/2,-ch/2,cw,ch,16);g.fill();g.lineWidth=6;g.strokeStyle=c.by?c.by.color:'#fff';g.stroke();
      if(showFace){g.font='64px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(c.f,0,4)}else{g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.arc(0,0,ch*.22,0,7);g.fill()}g.restore()});
    const p=list[cur];
    label(g,'Torn de '+p.name,W/2,10,36,p.color||'#fff');label(g,'Queden '+(N/2-cards.filter(c=>c.by).length/2),W-90,12,26,'#fff');if(msg)label(g,msg,W/2,H-42,30,'#ffd166')};
  const loop=async ms=>{const e=performance.now()+ms;while(performance.now()<e){draw();await nextFrame()}};
  const turn=c=>flip.set(c,{t:performance.now(),up:true});
  info('Per torns: tria 2 cartes al mòbil. Si fan parella, tornes a tirar!');
  while(cards.some(c=>!c.by)){
    const p=list[cur];foot(list,q=>q===p?'ok':'',q=>pts.get(q)+' parelles');
    list.forEach(q=>mg(q,q===p?{g:'mem',n:N,done:cards.map(c=>c.by?c.f:'')}:{g:'msg',msg:'Torn de '+p.name+' 🃏'}));
    const picks=[];let wait=null;listen((q,d)=>{if(q===p&&d.a==='pick'){const i=+d.v;if(i>=0&&i<N&&!cards[i].by&&!picks.includes(i)&&picks.length<2){picks.push(i);if(wait)wait()}}});
    for(let k=0;k<2;k++){const tk=performance.now();
      if(p.bot){/* el bot recorda algunes cartes vistes */const known=[...seen].filter(([i])=>!cards[i].by&&!picks.includes(i));let ch2=null;
        if(k===1){const m=known.find(([i,f])=>f===cards[picks[0]].f&&i!==picks[0]);if(m&&Math.random()<.7)ch2=m[0]}
        else{const pair=known.find(([i,f])=>known.some(([j,f2])=>j!==i&&f2===f));if(pair&&Math.random()<.6)ch2=pair[0]}
        if(ch2==null){const free=cards.map((c,i)=>i).filter(i=>!cards[i].by&&!picks.includes(i)&&!seen.has(i));const all=cards.map((c,i)=>i).filter(i=>!cards[i].by&&!picks.includes(i));ch2=(free.length?free:all)[Math.floor(Math.random()*(free.length?free:all).length)]}
        await loop(700);picks.push(ch2)}
      else while(picks.length<=k&&performance.now()-tk<7000){await new Promise(r=>{wait=r;setTimeout(r,60)});draw();await nextFrame()}
      if(picks.length<=k){const all=cards.map((c,i)=>i).filter(i=>!cards[i].by&&!picks.includes(i));picks.push(all[Math.floor(Math.random()*all.length)])}
      const i=picks[k];cards[i].up=true;turn(i);seen.set(i,cards[i].f);X.sfx('tick')}
    stop();await loop(500);
    const [a,b]=picks;
    if(cards[a].f===cards[b].f){cards[a].by=cards[b].by=p;pts.set(p,pts.get(p)+1);X.sfx('good');msg='Parella! '+p.name+' torna a tirar';await loop(900);msg=''}
    else{X.sfx('bad');msg='No! Passa el torn';await loop(2300); /* més temps destapades per memoritzar-les */[a,b].forEach(i=>{cards[i].up=false;flip.set(i,{t:performance.now(),up:false})});await loop(300);msg='';cur=(cur+1)%list.length}
  }
  mgAll(list,{g:'msg',msg:'Fi del memory!'});
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' parelles');return ranked;
}

/* =============== LABERINT =============== */
function makeMaze(seed,c,r){const R=rng(seed),open=new Array(c*r).fill(0),vis=new Array(c*r).fill(false),st=[0];vis[0]=true;
  while(st.length){const cur=st[st.length-1],x=cur%c,y=(cur/c)|0,nb=[];
    if(y>0&&!vis[cur-c])nb.push([cur-c,1,4]);if(x<c-1&&!vis[cur+1])nb.push([cur+1,2,8]);if(y<r-1&&!vis[cur+c])nb.push([cur+c,4,1]);if(x>0&&!vis[cur-1])nb.push([cur-1,8,2]);
    if(!nb.length){st.pop();continue}const [nn,a,b]=nb[Math.floor(R()*nb.length)];open[cur]|=a;open[nn]|=b;vis[nn]=true;st.push(nn)}
  return open}
function mazeMove(open,c,a,b){if(b===a-c)return!!(open[a]&1);if(b===a+1&&b%c!==0)return!!(open[a]&2);if(b===a+c)return!!(open[a]&4);if(b===a-1&&a%c!==0)return!!(open[a]&8);return false}
function mazeDist(open,c,r,goal){const d=new Array(c*r).fill(1e9);d[goal]=0;const q=[goal];while(q.length){const a=q.shift();for(const b of[a-c,a+1,a+c,a-1]){if(b<0||b>=c*r)continue;if(mazeMove(open,c,a,b)&&d[b]>d[a]+1){d[b]=d[a]+1;q.push(b)}}}return d}
function drawMaze(g,open,c,r,x0,y0,cs,lw,col){g.strokeStyle=col||'#1f2d3d';g.lineWidth=lw;g.lineCap='round';g.beginPath();
  for(let i=0;i<c*r;i++){const x=x0+(i%c)*cs,y=y0+((i/c)|0)*cs,o=open[i];
    if(!(o&1)){g.moveTo(x,y);g.lineTo(x+cs,y)}if(!(o&8)){g.moveTo(x,y);g.lineTo(x,y+cs)}if(!(o&2)){g.moveTo(x+cs,y);g.lineTo(x+cs,y+cs)}if(!(o&4)){g.moveTo(x,y+cs);g.lineTo(x+cs,y+cs)}}
  g.stroke()}
/* laberint compartit: 4 quadrants iguals (mirall), tothom de la cantonada al centre */
/* figura de cos sencer (la mateixa del tauler), preparada un cop per jugador */
const FIGIMG={};
function figImg(p,pose){const c=charOf(p);if(!c||typeof charSVG!=='function')return null;const k=(c.id||c.name)+'|'+(pose||'');
  if(!FIGIMG[k]){FIGIMG[k]={im:null};(async()=>{let img;if(c.img){const b=await fetch(c.img).then(r=>r.blob());img=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})}
    const svg=charSVG(c,{img,pose}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="276" height="870" ');const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await im.decode();FIGIMG[k].im=im;if(lastFoot&&$('#mgFoot'))foot(...lastFoot)})().catch(()=>{})}
  return FIGIMG[k].im}
function walker(g,p,x,y,sz,t,moving,face,alpha){
  const fi=figImg(p);
  if(fi){/* alçada de la figura ≈ 1.15·sz, peus a (x,y) */const sw=moving?Math.sin(t/70):0,bob=moving?Math.abs(Math.sin(t/70))*sz*.05:0,h=sz*1.15*290/254,w=h*92/290;
    g.save();g.globalAlpha=alpha==null?1:alpha;g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(x,y+sz*.02,sz*.26,sz*.07,0,0,7);g.fill();
    g.translate(x,y-bob);g.rotate(sw*.06);if(face<0)g.scale(-1,1);g.drawImage(fi,-w/2,-h*(284/290),w,h);g.restore();return}
  const im=headImg(p),sw=moving?Math.sin(t/70):0,bob=moving?Math.abs(Math.sin(t/70))*sz*.06:0;
  g.save();g.globalAlpha=alpha==null?1:alpha;g.translate(x,y-bob);if(face<0)g.scale(-1,1);
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,sz*.02+bob,sz*.28,sz*.08,0,0,7);g.fill();
  g.lineCap='round';g.strokeStyle='#26324a';g.lineWidth=sz*.1;
  g.beginPath();g.moveTo(-sz*.07,-sz*.25);g.lineTo(-sz*.07+sw*sz*.12,0);g.moveTo(sz*.07,-sz*.25);g.lineTo(sz*.07-sw*sz*.12,0);g.stroke();
  g.fillStyle=p.color||'#ff5a5f';g.beginPath();g.roundRect(-sz*.17,-sz*.55,sz*.34,sz*.34,sz*.1);g.fill();
  g.strokeStyle=p.color||'#ff5a5f';g.lineWidth=sz*.08;g.beginPath();g.moveTo(-sz*.16,-sz*.48);g.lineTo(-sz*.24-sw*sz*.08,-sz*.28);g.moveTo(sz*.16,-sz*.48);g.lineTo(sz*.24+sw*sz*.08,-sz*.28);g.stroke();
  if(im&&im.complete&&im.naturalWidth){const h=sz*.62,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,-w/2,-sz*.55-h*.92,w,h)}
  else{g.fillStyle='#f3b184';g.beginPath();g.arc(0,-sz*.78,sz*.22,0,7);g.fill()}
  g.restore();
}
function quadMaze(seed,q){ /* laberint perfecte d'un quadrant (q×q), de (0,0) a (q-1,q-1) */
  const R=rng(seed),open=makeMaze(seed,q,q);
  /* uns quants forats extra perquè no sigui un sol passadís */
  for(let k=0;k<Math.floor(q*.25);k++){const i=Math.floor(R()*q*q),x=i%q,y=(i/q)|0;if(x<q-1&&R()<.5){open[i]|=2;open[i+1]|=8}else if(y<q-1){open[i]|=4;open[i+q]|=1}}
  return open}
async function laberint(list){
  /* laberint de 14×14 (més curt i es veu gran). Obrim forats extra perquè hi hagi més d'un camí:
     un de curt i un de més llarg, i triem el que té el camí curt de llargada mitjana */
  const q=7,n=q*2;let seed=0,Q=null,best=1e9;
  for(let t=0;t<20;t++){const sd=Math.floor(Math.random()*1e9),M=quadMaze(sd,q),Rx=rng(sd+3);
    for(let k=0;k<4;k++){const i=Math.floor(Rx()*q*q),x=i%q,y=(i/q)|0;if(x<q-1&&Rx()<.5){M[i]|=2;M[i+1]|=8}else if(y<q-1){M[i]|=4;M[i+q]|=1}}
    const d=new Array(q*q).fill(-1),qu=[0];d[0]=0;
    while(qu.length){const a=qu.shift(),x=a%q,y=(a/q)|0,o=M[a];[[1,a-q,y>0],[2,a+1,x<q-1],[4,a+q,y<q-1],[8,a-1,x>0]].forEach(([b,c,ok])=>{if(ok&&(o&b)&&d[c]<0){d[c]=d[a]+1;qu.push(c)}})}
    const L=d[q*q-1],sc=Math.abs(L-16);if(sc<best){best=sc;seed=sd;Q=M}}
  /* graella completa per mirall: bits 1=N 2=E 4=S 8=W */
  const open=new Array(n*n).fill(0);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const mx=x<q?x:n-1-x,my=y<q?y:n-1-y;let o=Q[my*q+mx];
    if(x>=q){o=(o&~(2|8))|((o&2)?8:0)|((o&8)?2:0)}if(y>=q){o=(o&~(1|4))|((o&1)?4:0)|((o&4)?1:0)}open[y*n+x]=o}
  const C=[(q-1)*n+q-1,(q-1)*n+q,q*n+q-1,q*n+q];/* plaça central 2x2 oberta */
  open[C[0]]|=2|4;open[C[1]]|=8|4;open[C[2]]|=2|1;open[C[3]]|=8|1;
  const goalSet=new Set(C),dist=new Array(n*n).fill(1e9),qq=[...C];C.forEach(c=>dist[c]=0);
  while(qq.length){const a=qq.shift();for(const b of[a-n,a+1,a+n,a-1]){if(b<0||b>=n*n)continue;if(mazeMove(open,n,a,b)&&dist[b]>dist[a]+1){dist[b]=dist[a]+1;qq.push(b)}}}
  /* remolins: al camí bo del quadrant, en mirall */
  const path=[];{let a=0;while(dist[a]>0){path.push(a);a=[a-n,a+1,a+n,a-1].find(b=>b>=0&&b<n*n&&mazeMove(open,n,a,b)&&dist[b]<dist[a])}}
  const wq=[];const R=rng(seed+7);const picks=[.3,.55,.8].map(f=>path[Math.floor(path.length*f)]);
  const swirls=new Set();/* sense remolins */
  const corners=[0,n-1,(n-1)*n,n*n-1];
  const st=new Map(list.map((p,i)=>{const c=corners[i%4];return[p,{c,px:c%n,py:(c/n)|0,from:c,t0:0,rot:0,fin:null,face:1,moving:false,off:i>=4?.18:0,last:0}]}));
  const DIRS=[-n,1,n,-1],DN=['↑','→','↓','←'];const secs=75;
  info('Arribeu al trofeu del centre! Hi ha un camí curt i un de llarg');foot(list,null,null);
  list.forEach(p=>mg(p,{g:'arrows',rot:0}));
  let T0=Date.now(),started=false;
  const tryMove=(p,k)=>{const s2=st.get(p);if(!started||s2.fin||s2.moving)return;const d=(k+s2.rot)%4,to=s2.c+DIRS[d];
    if(to<0||to>=n*n||!mazeMove(open,n,s2.c,to)){s2.bump=performance.now();return}
    s2.from=s2.c;s2.c=to;s2.t0=performance.now();s2.moving=true;if(d===1)s2.face=1;if(d===3)s2.face=-1;
    setTimeout(()=>{s2.moving=false;if(swirls.has(s2.c)){s2.rot=(s2.rot+1)%4;X.sfx('whoosh');s2.spin=performance.now();if(!p.bot)mg(p,{g:'arrows',rot:s2.rot})}
      if(goalSet.has(s2.c)&&!s2.fin){s2.fin=Date.now()-T0;X.sfx('fanfare');if(!p.bot)mg(p,{g:'msg',msg:'Has arribat al centre! 🏆'})}},170)};
  listen((p,d)=>{if(d.a==='dir'&&st.has(p)&&d.v>=0&&d.v<4)tryMove(p,+d.v)});
  const W=1100,H=680,PW=230,cs=Math.floor(Math.min((H-16)/n,(W-PW-20)/n)),x0=Math.floor((W-PW-cs*n)/2),y0=(H-cs*n)/2;
  const g=canvasBody(W,H);let drawFrame=null;
  list.filter(p=>p.bot).forEach(p=>{const s2=st.get(p),sp=260+Math.random()*260;const step=()=>{if(s2.fin||Date.now()-T0>secs*1000)return;
    if(!s2.moving){const opts=[0,1,2,3].filter(d=>{const to=s2.c+DIRS[d];return to>=0&&to<n*n&&mazeMove(open,n,s2.c,to)});let d=opts.find(d=>dist[s2.c+DIRS[d]]<dist[s2.c]);if(Math.random()<.12)d=opts[Math.floor(Math.random()*opts.length)];
      if(d!=null)tryMove(p,(d-s2.rot+4)%4)}setTimeout(step,sp)};setTimeout(step,600)});
  /* textura de gespa precalculada */
  const floor=document.createElement('canvas');floor.width=cs*n;floor.height=cs*n;{const f=floor.getContext('2d');for(let y=0;y<n;y++)for(let x=0;x<n;x++){f.fillStyle=(x+y)%2?'#cfe7a6':'#c3df98';f.fillRect(x*cs,y*cs,cs,cs)}
    for(let i=0;i<500;i++){f.fillStyle=`rgba(80,140,60,${.15+Math.random()*.2})`;const X0=Math.random()*cs*n,Y0=Math.random()*cs*n;f.fillRect(X0,Y0,2,4)}}
  drawFrame=()=>{
    const now=performance.now();
    g.fillStyle='#2b6e3a';g.fillRect(0,0,W,H);
    g.drawImage(floor,x0,y0);
    /* plaça central */
    const cx=x0+(q-1)*cs,cy=y0+(q-1)*cs;g.fillStyle='#ffd166';g.fillRect(cx,cy,cs*2,cs*2);g.strokeStyle='#e0a000';g.lineWidth=3;g.strokeRect(cx+4,cy+4,cs*2-8,cs*2-8);
    g.font=`${cs*1.2}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('🏆',cx+cs,cy+cs+Math.sin(now/300)*3);
    /* cantonades de sortida */
    corners.forEach((c,i)=>{const p=list[i];g.fillStyle=p?(p.color||'#fff')+'88':'rgba(255,255,255,.3)';g.fillRect(x0+(c%n)*cs+3,y0+((c/n)|0)*cs+3,cs-6,cs-6)});
    /* remolins */
    swirls.forEach(c=>{const x=x0+(c%n+.5)*cs,y=y0+(((c/n)|0)+.5)*cs;g.save();g.translate(x,y);g.rotate(now/250);g.strokeStyle='#3a86ff';g.lineWidth=3;for(let k=0;k<3;k++){g.beginPath();g.arc(0,0,cs*(.12+k*.11),k*2,k*2+3.6);g.stroke()}g.restore()});
    /* tanques de bardissa */
    const hedge=(xa,ya,xb,yb)=>{g.strokeStyle='#1d5a2c';g.lineWidth=cs*.32;g.beginPath();g.moveTo(xa,ya+3);g.lineTo(xb,yb+3);g.stroke();g.strokeStyle='#2f8f3f';g.lineWidth=cs*.28;g.beginPath();g.moveTo(xa,ya);g.lineTo(xb,yb);g.stroke();g.strokeStyle='rgba(160,220,120,.55)';g.lineWidth=cs*.08;g.beginPath();g.moveTo(xa,ya-cs*.06);g.lineTo(xb,yb-cs*.06);g.stroke()};
    g.lineCap='round';
    for(let i=0;i<n*n;i++){const x=x0+(i%n)*cs,y=y0+((i/n)|0)*cs,o=open[i];if(!(o&1))hedge(x,y,x+cs,y);if(!(o&8))hedge(x,y,x,y+cs);if((i%n)===n-1&&!(o&2))hedge(x+cs,y,x+cs,y+cs);if(((i/n)|0)===n-1&&!(o&4))hedge(x,y+cs,x+cs,y+cs)}
    /* jugadors */
    [...list].sort((a,b)=>st.get(a).c-st.get(b).c).forEach(p=>{const s2=st.get(p),k=s2.moving?Math.min(1,(now-s2.t0)/170):1;
      const fx=s2.from%n,fy=(s2.from/n)|0,tx=s2.c%n,ty=(s2.c/n)|0;let px=fx+(tx-fx)*k,py=fy+(ty-fy)*k;
      if(s2.bump&&now-s2.bump<150)px+=Math.sin((now-s2.bump)/15)*.05;
      const X1=x0+(px+.5+s2.off)*cs,Y1=y0+(py+.85)*cs;walker(g,p,X1,Y1,cs*1.15,now,s2.moving,s2.face);
      if(s2.spin&&now-s2.spin<900){g.save();g.translate(X1,Y1-cs*1.25);g.rotate((now-s2.spin)/90);g.font=`${cs*.5}px serif`;g.fillText('🌀',0,0);g.restore()}});
    /* panell lateral */
    const rx=W-PW;g.fillStyle='rgba(15,30,45,.85)';g.fillRect(rx,0,PW,H);label(g,'⏱ '+Math.max(0,Math.ceil(secs-(Date.now()-T0)/1000))+' s',rx+PW/2,14,34,'#ffd166');
    [...list].sort((a,b)=>{const A=st.get(a),B=st.get(b);return(A.fin??1e9+dist[A.c]*1000)-(B.fin??1e9+dist[B.c]*1000)}).forEach((p,i)=>{const s2=st.get(p),y=74+i*70;tok(g,p,rx+34,y+22,22);g.save();g.textAlign='left';g.font='800 18px Nunito';g.fillStyle='#fff';g.fillText(p.name,rx+66,y+16);g.font='800 15px Nunito';g.fillStyle=s2.fin?'#2ec4b6':'#c7d3dd';g.fillText(s2.fin?'Al centre! '+(s2.fin/1000).toFixed(1)+' s':'falten '+dist[s2.c]+' passos',rx+66,y+38);g.restore()})};
  /* 2 s per veure el mapa i trobar el teu Mii (els cercles marquen on comença cadascú) */
  {const t1=performance.now()+2000;while(performance.now()<t1){drawFrame();const now=performance.now();
    list.forEach(p=>{const s2=st.get(p);g.strokeStyle=p.color||'#fff';g.lineWidth=5;g.beginPath();g.arc(x0+(s2.px+.5)*cs,y0+(s2.py+.5)*cs,cs*(.9+.15*Math.sin(now/120)),0,7);g.stroke()});
    label(g,'Busca el teu Mii! 👀',(W-PW)/2,H/2-30,54,'#ffd166');await nextFrame()}}
  await cvCountdown(()=>{drawFrame();return g});
  T0=Date.now();started=true;
  /* s'acaba quan hi han arribat tots menys un (o s'acaba el temps) */
  while(Date.now()-T0<secs*1000&&[...st.values()].filter(s2=>!s2.fin).length>(list.length>1?1:0)){drawFrame();await nextFrame()}
  stop();
  const order=[...list].sort((a,b)=>{const A=st.get(a),B=st.get(b);return(A.fin??1e9+dist[A.c]*1000)-(B.fin??1e9+dist[B.c]*1000)});
  order.forEach(p=>{const s2=st.get(p);p.mgLabel=s2.fin?(s2.fin/1000).toFixed(1)+' s':'falten '+dist[s2.c]});
  X.sfx('fanfare');mgAll(list,{g:'msg',msg:'Fi del laberint! Mira la tele'});
  await table(order.map(p=>({p,txt:p.mgLabel})),'Laberint',3600);
  return order;
}

/* =============== TALPS =============== */
function moleEvents(seed,secs){const R=rng(seed),ev=[];let t=700;const busy=new Array(9).fill(0);
  while(t<secs*1000-500){const k=t/(secs*1000),dur=1100-k*700;let h=Math.floor(R()*9),tries=0;while(busy[h]>t&&tries++<9)h=(h+1)%9;
    const x=R(),type=x<.14?'bomb':x<.22?'gold':'mole',dd=type==='gold'?Math.max(300,dur*.5):dur;ev.push({t,h,type,dur:dd});busy[h]=t+dd;t+=Math.max(260,620-k*380)*(.75+R()*.5)}
  return ev}

/* =============== DUEL DE DITS (torneig) =============== */
/* =============== ESTIRA EL GOS =============== */
/* gosset mono: cos, cap, orelles, llengua i cua que es mou */
function dog(g,x,y,sz,t,look,happy){
  g.save();g.translate(x,y);const wag=Math.sin(t/(happy?60:110))*.5;
  g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(0,sz*.32,sz*.5,sz*.12,0,0,7);g.fill();
  g.save();g.translate(sz*.38,-sz*.02);g.rotate(-.9+wag);g.fillStyle='#e0a35a';g.beginPath();g.ellipse(0,-sz*.16,sz*.07,sz*.18,0,0,7);g.fill();g.restore();
  g.fillStyle='#f2b766';g.beginPath();g.ellipse(0,sz*.05,sz*.42,sz*.28,0,0,7);g.fill();
  g.fillStyle='#fff3dc';g.beginPath();g.ellipse(-sz*.05,sz*.14,sz*.22,sz*.14,0,0,7);g.fill();
  g.fillStyle='#e0a35a';[-.26,-.08,.12,.28].forEach(px=>{g.beginPath();g.ellipse(sz*px,sz*.3,sz*.07,sz*.06,0,0,7);g.fill()});
  g.save();g.translate(-sz*.3+look*sz*.05,-sz*.22);
  g.fillStyle='#f2b766';g.beginPath();g.arc(0,0,sz*.27,0,7);g.fill();
  g.fillStyle='#b9773a';for(const sx of[-1,1]){g.save();g.translate(sx*sz*.2,-sz*.08);g.rotate(sx*(.35+Math.sin(t/180)*.08));g.beginPath();g.ellipse(0,sz*.12,sz*.09,sz*.19,0,0,7);g.fill();g.restore()}
  g.fillStyle='#fff3dc';g.beginPath();g.ellipse(0,sz*.1,sz*.15,sz*.11,0,0,7);g.fill();
  g.fillStyle='#2b2b30';for(const sx of[-1,1]){g.beginPath();g.arc(sx*sz*.1,-sz*.03,sz*.045,0,7);g.fill()}
  g.fillStyle='#fff';for(const sx of[-1,1]){g.beginPath();g.arc(sx*sz*.1+sz*.015,-sz*.045,sz*.015,0,7);g.fill()}
  g.fillStyle='#2b2b30';g.beginPath();g.ellipse(0,sz*.06,sz*.05,sz*.035,0,0,7);g.fill();
  g.fillStyle='#ff7a8a';g.beginPath();g.ellipse(0,sz*.17,sz*.045,sz*.06+Math.abs(Math.sin(t/140))*sz*.02,0,0,7);g.fill();
  g.fillStyle='rgba(255,120,140,.45)';for(const sx of[-1,1]){g.beginPath();g.arc(sx*sz*.17,sz*.06,sz*.04,0,7);g.fill()}
  g.restore();
  g.fillStyle='#ff5a5f';g.fillRect(-sz*.22,-sz*.12,sz*.16,sz*.06);g.fillStyle='#ffd166';g.beginPath();g.arc(-sz*.14,-sz*.04,sz*.035,0,7);g.fill();
  g.restore();
}
async function duel(list){
  const W=1100,H=600,g=canvasBody(W,H),n=list.length,cx=W/2,cy=H*.52,RX=430,RY=215,DUR=10000;
  const st=new Map(list.map((p,i)=>{const a=-Math.PI/2+i/n*Math.PI*2+(n%2?0:Math.PI/n);return[p,{x:cx+Math.cos(a)*RX,y:cy+Math.sin(a)*RY,taps:0,pull:0}]}));
  const D={x:cx,y:cy,vx:0,vy:0};let t0=0,end=false;const dust=[];
  /* parc dibuixat un sol cop: gespa a ratlles, sorral central, arbres, flors i tanca */
  const park=document.createElement('canvas');park.width=W;park.height=H;{const b=park.getContext('2d');
    for(let i=0;i<12;i++){b.fillStyle=i%2?'#7fd257':'#74c84d';b.fillRect(i*W/12,0,W/12+1,H)}
    const sg=b.createRadialGradient(cx,cy,40,cx,cy,RX*.75);sg.addColorStop(0,'#f2d9a0');sg.addColorStop(1,'#e0bf7a');b.fillStyle=sg;b.beginPath();b.ellipse(cx,cy,RX*.72,RY*.72,0,0,7);b.fill();
    b.strokeStyle='#c9a35f';b.lineWidth=6;b.stroke();for(let k=0;k<40;k++){const a=k/40*Math.PI*2;b.fillStyle=k%2?'#b8b0a2':'#d6cfc2';b.beginPath();b.ellipse(cx+Math.cos(a)*RX*.74,cy+Math.sin(a)*RY*.74,11,7,0,0,7);b.fill()}
    b.strokeStyle='rgba(255,255,255,.6)';b.lineWidth=4;b.setLineDash([14,12]);b.beginPath();b.ellipse(cx,cy,RX*.3,RY*.3,0,0,7);b.stroke();b.setLineDash([]);
    [[70,70],[1030,80],[60,540],[1040,530],[300,30],[800,25]].forEach(([x,y],k)=>{b.fillStyle='rgba(0,0,0,.18)';b.beginPath();b.ellipse(x+12,y+18,58,26,0,0,7);b.fill();
      b.fillStyle=k%2?'#2e9e3e':'#3fae4a';for(const [ox,oy,r] of [[0,0,44],[-26,8,30],[26,6,32],[0,-18,30]]){b.beginPath();b.arc(x+ox,y+oy,r,0,7);b.fill()}b.fillStyle='rgba(255,255,255,.18)';b.beginPath();b.arc(x-10,y-14,16,0,7);b.fill()});
    for(let k=0;k<60;k++){const x=hash01(k*3)*W,y=hash01(k*7)*H;if(Math.hypot((x-cx)/RX,(y-cy)/RY)<.8)continue;b.fillStyle=['#ff6b8a','#ffd166','#fff','#c77dff'][k%4];b.beginPath();b.arc(x,y,4,0,7);b.fill();b.fillStyle='#ffd166';b.beginPath();b.arc(x,y,1.6,0,7);b.fill()}
    b.fillStyle='#a0703a';for(let x=0;x<W;x+=34){b.fillRect(x,H-22,8,22);b.fillRect(x,0,8,18)}b.fillRect(0,H-16,W,5);b.fillRect(0,8,W,5)}
  const draw=t=>{
    g.drawImage(park,0,0);
    /* pols quan el gos s'arrossega */
    if(Math.hypot(D.vx,D.vy)>60&&Math.random()<.6)dust.push({x:D.x+(Math.random()-.5)*40,y:D.y+30,t});
    for(let i=dust.length-1;i>=0;i--){const q=dust[i],a=(t-q.t)/700;if(a>1){dust.splice(i,1);continue}g.fillStyle=`rgba(200,170,120,${.5*(1-a)})`;g.beginPath();g.arc(q.x,q.y-a*12,8+a*18,0,7);g.fill()}
    list.forEach(p=>{const s2=st.get(p),k=Math.min(1,s2.pull);
      /* corda: es tensa i s'enrogeix quan estires */
      g.strokeStyle='rgba(0,0,0,.2)';g.lineWidth=9;g.beginPath();g.moveTo(s2.x,s2.y-36);g.quadraticCurveTo((s2.x+D.x)/2,(s2.y-36+D.y)/2+34*(1-k)+6,D.x,D.y+6);g.stroke();
      g.strokeStyle=k>.7?'#e85d3a':k>.35?'#c98a3a':'#9a6a32';g.lineWidth=6;g.beginPath();g.moveTo(s2.x,s2.y-40);g.quadraticCurveTo((s2.x+D.x)/2,(s2.y-40+D.y)/2+34*(1-k),D.x,D.y);g.stroke();
      const lean=Math.sign(s2.x-D.x)||1;g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(s2.x,s2.y+4,34,10,0,0,7);g.fill();
      g.save();g.translate(s2.x,s2.y);g.rotate(lean*k*.3);walker(g,p,0,0,110,t,k>.3,lean);g.restore();
      g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.roundRect(s2.x-56,s2.y+8,112,40,12);g.fill();label(g,p.name,s2.x,s2.y+10,18,'#fff');
      g.fillStyle='rgba(255,255,255,.25)';g.fillRect(s2.x-44,s2.y+34,88,8);g.fillStyle=p.color||'#ffd166';g.fillRect(s2.x-44,s2.y+34,88*k,8)});
    g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(D.x,D.y+44,52,14,0,0,7);g.fill();
    dog(g,D.x,D.y,120,t,Math.sign(D.vx),end);
  };
  info('Estireu el gos cap a vosaltres! Toqueu el botó del mòbil tan ràpid com pugueu');
  mgAll(list,{g:'duel',vs:'el gos'});
  listen((p,d)=>{if(d.a==='tap'&&+d.v>0&&t0&&!end&&st.has(p)){const v=Math.min(+d.v,6);const s2=st.get(p);s2.taps+=v;s2.pull=Math.min(1.5,s2.pull+.25*v)}});
  for(const c of['3','2','1']){X.sfx('tick');const tc=performance.now();while(performance.now()-tc<700){draw(performance.now());label(g,c,W/2,60,110,'#fff');await nextFrame()}}
  X.sfx('go');t0=performance.now();let last=t0;
  const bots=list.filter(p=>p.bot).map(p=>({p,rate:5+Math.random()*4}));
  while(performance.now()-t0<DUR){const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
    bots.forEach(b=>{if(Math.random()<b.rate*dt){const s2=st.get(b.p);s2.taps++;s2.pull=Math.min(1.5,s2.pull+.25)}});
    /* cada estirada empeny el gos cap al jugador; les cordes contràries es compensen */
    let fx=0,fy=0;list.forEach(p=>{const s2=st.get(p),dx=s2.x-D.x,dy=(s2.y-D.y)*2,L=Math.hypot(dx,dy)||1;fx+=dx/L*s2.pull;fy+=dy/L*s2.pull*.5;s2.pull*=Math.pow(.15,dt)});
    D.vx=(D.vx+fx*260*dt)*Math.pow(.2,dt);D.vy=(D.vy+fy*260*dt)*Math.pow(.2,dt);D.x+=D.vx*dt;D.y+=D.vy*dt;
    const ex=(D.x-cx)/(RX-70),ey=(D.y-cy)/(RY-50),e=Math.hypot(ex,ey);if(e>1){D.x=cx+ex/e*(RX-70);D.y=cy+ey/e*(RY-50)}
    draw(now);const left=Math.ceil((DUR-(now-t0))/1000),fr=(DUR-(now-t0))/DUR;
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(W/2,54,40,0,7);g.fill();g.strokeStyle=left<=3?'#ff5a5f':'#ffd166';g.lineWidth=8;g.beginPath();g.arc(W/2,54,36,-Math.PI/2,-Math.PI/2+fr*Math.PI*2);g.stroke();label(g,left+'',W/2,30,40,left<=3?'#ff5a5f':'#fff');
    await nextFrame()}
  end=true;stop();X.sfx('good');
  const dist=p=>{const s2=st.get(p);return Math.hypot(s2.x-D.x,(s2.y-D.y)*2)};
  const ranked=[...list].sort((a,b)=>dist(a)-dist(b)),w=ranked[0],sw=st.get(w);
  mgAll(list,{g:'msg',msg:'El gos se\'n va amb '+w.name+'!'});
  /* cinemàtica: el gos corre cap al guanyador, salta i li fa festa */
  const fx0=D.x,fy0=D.y,tx=sw.x+(cx-sw.x)*.18,ty=sw.y-20;
  await anim2(1100,k=>{const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;D.x=fx0+(tx-fx0)*e;D.y=fy0+(ty-fy0)*e-Math.abs(Math.sin(k*Math.PI*3))*30;D.vx=tx-fx0;draw(performance.now())});
  X.sfx('fanfare');const hearts=[];
  const tc=performance.now();while(performance.now()-tc<2600){const t=performance.now();if(Math.random()<.25)hearts.push({x:D.x+(Math.random()-.5)*80,y:D.y-60,v:40+Math.random()*40,t});
    D.y=ty-Math.abs(Math.sin((t-tc)/160))*18;draw(t);
    hearts.forEach(h=>{const a=(t-h.t)/1000;g.globalAlpha=Math.max(0,1-a/1.4);g.font='34px sans-serif';g.textAlign='center';g.fillText('💖',h.x+Math.sin(a*4)*10,h.y-a*h.v);g.globalAlpha=1});
    label(g,w.name+' s\'emporta el gos!',W/2,20,46,'#ffd166');await nextFrame()}
  ranked.forEach(p=>p.mgLabel=Math.round(dist(p)/10)+' m del gos');
  return ranked;
}

/* =============== FOCS ARTIFICIALS (sort) =============== */
const ROCKETS=[{id:'prim',name:'Coet prim',w:8,h:62},{id:'gros',name:'Coet gros',w:24,h:70},{id:'estel',name:'Estrella',w:14,h:60,star:1},{id:'doble',name:'Doble pis',w:14,h:84,stage:1},
 {id:'cono',name:'Con',w:20,h:56,cone:1},{id:'espelma',name:'Espelma',w:12,h:76,candle:1},{id:'bomba',name:'Bombeta',w:22,h:52,ball:1},{id:'llarg',name:'Llarguíssim',w:10,h:96},
 {id:'ratlles',name:'Ratllat',w:16,h:66,stripe:1},{id:'cohet',name:'Supercoet',w:18,h:80,fins:1}];
function rocketShape(g,R,x,y,col,lit){
  g.save();g.translate(x,y);const w=R.w,h=R.h;
  if(R.ball){g.fillStyle=col;g.beginPath();g.arc(0,-h*.5,w,0,7);g.fill()}
  else{g.fillStyle=col;g.beginPath();g.roundRect(-w/2,-h,w,h,R.candle?2:w*.3);g.fill();
    if(R.stripe){g.fillStyle='rgba(255,255,255,.7)';for(let k=1;k<5;k++)g.fillRect(-w/2,-h+k*h/5,w,h/14)}
    if(R.stage){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(-w/2,-h*.55,w,5)}
    g.fillStyle='#fff';g.beginPath();if(R.cone){g.moveTo(-w*.8,-h);g.lineTo(0,-h-w*1.6);g.lineTo(w*.8,-h)}else if(R.star){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?w*.35:w*.9;g.lineTo(Math.cos(a)*r,-h-w*.6+Math.sin(a)*r)}}else{g.moveTo(-w/2,-h);g.lineTo(0,-h-w*1.1);g.lineTo(w/2,-h)}g.fill();
    if(R.fins){g.fillStyle=col;g.beginPath();g.moveTo(-w/2,0);g.lineTo(-w*1.2,8);g.lineTo(-w/2,-h*.3);g.moveTo(w/2,0);g.lineTo(w*1.2,8);g.lineTo(w/2,-h*.3);g.fill()}}
  g.strokeStyle='rgba(31,45,61,.6)';g.lineWidth=2;g.stroke();
  if(lit){const gl=g.createRadialGradient(0,4,0,0,4,50*lit);gl.addColorStop(0,'rgba(255,255,230,.95)');gl.addColorStop(.3,col);gl.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=.9;g.fillStyle=gl;g.beginPath();g.arc(0,4,50*lit,0,7);g.fill()}
  g.restore();
}
async function focs(list){
  const W=1100,H=600,g=canvasBody(W,H),n=list.length,pick=new Map();
  const opts=shuffle(ROCKETS).slice(0,Math.min(ROCKETS.length,n+3));
  const free=()=>opts.filter(r=>![...pick.values()].includes(r));
  const ask=p=>mg(p,{g:'choice',title:'Tria el teu coet!',opts:free().map(r=>({id:r.id,name:r.name}))});
  const stars=[...Array(90)].map((_,i)=>[hash01(i*3)*W,hash01(i*7)*H*.7,hash01(i*11)*1.6+.4]);
  /* alt: quant hem pujat. El cel es fa fosc, les estrelles i les ratlles de velocitat baixen i el terra desapareix: sembla que pugem */
  let alt=0,spd=0;const streaks=[...Array(40)].map((_,i)=>[hash01(i*5)*W,hash01(i*13)*H,40+hash01(i*17)*80]);
  const bg=()=>{const d=Math.min(1,alt/5000),sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,d>.5?'#02030a':'#0b1030');sk.addColorStop(.7,d>.5?'#0b1030':'#22285a');sk.addColorStop(1,d>.3?'#1a1440':'#3a2a5a');g.fillStyle=sk;g.fillRect(0,0,W,H);
    g.fillStyle='#fff';stars.forEach(([x,y,r])=>{const yy=((y+alt*.25*r)%H+H)%H;g.globalAlpha=.5+.5*Math.sin(performance.now()/500+x);g.beginPath();g.arc(x,yy,r,0,7);g.fill()});g.globalAlpha=1;
    if(spd>0){g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=2;streaks.forEach(([x,y,l])=>{const yy=((y+alt*1.2)%(H+l))-l;g.beginPath();g.moveTo(x,yy);g.lineTo(x,yy+l*Math.min(1,spd/600));g.stroke()})}
    const gy=alt*.6;if(gy<120){g.fillStyle='#141833';g.beginPath();g.moveTo(0,H+gy);for(let x=0;x<=W;x+=50)g.lineTo(x,H-40-Math.abs(Math.sin(x*.01))*30+gy);g.lineTo(W,H+gy);g.fill()}
    if(alt>0){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(W-210,H-62,190,44);label(g,Math.round(alt)+' m',W-115,H-56,30,'#ffd166')}};
  info('Tria un coet al mòbil. L\'últim que quedi encès, guanya!');
  list.forEach(ask);
  listen((p,d)=>{if(d.a!=='choice'||pick.has(p))return;const r=opts.find(o=>o.id===d.v);if(!r||!free().includes(r)){ask(p);return}pick.set(p,r);X.sfx('ready');mg(p,{g:'msg',msg:'Tens el '+r.name+'! Mira la tele'});list.filter(q=>!pick.has(q)&&!q.bot).forEach(ask)});
  list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!pick.has(p)){const f=free();if(f.length)pick.set(p,pickOne(f))}},1500+Math.random()*4000));
  const tp=performance.now();
  while(performance.now()-tp<20000&&pick.size<n){bg();const cols=opts.length;opts.forEach((r,i)=>{const x=W*(i+.5)/cols,who=[...pick.entries()].find(([,v])=>v===r);rocketShape(g,r,x,H-80,who?who[0].color:'#c9c9d6',0);
      label(g,r.name,x,H-70,15,'#fff');if(who){drawHead(g,who[0],x,H-170,46)}});label(g,'Tria el teu coet!',W/2,20,40,'#ffd166');await nextFrame()}
  list.forEach(p=>{if(!pick.has(p)){const f=free();pick.set(p,f[0])}});stop();
  mgAll(list,{g:'msg',msg:'Mira la tele! 🎆'});
  /* enlairament: cadascú a una alçada diferent i amb el seu color */
  const R=list.map((p,i)=>({p,r:pick.get(p),x:W*(i+.5)/n,y:H-60,ty:H*(.18+Math.random()*.32),on:true,out:0,place:0,sp:[]}));
  X.sfx('whoosh');
  let lastT=performance.now();
  const draw=()=>{const now=performance.now(),dt=Math.min(.05,(now-lastT)/1000);lastT=now;alt+=spd*dt;bg();
    R.forEach(o=>{if(o.on||o.out<1){for(let k=0;k<(o.on?3:0);k++)o.sp.push({x:o.x+(Math.random()-.5)*6,y:o.y+6,vx:(Math.random()-.5)*60,vy:40+Math.random()*80,t:now})}
      o.sp=o.sp.filter(s2=>now-s2.t<700);o.sp.forEach(s2=>{const a=(now-s2.t)/1000;g.fillStyle=o.p.color;g.globalAlpha=1-a/.7;g.beginPath();g.arc(s2.x+s2.vx*a,s2.y+s2.vy*a,2.5,0,7);g.fill()});g.globalAlpha=1;
      const sw=o.on?Math.sin(now/260+o.x)*6:0;o.sx=o.x+sw;g.save();g.translate(o.x+sw,o.y);g.rotate(sw*.012);rocketShape(g,o.r,0,0,o.p.color,o.on?1+Math.sin(now/90+o.x)*.15:0);g.restore();
      drawHead(g,o.p,o.x+sw,o.y+34,34);if(o.place)label(g,o.place+'è',o.x,o.y+56,20,'#ff8a8a')})};
  /* compte enrere i enlairament */
  for(const c of ['3','2','1']){const tc=performance.now();X.sfx('tick');while(performance.now()-tc<600){draw();label(g,c,W/2,H/2-80,120,'#ffd166');await nextFrame()}}
  X.sfx('whoosh');
  await anim2(2400,k=>{const e=1-Math.pow(1-k,3);spd=k*700;R.forEach(o=>o.y=H-60+(o.ty-(H-60))*e);draw()});
  /* s'apaguen d'un en un: el primer que s'apaga queda últim */
  const order=shuffle(R);
  for(let i=0;i<order.length-1;i++){const o=order[i],tw=performance.now(),wait=2400+Math.random()*2200;
    while(performance.now()-tw<wait){spd=700+Math.sin((performance.now()-tw)/400)*120;draw();await nextFrame()}
    /* trontolla una mica abans d'apagar-se, i cau avall */
    const tt=performance.now(),x0=o.x;while(performance.now()-tt<500){o.x=x0+(Math.random()-.5)*10;draw();await nextFrame()}o.x=x0;
    o.on=false;o.place=n-i;X.sfx('bad');const y0=o.y;await anim2(1200,k=>{o.y=y0+k*k*(H-y0+120);draw()})}
  spd=900;
  const w=order[order.length-1];
  /* l'últim explota amb la seva cara */
  X.sfx('fanfare');const bursts=[],t0=performance.now();
  for(let k=0;k<140;k++){const a=Math.random()*Math.PI*2,v=120+Math.random()*260;bursts.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:k%3?w.p.color:'#fff'})}
  while(performance.now()-t0<3800){const a=(performance.now()-t0)/1000;bg();
    bursts.forEach(b=>{g.globalAlpha=Math.max(0,1-a/2.4);g.fillStyle=b.c;g.beginPath();g.arc(w.x+b.vx*a,w.ty+b.vy*a+60*a*a,3.4,0,7);g.fill()});g.globalAlpha=1;
    const s=Math.min(1,a*2)*170;drawHead(g,w.p,w.x,w.ty,s);label(g,w.p.name+' guanya!',W/2,24,48,'#ffd166');await nextFrame()}
  const ranked=[w,...order.slice(0,-1).reverse()].map(o=>o.p);ranked.forEach((p,i)=>p.mgLabel=i===0?'l\'últim encès':(i+1)+'è a apagar-se'.replace('è a','è'));
  return ranked;
}

/* =============== LIANA (salt de llargada) =============== */
async function liana(list){
  /* per torns: la liana es balanceja sola cada cop més fort; prems SALTA quan vas endavant (zona verda). La càmera segueix el salt. */
  const W=1100,H=600,g=canvasBody(W,H),SX=34,GY=H-70,PY=11,L=6.5,wv=Math.sqrt(9.8/L);
  const res=new Map(),order=shuffle(list);
  const deco=[...Array(140)].map((_,i)=>({x:3+i*1.7+hash01(i*7)*1.2,k:Math.floor(hash01(i*3)*3),s:.7+hash01(i*11)*.6}));
  let camX=-6;const sx=m=>(m-camX)*SX,sy=m=>GY-m*SX;
  const bg=()=>{const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#6cc8f2');sk.addColorStop(1,'#d8f3ff');g.fillStyle=sk;g.fillRect(0,0,W,H);
    /* muntanyes llunyanes amb paral·laxi */
    [['#a8d8a0',.55,90,.2],['#86c47a',.66,60,.45]].forEach(([c2,b2,a2,par],k)=>{g.fillStyle=c2;g.beginPath();g.moveTo(0,GY);for(let x=0;x<=W;x+=30){const wx2=x+camX*SX*par;g.lineTo(x,H*b2-Math.abs(Math.sin(wx2*.006+k*2))*a2)}g.lineTo(W,GY);g.fill()});
    g.fillStyle='rgba(255,255,255,.85)';[[260,90],[620,60],[900,120]].forEach(([x,y])=>{const xx=((x-camX*SX*.1)%W+W)%W;for(const [ox,oy,r] of[[0,0,26],[24,-8,30],[50,0,24]]){g.beginPath();g.arc(xx+ox,y+oy,r,0,7);g.fill()}});
    /* terra amb herba, arbustos i pals cada 5 m (sense números) */
    g.fillStyle='#78c850';g.fillRect(0,GY,W,H-GY);g.fillStyle='#5fae45';g.fillRect(0,GY,W,8);g.fillStyle='#6a4a2a';g.fillRect(0,GY+40,W,H-GY-40);
    deco.forEach(d=>{const x=sx(d.x);if(x<-60||x>W+60)return;if(d.k===0){g.fillStyle='#4f9e3a';g.beginPath();g.arc(x,GY,22*d.s,Math.PI,0);g.fill();g.fillStyle='#ff6b8a';g.beginPath();g.arc(x+6,GY-12*d.s,4,0,7);g.fill()}
      else if(d.k===1){g.strokeStyle='#3d8a2c';g.lineWidth=3;for(let q=-2;q<=2;q++){g.beginPath();g.moveTo(x+q*4,GY);g.lineTo(x+q*7,GY-16*d.s);g.stroke()}}
      else{g.fillStyle='#9a9a9a';g.beginPath();g.ellipse(x,GY,14*d.s,8*d.s,0,Math.PI,0);g.fill()}});
    for(let m=10;m<=240;m+=10){const x=sx(m);if(x<-10||x>W+10)continue;g.fillStyle='#fff';g.fillRect(x-2,GY-18,4,18)}
    /* arbre */
    const tx=sx(-1.4);g.fillStyle='#6b4226';g.fillRect(tx-14,sy(PY+2),28,GY-sy(PY+2));g.fillRect(tx,sy(PY)-8,sx(0)-tx+8,14);
    [[-1.8,13.6,80],[0.4,13.8,64],[-3,12.4,60],[1.4,12.6,52]].forEach(([x,y,r])=>{g.fillStyle='#2e9e3e';g.beginPath();g.arc(sx(x),sy(y),r,0,7);g.fill()});
    /* banderes dels que ja han saltat */
    res.forEach((d,q)=>{const x=sx(d);if(x<-60||x>W+60)return;g.fillStyle='#fff';g.fillRect(x-2,GY-110,4,110);g.fillStyle=q.color||'#ff5a5f';g.beginPath();g.moveTo(x+2,GY-110);g.lineTo(x+56,GY-94);g.lineTo(x+2,GY-78);g.fill();drawHead(g,q,x+24,GY-94,26)})};
  const swingPos=th=>[L*Math.sin(th),PY-L*Math.cos(th)];
  info('Per torns: puja i baixa el mòbil com diu la fletxa i prem SALTA quan vulguis');
  for(const p of order){
    /* 2 passos clars: 1) TOCA ràpid per agafar impuls (5 s)  2) SALTA quan vagis endavant */
    const trail=[];let landFx=null;camX=-9;let th=-.12,om=0,amp=0,state='swing',x=0,y=0,vx=0,vy=0,jt=0,pressed=false,push=0,good=0;const t0=performance.now();let last=t0;const PUMP=15;
    /* el mòbil fa de liana: quan la liana és enrere, PUJA el mòbil; quan passa del mig cap amunt, BAIXA'l. Cada moviment bo dona velocitat. 15 s i SALTA quan vulguis */
    list.forEach(q=>mg(q,q===p?{g:'swing'}:{g:'msg',msg:'Torn de '+p.name+' 🌿'}));
    foot(list,q=>q===p?'ok':(res.has(q)?'':''),q=>res.has(q)?'fet':(q===p?'li toca':''));
    const el0=()=>(performance.now()-t0)/1000,botSkill=.5+Math.random()*.5,botAt=p.bot?6+Math.random()*8:0,botZ=.25+Math.random()*.6;
    listen((q,d)=>{if(q!==p)return;if(d.a==='pmv')push+=clamp(+d.v||0,-40,40);if(d.a==='jump'&&el0()>1)pressed=true});
    while(true){const now=performance.now(),dt=Math.min(.033,(now-last)/1000);last=now;const el=(now-t0)/1000;
      if(state==='swing'){
        const req=th<0?1:-1; /* enrere: puja · passat el mig: baixa */
        if(p.bot&&Math.random()<botSkill)push+=req*60*dt;
        const m=clamp(push*req/12,-1,1);push=0;good=good*.9+Math.max(0,m)*.1;
        const a=-(9.8/L)*Math.sin(th)-.04*om,sg=om>=0?1:-1;
        om+=a*dt+sg*Math.max(-.3,m)*.9*dt*6;th+=om*dt;if(Math.abs(th)>1.45){th=Math.sign(th)*1.45;om*=-.3}
        amp=Math.max(amp*.995,Math.abs(th));
        if(p.bot&&el>botAt&&om>0&&th>botZ*amp)pressed=true;
        if(el>PUMP)pressed=true;
        if(pressed){state='fly';[x,y]=swingPos(th);const v=L*Math.max(om,-1)*2.3;vx=v*Math.cos(th);vy=v*Math.sin(th)+2;X.sfx('whoosh');trail.length=0;if(!p.bot)mg(p,{g:'msg',msg:'Volant! 🌿'})}}
      else if(state==='fly'){jt+=dt;vy-=9.8*dt;x+=vx*dt;y+=vy*dt;trail.push([x,y,now]);
        if(y<=0){y=0;state='land';const d=Math.max(0,Math.round(x*10)/10),rec=[...res.values()].every(v=>d>v);res.set(p,d);X.sfx(rec?'fanfare':'land');landFx={t:now,rec,d,parts:[...Array(40)].map(()=>({a:Math.random()*Math.PI,v:3+Math.random()*7}))}}}
      const want=state==='swing'?-9:Math.max(-9,x-14);camX=state==='fly'&&camX>=want-.5?want:camX+(want-camX)*Math.min(1,dt*6);
      bg();
      if(state==='swing'){/* camí del balanceig i zona bona */
        g.lineWidth=10;g.lineCap='round';g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(sx(0),sy(PY),L*SX,Math.PI/2-1.25,Math.PI/2+1.25);g.stroke();
        g.strokeStyle=om>0?'rgba(46,196,182,.9)':'rgba(46,196,182,.3)';g.beginPath();g.arc(sx(0),sy(PY),L*SX,Math.PI/2-1.25,Math.PI/2-.35);g.stroke();
        const [ex,ey]=swingPos(th);g.strokeStyle='#3f7a2a';g.lineWidth=5;g.beginPath();g.moveTo(sx(0),sy(PY));g.lineTo(sx(ex),sy(ey));g.stroke();
        g.save();g.translate(sx(ex),sy(ey));g.rotate(-th);walker(g,p,0,100,100,now,false,1);g.restore();
        /* fletxa gegant: què has de fer amb el mòbil ara mateix, i velocímetre */
        const up=th<0,ac=up?'#2ec4b6':'#ff9f1c',tx=W-150,ty=230,bounce=Math.sin(now/120)*8;
        g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.roundRect(tx-110,ty-130,220,260,24);g.fill();
        g.fillStyle=ac;g.beginPath();if(up){g.moveTo(tx,ty-90+bounce);g.lineTo(tx+60,ty-20+bounce);g.lineTo(tx+25,ty-20+bounce);g.lineTo(tx+25,ty+40+bounce);g.lineTo(tx-25,ty+40+bounce);g.lineTo(tx-25,ty-20+bounce);g.lineTo(tx-60,ty-20+bounce)}else{g.moveTo(tx,ty+60-bounce);g.lineTo(tx+60,ty-10-bounce);g.lineTo(tx+25,ty-10-bounce);g.lineTo(tx+25,ty-70-bounce);g.lineTo(tx-25,ty-70-bounce);g.lineTo(tx-25,ty-10-bounce);g.lineTo(tx-60,ty-10-bounce)}g.fill();
        label(g,up?'PUJA!':'BAIXA!',tx,ty+70,44,ac);if(good>.25){g.strokeStyle='#6fd34e';g.lineWidth=6;g.beginPath();g.roundRect(tx-110,ty-130,220,260,24);g.stroke()}
        const spd=Math.min(1,Math.max(Math.abs(om)/1.6,amp/1.45));g.fillStyle='rgba(0,0,0,.45)';g.fillRect(W/2-250,64,500,80);label(g,'VELOCITAT',W/2,68,20,'#fff');
        g.fillStyle='rgba(255,255,255,.25)';g.fillRect(W/2-220,96,440,28);g.fillStyle=spd>.7?'#ff5a5f':spd>.4?'#ffd166':'#2ec4b6';g.fillRect(W/2-220,96,440*spd,28);
        label(g,Math.max(0,Math.ceil(PUMP-el))+' s · prem SALTA quan vulguis',W/2,150,22,'#fff');
        if(Math.abs(om)>1.1){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;for(let k=1;k<6;k++){const [ex2,ey2]=swingPos(th-om*.05*k);g.beginPath();g.arc(sx(ex2),sy(ey2)+40,30-k*4,0,7);g.stroke()}}}
      else{/* estela de colors i ratlles de velocitat mentre vola */
        trail.forEach(([tx,ty,tt])=>{const a=1-(now-tt)/600;if(a<=0)return;g.globalAlpha=a*.8;g.fillStyle=p.color||'#ffd166';g.beginPath();g.arc(sx(tx),sy(ty)-30,10*a+3,0,7);g.fill()});g.globalAlpha=1;
        while(trail.length&&now-trail[0][2]>600)trail.shift();
        if(state==='fly'){g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=3;for(let k=0;k<14;k++){const yy=(k*47+now*.0)%H,xx=((k*131-now*1.6)%W+W)%W;g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+60,yy);g.stroke()}
          label(g,x.toFixed(1).replace('.',',')+' m',W/2,90,54,'#ffd166')}
        g.save();g.translate(sx(x),sy(y));if(state==='fly')g.rotate(jt*7);walker(g,p,0,state==='fly'?50:0,100,now,false,1);g.restore();
        if(landFx){const a=(now-landFx.t)/1000;g.fillStyle='rgba(217,183,122,'+Math.max(0,1-a)+')';landFx.parts.forEach(q=>{g.beginPath();g.arc(sx(x)+Math.cos(q.a)*q.v*a*40,GY-Math.sin(q.a)*q.v*a*30+a*a*60,6,0,7);g.fill()});
          label(g,landFx.d.toFixed(1).replace('.',',')+' m!',W/2,80,Math.min(90,40+a*120),'#ffd166');if(landFx.rec&&res.size>1)label(g,'🏆 NOU RÈCORD!',W/2,170,40,'#ff5a5f')}}
      label(g,'Torn de '+p.name,W/2,20,40,'#fff');
      if(state==='land'){const tl=performance.now();while(performance.now()-tl<2200){bg();walker(g,p,sx(x),GY,100,performance.now(),false,1);label(g,landFx.d.toFixed(1).replace('.',',')+' m!',W/2,80,90,'#ffd166');if(landFx.rec&&res.size>1)label(g,'🏆 NOU RÈCORD!',W/2,170,40,'#ff5a5f');label(g,'Torn de '+p.name,W/2,20,40,'#fff');await nextFrame()}break}
      await nextFrame()}
    stop();
  }
  const ranked=rankBy(list,p=>res.get(p)||0);ranked.forEach(p=>p.mgLabel=(res.get(p)||0).toFixed(1)+' m');return ranked;
}

/* =============== MAPA D'EUROPA =============== */
const MAPV={L0:-180,A1:80,K:4,W:1440,H:552,img:'world.svg'};
/* ciutats de tot el món per dificultat: a cada partida, una fàcil, una mitjana i una difícil */
const CITY_E=[['Barcelona',41.39,2.17],['Madrid',40.42,-3.70],['París',48.86,2.35],['Londres',51.51,-0.13],['Roma',41.90,12.50],['Nova York',40.71,-74.01],['Tòquio',35.68,139.69],['Sydney',-33.87,151.21],['Rio de Janeiro',-22.91,-43.17],['El Caire',30.04,31.24],['Moscou',55.76,37.62],['Los Angeles',34.05,-118.24]];
const CITY_M=[['Berlín',52.52,13.40],['Lisboa',38.72,-9.14],['Atenes',37.98,23.73],['Istanbul',41.01,28.98],['Dubai',25.20,55.27],['Pequín',39.90,116.41],['Bangkok',13.76,100.50],['Ciutat de Mèxic',19.43,-99.13],['Buenos Aires',-34.60,-58.38],['Toronto',43.65,-79.38],['Ciutat del Cap',-33.92,18.42],['Nova Delhi',28.61,77.21],['Seül',37.57,126.98],['Marràqueix',31.63,-7.99],['San Francisco',37.77,-122.42],['Reykjavík',64.15,-21.94],['Miami',25.76,-80.19]];
const CITY_H=[['Nairobi',-1.29,36.82],['Lima',-12.05,-77.04],['Santiago de Xile',-33.45,-70.67],['Jakarta',-6.21,106.85],['Singapur',1.35,103.82],['Manila',14.60,120.98],['Hanoi',21.03,105.85],['Teheran',35.69,51.39],['Lagos',6.52,3.38],['Anchorage',61.22,-149.90],['Auckland',-36.85,174.76],['Bogotà',4.71,-74.07],['Ulan Bator',47.89,106.91],['Addis Abeba',9.03,38.74],['L\'Havana',23.11,-82.37],['Perth',-31.95,115.86],['Karachi',24.86,67.01]];
const geo2n=(lat,lon)=>[((lon-MAPV.L0)*MAPV.K)/MAPV.W,((MAPV.A1-lat)*MAPV.K)/MAPV.H];
const n2geo=(x,y)=>[MAPV.A1-y*MAPV.H/MAPV.K,x*MAPV.W/MAPV.K+MAPV.L0];
const hav=(a,b,c,d)=>{const R=6371,t=Math.PI/180,dl=(c-a)*t,dn=(d-b)*t,h=Math.sin(dl/2)**2+Math.cos(a*t)*Math.cos(c*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
async function mapa(list){
  const pts=new Map(list.map(p=>[p,0])),cs=[...fresh('wcityE',CITY_E,1),...fresh('wcityM',CITY_M,1),...fresh('wcityH',CITY_H,1)],LV=['Fàcil','Mitjana','Difícil'];let n=0;
  for(const [name,lat,lon] of cs){
    n++;info('Ciutat '+n+' de '+cs.length+' · marqueu-la al mapa del mòbil (feu zoom amb dos dits)');foot(list,null,p=>pts.get(p)+' pts');
    const mapBox=(inner,id)=>`<div style="position:relative;width:min(100%,calc((100vh - 230px)*${MAPV.W/MAPV.H}));aspect-ratio:${MAPV.W}/${MAPV.H};border-radius:22px;overflow:hidden;border:5px solid #fff;box-shadow:0 10px 0 rgba(0,0,0,.25)"><div id="${id||'mapIn'}" style="position:absolute;inset:0;transform-origin:0 0;transition:transform 1.4s cubic-bezier(.3,.7,.3,1)"><img src="${MAPV.img}" alt="" style="width:100%;height:100%;display:block">${inner||''}</div></div>`;
    body(`<div style="display:grid;gap:12px;justify-items:center;width:100%"><div class="big" style="font-size:44px"><small style="font-size:24px;opacity:.85">${LV[n-1]} · </small>On és <span style="color:#ffd166">${esc(name)}</span>?</div>${mapBox()}</div>`);
    const ans=new Map();
    mgAll(list,{g:'map',city:name,secs:25});
    listen((p,d)=>{if(d.a==='map'&&Array.isArray(d.v)&&!ans.has(p)){const x=clamp(+d.v[0],0,1),y=clamp(+d.v[1],0,1);ans.set(p,[x,y]);mg(p,{g:'msg',msg:'Marcat! Mira la tele'});foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')}});
    const [tx,ty]=geo2n(lat,lon);
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p)){const e=()=>(Math.random()+Math.random()-1)*.06;ans.set(p,[clamp(tx+e(),0,1),clamp(ty+e()*2,0,1)]);foot(list,q=>ans.has(q)?'ok':'',q=>pts.get(q)+' pts')}},4000+Math.random()*12000));
    await timerBar(25000,()=>ans.size>=list.length);stop();
    const rows=list.map(p=>{const a=ans.get(p);if(!a)return{p,km:null,s:0};const [la,lo]=n2geo(a[0],a[1]);const km=Math.round(hav(lat,lon,la,lo));const s2=Math.max(0,Math.round(100*(1-km/2500)));pts.set(p,pts.get(p)+s2);return{p,a,km,s:s2}}).sort((x,y)=>(x.km==null?1e9:x.km)-(y.km==null?1e9:y.km));
    X.sfx('good');mgAll(list,{g:'msg',msg:name+': mira la tele!'});
    const pins=rows.filter(r=>r.a).map(r=>`<svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none" viewBox="0 0 1000 1000" preserveAspectRatio="none"><line x1="${tx*1000}" y1="${ty*1000}" x2="${r.a[0]*1000}" y2="${r.a[1]*1000}" stroke="${r.p.color||'#fff'}" stroke-width="3" stroke-dasharray="8 6" vector-effect="non-scaling-stroke"/></svg><div class="mpin" style="position:absolute;left:${r.a[0]*100}%;top:${r.a[1]*100}%;transform:translate(-50%,-50%);display:grid;justify-items:center">${headHTML(r.p,30)}<b style="font:800 11px Nunito;background:rgba(0,0,0,.65);padding:1px 6px;border-radius:8px;white-space:nowrap">${r.km} km</b></div>`).join('');
    body(`<div style="display:grid;gap:10px;justify-items:center;width:100%"><div class="big" style="font-size:38px">${esc(name)} · guanya ${rows[0].km!=null?esc(rows[0].p.name):'ningú'}</div>${mapBox(pins+`<div class="mpin" style="position:absolute;left:${tx*100}%;top:${ty*100}%;transform:translate(-50%,-50%);width:14px;height:14px;border-radius:50%;background:#ff1f2d;border:2px solid #fff;box-shadow:0 0 0 2px #1f2d3d,0 0 12px #ff1f2d"></div>`)}</div>`);
    foot(list,null,p=>{const r=rows.find(x=>x.p===p);return(r.km==null?'—':r.km+' km · +'+r.s)+' · '+pts.get(p)+' pts'});
    /* zoom a la zona de la ciutat i les marques */
    {const xs=[tx,...rows.filter(r=>r.a).map(r=>r.a[0])],ys=[ty,...rows.filter(r=>r.a).map(r=>r.a[1])];
     let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);const pad=.015;x0-=pad;x1+=pad;y0-=pad*2.6;y1+=pad*2.6; /* si tothom ha quedat a prop, molt més zoom */
     const z=Math.max(1,Math.min(16,1/Math.max(x1-x0,(y1-y0)*MAPV.H/MAPV.W)));const cx=(x0+x1)/2,cy=(y0+y1)/2;
     await sleep(900);const el=$('#mapIn');if(el){const ox=clamp(.5-cx*z,1-z,0),oy=clamp(.5-cy*z,1-z,0);el.style.transform=`translate(${ox*100}%,${oy*100}%) scale(${z})`;el.querySelectorAll('.mpin').forEach(m=>{m.style.transform=`translate(-50%,-50%) scale(${1/z*1.6})`});el.querySelectorAll('line').forEach(l=>{l.setAttribute('stroke-width',3/z*1.4);l.setAttribute('stroke-dasharray',`${8/z} ${6/z}`)})}}
    await sleep(6200);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* ======================================================================
   JOCS ANIMATS: penalts, bolos, salta amunt
   ====================================================================== */
const anim2=(ms,fn)=>new Promise(async(res,rej)=>{const t0=performance.now();try{while(true){const k=Math.min(1,(performance.now()-t0)/ms);fn(k);if(k>=1)break;await nextFrame()}res()}catch(e){rej(e)}});
/* =============== PENALTS =============== */
let _stadBG=null;
function stadiumBG(W,H){if(_stadBG)return _stadBG;const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const sk=g.createLinearGradient(0,0,0,40);sk.addColorStop(0,'#0c1530');sk.addColorStop(1,'#1c2c58');g.fillStyle=sk;g.fillRect(0,0,W,40);
  /* graderia amb públic */
  const st=g.createLinearGradient(0,30,0,120);st.addColorStop(0,'#2b3557');st.addColorStop(1,'#3d4a75');g.fillStyle=st;g.fillRect(0,30,W,90);
  const cols=['#ff5a5f','#ffd166','#ffffff','#3a86ff','#2ec4b6','#f77f00','#7b61ff','#f3b286','#8a5a2b'];
  for(let r=0;r<5;r++)for(let x=(r%2)*7;x<W;x+=14){g.fillStyle=cols[(x*7+r*13)%cols.length];g.beginPath();g.arc(x,40+r*16,5,0,7);g.fill();g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-5,45+r*16,10,6)}
  /* tanques de publicitat */
  ['SAMBA','PARTY','GOL!','INEFC','SAMBA','PARTY'].forEach((t,i)=>{const x=i*W/6;g.fillStyle=i%2?'#ff5a5f':'#3a86ff';g.fillRect(x,120,W/6-4,26);g.fillStyle='#fff';g.font="bold 18px 'Lilita One',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+W/12,134)});
  /* gespa amb franges i llum dels focus */
  for(let i=0;i<10;i++){g.fillStyle=i%2?'#3cae55':'#34a04c';g.fillRect(0,146+i*52,W,52)}
  [[0,'rgba(255,255,230,.14)'],[W,'rgba(255,255,230,.14)']].forEach(([x,c2])=>{const lg=g.createRadialGradient(x,0,10,x,0,W*.7);lg.addColorStop(0,c2);lg.addColorStop(1,'rgba(255,255,230,0)');g.fillStyle=lg;g.fillRect(0,0,W,H)});
  [40,W-40].forEach(x=>{g.fillStyle='#cfd6e6';g.fillRect(x-3,0,6,30);g.fillStyle='#fffbe0';g.fillRect(x-22,0,44,12)});
  const vg=g.createRadialGradient(W/2,H*.55,H*.3,W/2,H*.55,H);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.35)');g.fillStyle=vg;g.fillRect(0,0,W,H);
  return _stadBG=c}
async function penalts(list){
  const kicks=list.length<=2?5:list.length<=3?3:list.length<=5?2:1,goals=new Map(list.map(p=>[p,0])),saves=new Map(list.map(p=>[p,0]));
  const W=1100,H=640,plan=[];for(let r=0;r<kicks;r++)list.forEach((p,i)=>plan.push([p,list[(i+1+(r%Math.max(1,list.length-1)))%list.length]]));
  const GX=W/2,GY=150,GW=520,GH=200;
  let n=0;
  for(const [sh,kp] of plan){
    n++;info('Penal '+n+' de '+plan.length+' · '+sh.name+' xuta, '+kp.name+' para');foot(list,p=>p===sh?'ok':p===kp?'bad':'',p=>'⚽'+goals.get(p)+' 🧤'+saves.get(p));
    const g=canvasBody(W,H);let ball={x:GX,y:H-110,s:1},keeper={x:GX,dive:0,dir:0},shooter={x:GX-90,y:H-40,run:0},net=0,txt='',conf=[];
    const draw=()=>{const t=performance.now();
      g.drawImage(stadiumBG(W,H),0,0);
      /* afició que es mou */
      for(let i=0;i<60;i++){const x=(i*97)%W,y=40+(i*53)%70;g.fillStyle=['#ff5a5f','#ffd166','#fff','#3a86ff'][i%4];g.fillRect(x,y-Math.max(0,Math.sin(t/150+i))*6-(net?Math.abs(Math.sin(t/90+i))*8:0),5,9)}
      g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(GX-GW*.75,GY+GH,GW*1.5,120);g.beginPath();g.arc(GX,H-110,4,0,7);g.stroke();
      /* xarxa */
      g.save();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.5;const nb=net*Math.sin(t/40)*6;for(let i=0;i<=26;i++){g.beginPath();g.moveTo(GX-GW/2+i*GW/26,GY);g.lineTo(GX-GW/2+i*GW/26+nb,GY+GH);g.stroke()}for(let j=0;j<=10;j++){g.beginPath();g.moveTo(GX-GW/2,GY+j*GH/10);g.lineTo(GX+GW/2,GY+j*GH/10+nb*.3);g.stroke()}g.restore();
      g.fillStyle='#fff';g.fillRect(GX-GW/2-8,GY-8,8,GH+8);g.fillRect(GX+GW/2,GY-8,8,GH+8);g.fillRect(GX-GW/2-8,GY-8,GW+16,8);
      /* porter */
      g.save();g.translate(keeper.x,GY+GH-4);g.rotate(keeper.dir*keeper.dive*1.25);walker(g,kp,0,0,150,t,keeper.dive>0&&keeper.dive<1,keeper.dir>=0?1:-1);
      g.fillStyle='#ffd166';[[-1],[1]].forEach(([s])=>{g.beginPath();g.arc(s*40*(1+keeper.dive*.3),-62-keeper.dive*20,11,0,7);g.fill()});g.restore();
      /* pilota */
      const br=16*ball.s;g.save();g.translate(ball.x,ball.y);g.rotate(t/100*(ball.s<1?1:0));g.fillStyle='#fff';g.beginPath();g.arc(0,0,br,0,7);g.fill();g.strokeStyle='#1f2d3d';g.lineWidth=2;g.stroke();g.fillStyle='#1f2d3d';for(let i=0;i<5;i++){const a=i/5*Math.PI*2;g.beginPath();g.arc(Math.cos(a)*br*.55,Math.sin(a)*br*.55,br*.2,0,7);g.fill()}g.restore();
      /* xutador d'esquena */
      walker(g,sh,shooter.x,shooter.y,200,t,shooter.run>0&&shooter.run<1,1);
      conf.forEach(c=>{c.x+=c.vx;c.y+=c.vy;c.vy+=.25;g.fillStyle=c.c;g.fillRect(c.x,c.y,8,12)});
      if(txt)label(g,txt,GX,H*.42,80,txt.startsWith('GO')?'#ffd166':'#fff');
    };
    draw();
    const ch=new Map();
    mg(sh,{g:'pen',role:'shoot',vs:kp.name});mg(kp,{g:'pen',role:'keep',vs:sh.name});
    list.filter(p=>p!==sh&&p!==kp).forEach(p=>mg(p,{g:'msg',msg:'Mira la tele: '+sh.name+' xuta contra '+kp.name}));
    listen((p,d)=>{if(d.a==='pen'&&(p===sh||p===kp)&&!ch.has(p)){ch.set(p,+d.v);mg(p,{g:'msg',msg:'Fet! Mira la tele'})}});
    [sh,kp].forEach(p=>{if(p.bot)setTimeout(()=>{if(!ch.has(p))ch.set(p,p===sh?Math.floor(Math.random()*9):Math.floor(Math.random()*3))},900+Math.random()*2500)});
    const tw=performance.now();while(performance.now()-tw<7000&&ch.size<2){draw();const left=Math.ceil((7000-(performance.now()-tw))/1000);label(g,left+' s',W-60,H-60,40,left<=3?'#ff5a5f':'#fff');await nextFrame()}
    stop();
    const zone=ch.has(sh)?ch.get(sh):Math.floor(Math.random()*9),kc=ch.has(kp)?ch.get(kp):1;const col=zone%3,row=Math.floor(zone/3);
    const tx=GX+(col-1)*GW*.36,ty=GY+30+row*GH*.33;const saved=col===kc;
    /* carrera i xut */
    await anim2(700,k=>{shooter.run=k;shooter.x=GX-90+k*70;shooter.y=H-40-k*30;draw()});X.sfx('hop');
    const kx=GX+(kc-1)*GW*.36;
    await anim2(650,k=>{const e=1-(1-k)*(1-k);ball.x=GX+(tx-GX)*e;ball.y=(H-110)+(ty-(H-110))*e-Math.sin(k*Math.PI)*60;ball.s=1-.45*e;
      keeper.dive=Math.min(1,k*1.5);keeper.dir=kc-1;keeper.x=GX+(kx-GX)*Math.min(1,k*1.5);draw()});
    if(saved){saves.set(kp,saves.get(kp)+1);X.sfx('bad');txt='PARADA!';await anim2(600,k=>{ball.x=tx+(tx>GX?1:-1)*k*220;ball.y=ty+k*k*260;draw()})}
    else{goals.set(sh,goals.get(sh)+1);X.sfx('fanfare');txt='GOOOL!';net=1;for(let i=0;i<60;i++)conf.push({x:GX+(Math.random()-.5)*300,y:GY,vx:(Math.random()-.5)*8,vy:-Math.random()*8,c:['#ff5a5f','#ffd166','#2ec4b6','#fff'][i%4]})}
    const te=performance.now();while(performance.now()-te<1600){draw();await nextFrame()}
    foot(list,null,p=>'⚽'+goals.get(p)+' 🧤'+saves.get(p));
  }
  const ranked=rankBy(list,p=>goals.get(p)*1.01+saves.get(p));ranked.forEach(p=>p.mgLabel='⚽'+goals.get(p)+' 🧤'+saves.get(p));
  await table(ranked.map(p=>({p,txt:goals.get(p)+' gols · '+saves.get(p)+' parades'})),'Penals',3400);
  return ranked;
}

/* =============== BOLOS HUMANS =============== */
async function bolos(list){
  const W=1100,H=660,score=new Map(list.map(p=>[p,0]));
  const LANE=18,PR=.075,BR=.16,HW=.62;let alleyBG=null;
  const proj=(x,z)=>{const s=1/(1+z/11),s0=1/(1+LANE/11);const y=H-30-(1-(s-s0)/(1-s0))*(H-150);return{x:W/2+x*360*s,y,s}};
  const pinsInit=()=>{const P=[];let k=0;for(let r=0;r<4;r++)for(let i=0;i<=r;i++)P.push({x:(i-r/2)*.3,z:16+r*.26,vx:0,vz:0,ox:(i-r/2)*.3,oz:16+r*.26,down:false,rot:0});return P};
  for(const p of list){
    let pins=pinsInit(),standing=10,frame=[];
    for(let th=0;th<2&&standing>0;th++){
      info(p.name+' · tirada '+(th+1)+' de 2 · bitlles dretes: '+standing);foot(list,q=>q===p?'ok':'',q=>score.get(q)+' pts');
      const g=canvasBody(W,H);let ball={x:0,z:0,vx:0,vz:0,rot:0,on:false,gut:0},txt='',aimShow=null,aimBar=0,powBar=null,aimFix=false,powFix=false;
      const draw=()=>{const t=performance.now();
        if(!alleyBG){alleyBG=document.createElement('canvas');alleyBG.width=W;alleyBG.height=H;const a2=alleyBG.getContext('2d');
          const bw=a2.createLinearGradient(0,0,0,H);bw.addColorStop(0,'#1b1438');bw.addColorStop(.35,'#2b1f55');bw.addColorStop(1,'#0e0a1e');a2.fillStyle=bw;a2.fillRect(0,0,W,H);
          /* pistes veïnes */
          for(const off of[-3.3,-1.65,1.65,3.3]){const q=(x,z)=>proj(x+off,z),A=q(-HW,0),B=q(HW,0),C=q(HW,LANE+1.5),D=q(-HW,LANE+1.5);const wd=a2.createLinearGradient(0,A.y,0,D.y);wd.addColorStop(0,'#a67a4a');wd.addColorStop(1,'#6e4f30');a2.fillStyle=wd;a2.beginPath();a2.moveTo(A.x,A.y);a2.lineTo(B.x,B.y);a2.lineTo(C.x,C.y);a2.lineTo(D.x,D.y);a2.fill()}
          /* paret del fons amb neó */
          const top=proj(0,LANE+1.5).y;a2.fillStyle='#120c26';a2.fillRect(0,0,W,top-6);
          a2.save();a2.shadowColor='#ff4fd8';a2.shadowBlur=24;a2.strokeStyle='#ff9ff0';a2.lineWidth=4;a2.font="bold 64px 'Lilita One',sans-serif";a2.textAlign='center';a2.textBaseline='middle';a2.strokeText('BOLERA SAMBA',W/2,top*.42);
          a2.shadowColor='#4fd8ff';a2.strokeStyle='#9feaff';a2.lineWidth=3;a2.beginPath();a2.arc(W*.16,top*.45,top*.22,0,7);a2.stroke();a2.beginPath();a2.arc(W*.84,top*.45,top*.22,0,7);a2.stroke();a2.restore();
          for(let i=0;i<9;i++){const lx=W*(i+.5)/9;const lg=a2.createRadialGradient(lx,top,0,lx,top,90);lg.addColorStop(0,'rgba(255,240,200,.35)');lg.addColorStop(1,'rgba(255,240,200,0)');a2.fillStyle=lg;a2.fillRect(lx-90,top-90,180,180)}}
        g.drawImage(alleyBG,0,0);
        /* carril */
        const a=proj(-HW-.18,0),b=proj(HW+.18,0),c=proj(HW+.18,LANE+1.5),d=proj(-HW-.18,LANE+1.5);
        g.fillStyle='#3a3f4a';g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(c.x,c.y);g.lineTo(d.x,d.y);g.fill();
        const e=proj(-HW,0),f=proj(HW,0),h=proj(HW,LANE+1.5),i2=proj(-HW,LANE+1.5);
        const wood=g.createLinearGradient(0,e.y,0,i2.y);wood.addColorStop(0,'#e7b87a');wood.addColorStop(1,'#c99556');g.fillStyle=wood;g.beginPath();g.moveTo(e.x,e.y);g.lineTo(f.x,f.y);g.lineTo(h.x,h.y);g.lineTo(i2.x,i2.y);g.fill();
        g.strokeStyle='rgba(120,70,30,.25)';g.lineWidth=1;for(let k=1;k<12;k++){const u=-HW+k*2*HW/12,p1=proj(u,0),p2=proj(u,LANE+1.5);g.beginPath();g.moveTo(p1.x,p1.y);g.lineTo(p2.x,p2.y);g.stroke()}
        [4,5,6].forEach(z=>[-.3,0,.3].forEach(x=>{const q=proj(x,z);g.fillStyle='#8a4b1f';g.beginPath();g.moveTo(q.x,q.y-8*q.s);g.lineTo(q.x+6*q.s,q.y+4*q.s);g.lineTo(q.x-6*q.s,q.y+4*q.s);g.fill()}));
        if(aimShow!=null){const p1=proj(aimShow*HW*.85,0),p2=proj(aimShow*HW*.85,15);g.strokeStyle='rgba(255,209,102,.8)';g.setLineDash([10,10]);g.lineWidth=3;g.beginPath();g.moveTo(p1.x,p1.y);g.lineTo(p2.x,p2.y);g.stroke();g.setLineDash([])}
        /* bitlles (de lluny a prop) */
        const objs=pins.map(q=>({z:q.z,f:()=>{const s=proj(q.x,q.z);const hh=125*s.s,ww=38*s.s;g.save();g.translate(s.x,s.y);if(q.down)g.rotate(q.rot);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(0,0,ww*.8,ww*.3,0,0,7);g.fill();
          g.fillStyle='#fff';g.beginPath();g.ellipse(0,-hh*.3,ww*.62,hh*.32,0,0,7);g.fill();g.beginPath();g.ellipse(0,-hh*.78,ww*.36,hh*.2,0,0,7);g.fill();g.fillRect(-ww*.22,-hh*.7,ww*.44,hh*.3);g.fillStyle='#e63946';g.fillRect(-ww*.28,-hh*.66,ww*.56,hh*.06);g.restore()}}));
        if(ball.on)objs.push({z:ball.z,f:()=>{const s=proj(ball.x,ball.z),r=BR*360*s.s;g.save();g.translate(s.x,s.y-r);g.rotate(ball.rot);const im=headImg(p);g.fillStyle=p.color||'#ff5a5f';g.beginPath();g.arc(0,0,r,0,7);g.fill();if(im&&im.complete&&im.naturalWidth){g.save();g.beginPath();g.arc(0,0,r*.95,0,7);g.clip();const hh=r*2.1,ww=hh*im.naturalWidth/im.naturalHeight;g.drawImage(im,-ww/2,-hh*.52,ww,hh);g.restore()}g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.restore()}});
        objs.sort((u,v)=>v.z-u.z).forEach(o=>o.f());
        if(!ball.on){walker(g,p,W/2+(aimShow||0)*HW*.85*360,H-20,150,t,false,1)}
        label(g,p.name+(frame.length?' · '+frame.join(' / '):''),W-190,H-60,26);
        /* barres de direcció i força, com al mòbil */
        {const bx=24,by=H-130,bw=250;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(bx-12,by-34,bw+24,124);
          g.font='800 16px Nunito';g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=aimFix?'#ffd166':'#fff';g.fillText('DIRECCIÓ'+(aimFix?' ✔':''),bx,by-12);
          g.fillStyle='#3a3f4a';g.fillRect(bx,by,bw,26);g.fillStyle='#e7b87a';g.fillRect(bx+bw*.06,by,bw*.88,26);
          const ax=bx+bw*(.5+aimBar*.44);g.fillStyle=aimFix?'#ffd166':'#1f2d3d';g.beginPath();g.moveTo(ax,by-4);g.lineTo(ax-9,by+30);g.lineTo(ax+9,by+30);g.fill();
          g.fillStyle=powFix?'#ffd166':'#fff';g.fillText('FORÇA'+(powFix?' ✔':''),bx,by+52);
          const pg=g.createLinearGradient(bx,0,bx+bw,0);pg.addColorStop(0,'#2ec4b6');pg.addColorStop(.5,'#ffd166');pg.addColorStop(1,'#ff5a5f');g.fillStyle=pg;g.fillRect(bx,by+60,bw,20);
          if(powBar!=null){g.fillStyle=powFix?'#fff':'#1f2d3d';g.fillRect(bx+bw*powBar-4,by+55,8,30)}}
        if(txt)label(g,txt,W/2,H*.35,84,'#ffd166');
      };
      mg(p,{g:'bowl'});list.filter(q=>q!==p).forEach(q=>mg(q,{g:'msg',msg:'Mira la tele: tira '+p.name}));
      let shot=null;listen((q,d)=>{if(q!==p)return;if(d.a==='bowl'&&Array.isArray(d.v)&&!shot){shot=[clamp(+d.v[0],-1,1),clamp(+d.v[1],0,1)];aimBar=shot[0];powBar=shot[1];aimFix=powFix=true}if(d.a==='baim'&&!aimFix){aimShow=aimBar=clamp(+d.v,-1,1)}if(d.a==='bpow'&&!powFix){aimFix=true;powBar=clamp(+d.v,0,1)}});
      if(p.bot){const bt0=performance.now(),A=(Math.random()-.5)*.6,P=.55+Math.random()*.45;const bi=setInterval(()=>{if(shot){clearInterval(bi);return}const t=(performance.now()-bt0)/1000;if(t<1.6){aimShow=aimBar=Math.sin(t*5)*.95}else if(t<1.7){aimShow=aimBar=A;aimFix=true}else{powBar=(Math.sin((t-1.7)*8-Math.PI/2)+1)/2}if(t>3){shot=[A,P];powBar=P;powFix=true;clearInterval(bi)}},60)}
      const tw=performance.now();while(!shot&&performance.now()-tw<15000){draw();await nextFrame()}
      stop();if(!shot)shot=[0,.5];
      /* llançament */
      const [aim,pw]=shot;const good=pw>.78&&Math.abs(aim)<.12,chain=good?.9:.5; /* només un tir pel mig i fort escampa bé les bitlles (ple) */ball={x:aim*HW*.85,z:0,vx:0,vz:7+pw*11,rot:0,on:true,gut:0};const tgt=(Math.random()-.5)*.25*(1-pw*.5);ball.vx=(tgt-ball.x)*.0+(Math.random()-.5)*.12;
      aimShow=null;X.sfx('whoosh');
      let last=performance.now(),t0=last;
      while(performance.now()-t0<6500){const now=performance.now(),dt=Math.min(.03,(now-last)/1000);last=now;
        for(let sub=0;sub<3;sub++){const h=dt/3;
          if(ball.z<LANE+2){ball.x+=ball.vx*h;ball.z+=ball.vz*h;ball.rot+=ball.vz*h*2;if(!ball.gut&&Math.abs(ball.x)>HW){ball.gut=1;ball.x=Math.sign(ball.x)*(HW+.1);ball.vx=0;X.sfx('bad')}}
          if(!ball.gut)pins.forEach(q=>{const dx=q.x-ball.x,dz=q.z-ball.z,d=Math.hypot(dx,dz);if(d<BR+PR&&d>0){const nx=dx/d,nz=dz/d,rv=(ball.vx-q.vx)*nx+(ball.vz-q.vz)*nz;if(rv>0){q.vx+=nx*rv*(good?1.6:1.15);q.vz+=nz*rv*(good?1.6:1.15);ball.vx-=nx*rv*.15;ball.vz-=nz*rv*.15;X.sfx('hop')}q.x+=nx*(BR+PR-d);q.z+=nz*(BR+PR-d)}});
          for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){const A=pins[i],B=pins[j],dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz);if(d<PR*2&&d>0){const nx=dx/d,nz=dz/d,rv=(A.vx-B.vx)*nx+(A.vz-B.vz)*nz;if(rv>0){A.vx-=nx*rv*chain;A.vz-=nz*rv*chain;B.vx+=nx*rv*chain;B.vz+=nz*rv*chain}const o=(PR*2-d)/2;A.x-=nx*o;A.z-=nz*o;B.x+=nx*o;B.z+=nz*o}}
          pins.forEach(q=>{q.x+=q.vx*h;q.z+=q.vz*h;q.vx*=Math.pow(.25,h);q.vz*=Math.pow(.25,h);if(!q.down&&Math.hypot(q.x-q.ox,q.z-q.oz)>.07){q.down=true;q.rot=(Math.random()<.5?-1:1)*(1.2+Math.random()*.4)}})}
        draw();if(ball.z>LANE+1.5&&pins.every(q=>Math.hypot(q.vx,q.vz)<.05))break;await nextFrame()}
      const nowDown=pins.filter(q=>q.down).length,hit=nowDown;standing=pins.length-nowDown;frame.push(hit);
      let bonus=0;if(th===0&&standing===0){txt='STRIKE!';bonus=10;X.sfx('fanfare')}else if(th===1&&standing===0){txt='SPARE!';bonus=5;X.sfx('fanfare')}else{txt=hit+(hit===1?' bitlla':' bitlles');X.sfx(hit?'good':'bad')}
      score.set(p,score.get(p)+hit+bonus);
      const te=performance.now();while(performance.now()-te<1700){draw();await nextFrame()}
      pins=pins.filter(q=>!q.down);
    }
    foot(list,null,q=>score.get(q)+' pts');
  }
  const ranked=rankBy(list,p=>score.get(p));ranked.forEach(p=>p.mgLabel=score.get(p)+' pts');
  await table(ranked.map(p=>({p,txt:score.get(p)+' punts'})),'Bolos humans',3400);
  return ranked;
}

/* =============== SALTA AMUNT =============== */
async function salta(list){
  const secs=30,seed=Math.floor(Math.random()*1e9),CW=300,GRAV=1500,JUMP=820,SPRING=1450;
  /* plataformes iguals per a tothom */
  const R=rng(seed),plats=[{y:20,x:CW/2,w:110,t:'n'}];let y=20;
  /* camí sempre possible: les plataformes bones mai estan a més de 175 (el salt arriba a ~220).
     Les marrons que es trenquen són trampes de més, mai les úniques per pujar */
  while(y<30000){const hard=Math.min(1,y/9000),gap=70+R()*(40+hard*65);
    if(R()<.08+hard*.12){plats.push({y:y+gap*.5,x:40+R()*(CW-80),w:70,t:'b',spring:false,ph:0})}
    y+=gap;const t=R()<.1+hard*.1?'m':'n';plats.push({y,x:40+R()*(CW-80),w:80-hard*15,t,spring:R()<.09,ph:R()*6})}
  plats.sort((a,b)=>a.y-b.y);
  const st=new Map(list.map(p=>[p,{x:CW/2,y:40,vy:0,vx:0,inp:0,best:0,cam:0,lastP:0,fall:0,face:1,sq:0,broken:new Set()}]));
  info('Salteu tan amunt com pugueu en '+secs+' segons!');foot(list,null,null);
  mgAll(list,{g:'tilt',wheel:1,title:'Salta amunt!',sub:'Inclina el mòbil a esquerra i dreta. El salt és automàtic'});
  listen((p,d)=>{if(d.a==='tilt'&&st.has(p))st.get(p).inp=clamp(+d.v||0,-1,1)});
  const N=list.length,W=1100,H=660,colW=Math.min(300,(W-20)/N),sc=colW/CW;
  const g=canvasBody(W,H);
  const platX=(pl,t)=>pl.t==='m'?pl.x+Math.sin(t/900+pl.ph)*60:pl.x;
  const drawCol=(p,ci,t)=>{const s2=st.get(p),x0=10+ci*colW+(W-20-N*colW)/2;g.save();g.beginPath();g.rect(x0,0,colW-6,H);g.clip();
    const hh=s2.cam/6000,sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,`hsl(${210-hh*30},${70-hh*30}%,${Math.max(8,62-hh*45)}%)`);sky.addColorStop(1,`hsl(${200-hh*20},70%,${Math.max(14,78-hh*40)}%)`);g.fillStyle=sky;g.fillRect(x0,0,colW,H);
    g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<5;i++){const cy=((i*157+s2.cam*.25)%(H+120))-60,cxx=x0+((i*97)%Math.max(40,colW-60))+30;g.beginPath();g.ellipse(cxx,cy,34,12,0,0,7);g.ellipse(cxx+20,cy-6,22,10,0,0,7);g.fill()}
    {const hy=H-30+s2.cam*.35;if(hy<H+60){g.fillStyle='#7fd35b';g.beginPath();g.moveTo(x0,H);for(let x=0;x<=colW;x+=20)g.lineTo(x0+x,hy-Math.abs(Math.sin(x*.03))*30);g.lineTo(x0+colW,H);g.fill()}}
    if(hh>.5){g.fillStyle='#fff';for(let i=0;i<30;i++){g.globalAlpha=Math.min(1,(hh-.5)*2)*.8;g.fillRect(x0+(i*61)%colW,(i*113+s2.cam*.05)%H,2,2)}g.globalAlpha=1}
    g.fillStyle='rgba(255,255,255,.7)';for(let i=0;i<4;i++){const cy=((i*230+s2.cam*.3)%(H+120))-60;g.beginPath();g.ellipse(x0+(i*97)%colW,H-cy,40*sc+20,14,0,0,7);g.fill()}
    const SY=wy=>H-60-(wy-s2.cam)*sc;
    plats.forEach((pl,pi)=>{const sy=SY(pl.y);if(sy<-20||sy>H+20)return;if(s2.broken.has(pi))return;const px=x0+platX(pl,t)*sc,pw=pl.w*sc;
      g.fillStyle=pl.t==='m'?'#3a86ff':pl.t==='b'?'#a0612c':'#7a4a24';g.beginPath();g.roundRect(px-pw/2,sy,pw,12,6);g.fill();
      if(pl.t==='n'){g.fillStyle='#4caf50';g.beginPath();g.roundRect(px-pw/2,sy-3,pw,7,4);g.fill()}
      if(pl.t==='b'){g.strokeStyle='#5e3d27';g.lineWidth=2;g.beginPath();g.moveTo(px-4,sy);g.lineTo(px+2,sy+12);g.stroke()}
      if(pl.spring){g.strokeStyle='#ff5a5f';g.lineWidth=3;g.beginPath();for(let k=0;k<5;k++){g.lineTo(px+(k%2?6:-6),sy-3-k*3)}g.stroke();g.fillStyle='#ff5a5f';g.fillRect(px-9,sy-18,18,4)}});
    const px=x0+s2.x*sc,py=SY(s2.y);g.save();g.translate(px,py);g.scale(1+s2.sq*.25,1-s2.sq*.3);walker(g,p,0,0,Math.max(46,80*sc),t,true,s2.face,s2.fall?.5:1);g.restore();
    g.fillStyle='rgba(0,0,0,.45)';g.fillRect(x0,0,colW-6,46);tok(g,p,x0+24,23,17);g.save();g.font=`800 ${Math.max(13,17*sc)}px Nunito`;g.fillStyle='#fff';g.textAlign='left';g.fillText(p.name,x0+46,18);g.fillStyle='#ffd166';g.fillText(Math.floor(s2.best/50)+' m',x0+46,38);g.restore();
    g.restore();g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x0+colW-6,0,6,H)};
  const step=(p,dt,t)=>{const s2=st.get(p);
    if(p.bot){const base=plats[s2.lastP].y;if(s2.tgt==null||plats[s2.tgt].y<=base){const i=plats.findIndex((pl,pi)=>pl.y>base+15&&pl.y<base+225&&!s2.broken.has(pi)&&pl.t!=='b');s2.tgt=i>=0?i:null}
      if(s2.tgt!=null){const dx=platX(plats[s2.tgt],t)-s2.x;s2.inp=clamp(dx/35,-1,1)*(s2.sk||(s2.sk=.75+Math.random()*.25))}}
    s2.vx+=(s2.inp*340-s2.vx)*Math.min(1,dt*14);s2.x+=s2.vx*dt;if(s2.x<0)s2.x+=CW;if(s2.x>CW)s2.x-=CW;if(Math.abs(s2.vx)>20)s2.face=s2.vx>0?1:-1;
    const py=s2.y;s2.vy-=GRAV*dt;s2.y+=s2.vy*dt;s2.sq=Math.max(0,s2.sq-dt*4);
    if(s2.vy<0)plats.forEach((pl,pi)=>{if(s2.broken.has(pi))return;if(py>=pl.y&&s2.y<=pl.y&&Math.abs(s2.x-platX(pl,t))<pl.w/2+10){
      if(pl.t==='b'){s2.broken.add(pi);X.sfx('crash');return}
      s2.y=pl.y;s2.vy=pl.spring?SPRING:JUMP;s2.sq=1;s2.lastP=pi;if(pl.spring)X.sfx('whoosh')}});
    s2.best=Math.max(s2.best,s2.y);s2.cam+=(Math.max(s2.cam,s2.y-H/sc*.45)-s2.cam)*Math.min(1,dt*6);
    if(s2.y<s2.cam-80){/* caiguda: tornes a l'última plataforma */const pl=plats[s2.lastP];s2.y=pl.y+30;s2.x=platX(pl,t);s2.vy=JUMP*.6;s2.cam=Math.min(s2.cam,s2.y-60);s2.fall=performance.now();X.sfx('bad')}
    if(s2.fall&&performance.now()-s2.fall>900)s2.fall=0};
  await cvCountdown(()=>{const t=performance.now();list.forEach((p,i)=>drawCol(p,i,t));return g});
  const T0=performance.now();let last=T0;
  while(performance.now()-T0<secs*1000){const now=performance.now();let rem=Math.min(.12,(now-last)/1000);last=now;while(rem>0){const dt=Math.min(.016,rem);rem-=dt;list.forEach(p=>step(p,dt,now))}list.forEach((p,i)=>drawCol(p,i,now));
    const left=Math.ceil(secs-(now-T0)/1000);label(g,left+' s',W/2,H-56,44,left<=5?'#ff5a5f':'#fff');await nextFrame()}
  stop();X.sfx('fanfare');mgAll(list,{g:'msg',msg:'Temps! Mira la tele'});
  const ranked=rankBy(list,p=>st.get(p).best);ranked.forEach(p=>p.mgLabel=Math.floor(st.get(p).best/50)+' m');
  await table(ranked.map(p=>({p,txt:Math.floor(st.get(p).best/50)+' metres'})),'Salta amunt',3400);
  return ranked;
}

/* =============== desempat amb dau =============== */
const PIPS={1:[[50,50]],2:[[28,28],[72,72]],3:[[28,28],[50,50],[72,72]],4:[[28,28],[72,28],[28,72],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],6:[[28,25],[72,25],[28,50],[72,50],[28,75],[72,75]]};
const dieSVG=(v,col)=>`<svg viewBox="0 0 100 100" style="width:100%;height:100%"><rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="${col||'#1f2d3d'}" stroke-width="6"/>${PIPS[v].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#1f2d3d"/>`).join('')}</svg>`;
async function tieBreak(ranked){
  const lab=p=>p.mgLabel;let i=0;const out=[];
  while(i<ranked.length){let j=i+1;while(j<ranked.length&&lab(ranked[j])&&lab(ranked[j])===lab(ranked[i])&&lab(ranked[i])!=='—')j++;
    let grp=ranked.slice(i,j);if(grp.length>1)grp=await dieOff(grp,i);out.push(...grp);i=j}
  return out;
}
async function rollAll(cur,pos,again){
  const val=new Map(),rolled=new Set();
  body(`<div style="display:grid;gap:22px;justify-items:center;width:100%"><div class="big" style="font-size:44px">${again?'Torneu a empatar! 🎲':'Empat! 🎲'}</div><div style="font:800 22px Nunito;opacity:.9;max-width:900px;text-align:center">${cur.map(p=>esc(p.name)).join(', ')}: heu empatat${pos===0?' al 1r lloc':''}. Tireu el dau des del mòbil: qui tregui més queda per davant.</div>
    <div style="display:flex;gap:30px;flex-wrap:wrap;justify-content:center">${cur.map(p=>`<div style="display:grid;justify-items:center;gap:8px">${headHTML(p,70)}<b style="font:400 24px 'Lilita One'">${esc(p.name)}</b><div id="die-${p.id}" style="width:110px;height:110px;transition:transform .15s;opacity:.5">${dieSVG(1,p.color)}</div></div>`).join('')}</div></div>`);
  X.sfx('ready');
  const roll=async p=>{if(rolled.has(p))return;rolled.add(p);mg(p,{g:'msg',msg:'Tirant... mira la tele!'});const el=()=>document.getElementById('die-'+p.id);const v=1+Math.floor(Math.random()*6);
    for(let k=0;k<12;k++){const e=el();if(e){e.style.opacity=1;e.innerHTML=dieSVG(1+Math.floor(Math.random()*6),p.color);e.style.transform=`rotate(${(Math.random()-.5)*60}deg) scale(1.1)`}X.sfx('tick');await sleep(70+k*12)}
    val.set(p,v);const e=el();if(e){e.innerHTML=dieSVG(v,p.color);e.style.transform='scale(1.15)'}X.sfx('good')};
  cur.forEach(p=>mg(p,{g:'die'}));
  listen((p,d)=>{if(d.a==='roll'&&cur.includes(p))roll(p)});
  cur.filter(p=>p.bot).forEach(p=>setTimeout(()=>roll(p),800+Math.random()*1200));
  const t0=Date.now();while(val.size<cur.length){if(Date.now()-t0>9000)cur.forEach(p=>roll(p));await sleep(150)}
  stop();await sleep(1400);return val;
}
async function dieOff(grp,pos,again){
  const val=await rollAll(grp,pos,again),vs=[...new Set(grp.map(p=>val.get(p)))].sort((a,b)=>b-a),out=[];
  for(const v of vs){const g2=grp.filter(p=>val.get(p)===v);
    if(g2.length===1){g2[0].mgLabel+=' · 🎲'+v;out.push(g2[0])}
    else out.push(...await dieOff(g2,pos+out.length,true))}
  return out;
}
/* =============== instruccions i exemples animats =============== */
const HOW={
  memory:{d:'choice',t:['Per torns. Al mòbil tens les cartes a la mateixa posició que a la tele: toca\'n 2.','Si fan parella te les quedes i tornes a tirar; si no, passa el torn. Tens 7 s per triar.','10 parelles i sense límit de temps: guanya qui en tingui més al final.']},
  duel:{d:'tap',t:['Hi ha un gos al mig i tothom té una corda lligada al gos. Toca el botó del mòbil tan ràpid com puguis durant 10 segons per estirar-lo cap a tu.','Qui tingui el gos més a prop quan s\'acabi el temps, se l\'emporta!','Punts: per ordre de qui té el gos més a prop.']},
  quiz:{d:'choice',t:['3 preguntes difícils de cultura general amb 4 respostes. Tens 12 segons.','Tria la bona al mòbil.','Punts: encertar = 50 punts + fins a 50 més si respons ràpid. Fallar = 0.']},
  calcula:{d:'type',t:['3 preguntes amb resposta numèrica. Tens 18 segons.','Escriu el número al mòbil.','Punts: a cada pregunta, qui s\'hi acosta més en guanya més. Si l\'encertes exacte, extra.']},
  surf:{d:'tilt',t:['Gira el mòbil com un volant per moure el surfista. Dura 60 segons.','Esquiva roques, taurons i parets de roca. Tens 3 vides.','Punts: guanya qui aguanta més. Si aguanteu tots, qui té més vides.']},
  dibuixa:{d:'draw',t:['Cadascú dibuixa una vegada una paraula secreta al mòbil, i es veu a la tele.','Els altres escriuen què creuen que és. Tenen 50 segons.','Punts: endevinar = de 20 a 100 segons la rapidesa. El dibuixant guanya 25 per cada persona que l\'endevina.']},
  mentider:{d:'type',t:['Tothom rep la mateixa paraula menys l\'impostor, que només té una pista difícil.','Cadascú escriu una paraula-pista (40 s) i després voteu qui és l\'impostor (25 s).','Punts: votar l\'impostor = 30. L\'impostor guanya 10 per cada vot que no rep, i 40 més si no és el més votat.']},
  mesmenys:{d:'choice',t:['Surt una dada i una altra cosa del mateix tema sense el número.','Tria si en té MÉS o MENYS (10 segons). Si falles, quedes eliminat (si falleu tots, seguiu tots).','Punts: guanya qui encerta més seguides. Empat: qui ha respost més ràpid.']},
  color:{d:'slider',t:['2 colors. Cada color surt a la tele 22 segons.','Mou les 3 barres del mòbil (to, intensitat, llum) fins que sigui igual i prem Enviar.','Punts: fins a 100 per color segons com s\'assembla. Si no envies, compta el que tinguis al final.']},
  bomba:{d:'choice',t:['Qui té la bomba rep preguntes de cert o fals.','Si l\'encertes, la bomba passa a un altre a l\'atzar. Els errors s\'acumulen tota la partida: al 3r error, t\'esclata!','Punts: qui té la bomba quan s\'acaba la metxa queda eliminat. Fins a 3 bombes; guanyen els supervivents.']},
  atura:{d:'stop',t:['1 ronda. La tele diu 3, 2, 1 i comenceu tots alhora.','El comptador desapareix als 3 segons: compta mentalment i prem PARA al temps que demanen (un número sencer del 5 al 10).','Punts: fins a 100 segons com t\'hi acostes (perds 6 punts per cada dècima). +30 si l\'encertes a la centèsima.']},
  cegues:{d:'run',t:['2 rondes. Mantén premut el botó del mòbil i el teu Mii camina a ritme constant.','Hi ha cartells de 10, 20 i 30 m; després només arbres. Deixa anar quan creguis que has arribat als metres que et demanen.','Punts: fins a 100 segons com t\'hi acostes (perds 5 per cada metre). +30 si et quedes a menys d\'1 m.']},
  laberint:{d:'arrows',t:['Mou-te amb les 4 fletxes. Cadascú surt d\'una cantonada i el camí és igual per a tothom.','Hi ha més d\'un camí: un de curt i un de llarg. Quan hi arribeu tots menys un, s\'acaba.','Punts: per ordre d\'arribada. Qui no arriba, segons com n\'és de lluny.']},
  penalts:{d:'choice',t:['Cadascú xuta uns quants penals i fa de porter dels altres.','Xutador: tria a quin dels 9 forats de la porteria xutes. Porter: tria si et llances a l\'esquerra, al centre o a la dreta.','Punts: gol = 1 per al xutador. Si el porter endevina la columna, parada = 1 per al porter.']},
  bolos:{d:'tap',t:['El teu Mii és la bola de bitlles! Tens 2 tirades per tombar les 10 bitlles.','Al mòbil: primer toca per fixar la direcció i després per fixar la força.','Punts: 1 per bitlla. STRIKE (totes a la primera) +10, SPARE (totes a la segona) +5.']},
  salta:{d:'tilt',t:['El teu Mii salta sol de plataforma en plataforma. Inclina el mòbil a esquerra i dreta per moure\'l.','Tens 30 segons. Si caus, tornes a l\'última plataforma i segueixes. Les molles vermelles et fan saltar molt!','Punts: guanya qui arriba més amunt (en metres). Compte: les plataformes marrons es trenquen.']},
  focs:{d:'choice',t:['Joc de sort! Tria un coet al mòbil (cada un és diferent).','Tots s\'enlairen amb el vostre color i es van apagant un a un.','L\'últim que queda encès explota amb la teva cara i guanya. El primer que s\'apaga queda últim.']},
  liana:{d:'tap',t:['Per torns. Tens 15 segons per balancejar-te: quan la fletxa de la tele digui PUJA, aixeca el mòbil; quan digui BAIXA, abaixa\'l.','Com millor segueixis el ritme, més velocitat agafes. Prem SALTA quan vulguis (millor quan vas endavant i ràpid).','Guanya qui arribi més lluny.']},
  mapa:{d:'map',t:['3 ciutats del món, 25 segons cadascuna.','Fes zoom al mapa del mòbil (dos dits o + i −), toca on creguis que és i confirma.','Punts: fins a 100 per ciutat. 0 km = 100 punts, a 2.500 km o més = 0.']}
};

const DEMO_CSS=`.demo{position:relative;width:300px;height:300px;border-radius:28px;background:rgba(0,0,0,.25);overflow:hidden;flex:none}
.demo .ph{position:absolute;left:50%;top:50%;width:150px;height:250px;margin:-125px 0 0 -75px;border-radius:24px;background:#1f2d3d;border:6px solid #0b1a26;box-shadow:0 8px 0 rgba(0,0,0,.25)}
.demo .sc{position:absolute;inset:10px;border-radius:14px;background:#f7f3ea;overflow:hidden}
.demo .fg{position:absolute;font-size:40px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.4))}
@keyframes dTap{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(0,10px) scale(.92)}}
@keyframes dBtn{0%,100%{transform:scale(1)}50%{transform:scale(.92)}}
@keyframes dJoy{0%{transform:translate(-50%,-50%) translate(0,-30px)}25%{transform:translate(-50%,-50%) translate(30px,0)}50%{transform:translate(-50%,-50%) translate(0,30px)}75%{transform:translate(-50%,-50%) translate(-30px,0)}100%{transform:translate(-50%,-50%) translate(0,-30px)}}
@keyframes dTilt{0%,100%{transform:rotate(-22deg)}50%{transform:rotate(22deg)}}
@keyframes dType{0%{width:0}60%,100%{width:100%}}
@keyframes dPick{0%,30%{background:#3a86ff}40%,100%{background:#2ec4b6}}
@keyframes dDraw{to{stroke-dashoffset:0}}
@keyframes dArr{0%,100%{background:#3a86ff}20%,40%{background:#ffd166}}
@keyframes dDot{0%{left:12%;top:12%}25%{left:62%;top:12%}50%{left:62%;top:62%}75%{left:37%;top:62%}100%{left:37%;top:37%}}
@keyframes dSlide{0%,100%{left:10%}50%{left:75%}}
@keyframes dMole{0%,100%{transform:translateY(60%) scale(.4);opacity:0}30%,70%{transform:none;opacity:1}}
@keyframes dPin{0%{transform:translate(-50%,-300%);opacity:0}40%{transform:translate(-50%,-50%);opacity:1}100%{transform:translate(-50%,-50%)}}
@keyframes dZoom{0%,30%{transform:scale(1)}60%,100%{transform:scale(1.9) translate(10%,10%)}}
@keyframes dCount{0%{content:'0,00'}}
@keyframes dRun{0%{left:5%}100%{left:80%}}`;
function demoHTML(type){
  const ph=inner=>`<div class="ph"><div class="sc">${inner}</div></div>`;
  switch(type){
    case 'tap':return ph(`<div style="position:absolute;inset:30px 14px;border-radius:16px;background:#ff5a5f;display:grid;place-items:center;font:400 26px 'Lilita One';color:#fff;animation:dBtn .35s infinite">TOCA!</div>`)+`<div class="fg" style="left:160px;top:150px;animation:dTap .35s infinite">👆</div>`;
    case 'joy':return ph(`<div style="position:absolute;left:50%;top:50%;width:100px;height:100px;margin:-50px 0 0 -50px;border-radius:50%;background:#c7d3dd;border:4px solid #1f2d3d"></div><div style="position:absolute;left:50%;top:50%;width:38px;height:38px;border-radius:50%;background:#ff5a5f;border:4px solid #fff;animation:dJoy 2.4s infinite linear"></div>`)+`<div class="fg" style="left:170px;top:170px">👆</div>`;
    case 'tilt':return `<div style="position:absolute;inset:0;animation:dTilt 2s infinite ease-in-out">${ph(`<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:54px">🏄</div>`)}</div>`;
    case 'type':return ph(`<div style="position:absolute;left:10px;right:10px;top:50px;height:40px;border:3px solid #1f2d3d;border-radius:10px;background:#fff;overflow:hidden"><div style="white-space:nowrap;overflow:hidden;font:800 20px Nunito;color:#1f2d3d;padding:6px;animation:dType 2.4s steps(8) infinite">tamborí|</div></div><div style="position:absolute;left:10px;right:10px;top:110px;height:44px;border-radius:12px;background:#2ec4b6;display:grid;place-items:center;font:800 18px Nunito;color:#fff">Enviar</div><div style="position:absolute;left:6px;right:6px;bottom:6px;height:60px;border-radius:8px;background:repeating-linear-gradient(90deg,#d5dbe0 0 18px,#eef1f3 18px 22px)"></div>`);
    case 'choice':return ph(`${['A','B','C','D'].map((l,i)=>`<div style="position:absolute;left:10px;right:10px;top:${18+i*52}px;height:42px;border-radius:12px;background:#3a86ff;${i===2?'animation:dPick 2s infinite;':''}color:#fff;font:800 18px Nunito;display:grid;place-items:center">${l}</div>`).join('')}`)+`<div class="fg" style="left:170px;top:170px;animation:dTap 2s infinite">👆</div>`;
    case 'draw':return ph(`<svg viewBox="0 0 130 210" style="position:absolute;inset:0;width:100%;height:100%"><path d="M30 150 Q65 40 100 150 M42 110 H88" fill="none" stroke="#1f2d3d" stroke-width="6" stroke-linecap="round" stroke-dasharray="300" stroke-dashoffset="300" style="animation:dDraw 2.4s infinite"/><circle cx="65" cy="60" r="16" fill="none" stroke="#ff5a5f" stroke-width="5" stroke-dasharray="120" stroke-dashoffset="120" style="animation:dDraw 2.4s .6s infinite"/></svg>`)+`<div class="fg" style="left:160px;top:150px">✏️</div>`;
    case 'arrows':return `<div style="position:absolute;left:20px;top:30px;width:150px;height:150px;background:#2e9e4f;border-radius:16px;background-image:linear-gradient(#1f7a3c 6px,transparent 6px),linear-gradient(90deg,#1f7a3c 6px,transparent 6px);background-size:50px 50px"><div style="position:absolute;width:26px;height:26px;border-radius:50%;background:#ffd166;border:3px solid #fff;animation:dDot 3s infinite steps(1)"></div></div>`+`<div style="position:absolute;right:20px;bottom:30px;width:120px;height:120px">${[['↑',40,0,0],['→',80,40,.75],['↓',40,80,1.5],['←',0,40,2.25]].map(([a,x,y,dl])=>`<div style="position:absolute;left:${x}px;top:${y}px;width:40px;height:40px;border-radius:10px;background:#3a86ff;color:#fff;display:grid;place-items:center;font:800 22px Nunito;animation:dArr 3s ${dl}s infinite">${a}</div>`).join('')}</div>`;
    case 'stop':return ph(`<div style="position:absolute;top:40px;left:0;right:0;text-align:center;font:400 34px 'Lilita One';color:#1f2d3d" class="dct">0,00</div><div style="position:absolute;left:12px;right:12px;bottom:20px;height:80px;border-radius:16px;background:#ff5a5f;display:grid;place-items:center;font:400 26px 'Lilita One';color:#fff;animation:dBtn 3s infinite">PARA!</div>`)+`<div class="fg" style="left:170px;top:190px;animation:dTap 3s infinite">👆</div>`;
    case 'run':return `<div style="position:absolute;left:10px;right:10px;top:40px;height:60px;background:#efcd8a;border-radius:10px"><div style="position:absolute;top:8px;font-size:38px;animation:dRun 3s infinite linear">🏃</div><div style="position:absolute;left:55%;right:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(235,240,245,0),rgba(235,240,245,.97))"></div></div>`+`<div style="position:absolute;left:60px;right:60px;bottom:40px;height:90px;border-radius:18px;background:#f77f00;display:grid;place-items:center;font:400 20px 'Lilita One';color:#fff">MANTÉN<br>PREMUT</div><div class="fg" style="left:150px;top:200px">👆</div>`;
    case 'slider':return ph(`<div style="height:70px;margin:10px;border-radius:12px;background:#ff8fab;animation:dPick 3s infinite"></div>${[0,1,2].map(i=>`<div style="position:relative;height:14px;margin:18px 12px;border-radius:8px;background:linear-gradient(90deg,#ff5a5f,#ffd166,#2ec4b6,#3a86ff)"><i style="position:absolute;top:-6px;width:20px;height:26px;border-radius:7px;background:#fff;border:3px solid #1f2d3d;animation:dSlide ${2+i*.6}s infinite"></i></div>`).join('')}`);
    case 'moles':return ph(`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:20px 8px">${Array.from({length:9},(_,i)=>`<div style="aspect-ratio:1;border-radius:50%;background:#5e3d27;display:grid;place-items:center;font-size:24px;overflow:hidden">${[1,5,6].includes(i)?`<span style="animation:dMole ${1.2+i*.15}s ${i*.2}s infinite">${i===5?'⭐':i===6?'💣':'🐹'}</span>`:''}</div>`).join('')}</div>`)+`<div class="fg" style="left:160px;top:120px;animation:dTap 1.2s infinite">👆</div>`;
    case 'map':return ph(`<div style="position:absolute;inset:0;background:#7fcbe8;animation:dZoom 3s infinite alternate;transform-origin:60% 40%"><div style="position:absolute;left:25%;top:20%;width:55%;height:45%;background:#f4e7c3;border-radius:40% 30% 45% 35%"></div><div style="position:absolute;left:60%;top:40%;width:16px;height:16px;border-radius:50%;background:#ff5a5f;border:3px solid #fff;animation:dPin 3s infinite"></div></div>`)+`<div class="fg" style="left:120px;top:160px">🤏</div>`;
  }
  return '';
}
async function readyScreen(g,list){
  const h=HOW[g.id]||{d:'tap',t:[g.desc]};
  if(!$('#demoCss')){const st=document.createElement('style');st.id='demoCss';st.textContent=DEMO_CSS;document.head.appendChild(st)}
  const ready=new Set();
  $('#mg').classList.add('intro');
  const draw=()=>body(`<div class="icard">
    <div class="iban">${esc(g.name)}!</div>
    <div class="irow"><div class="demo">${demoHTML(h.d)}</div>${h.t.map((x,i)=>`<div class="irule"><b>${i+1}</b>${esc(x)}</div>`).join('')}</div>
    <div class="iplayers">${list.map(p=>{const fi=figImg(p);return `<div class="ipl"><span class="ihd" style="background:${p.color}">${headHTML(p,58)}</span><span class="itag ${ready.has(p)?'ok':''}">${ready.has(p)?'LLEST ✓':esc(p.name)}</span></div>`}).join('')}</div>
    <button id="rdGo" class="ibtn">Començar igualment</button>
  </div>`);
  let go;const done=new Promise(r=>go=r);
  const upd=()=>{draw();const b=$('#rdGo');if(b)b.onclick=()=>go();if(list.every(p=>ready.has(p)||(!p.bot&&!p.online)))setTimeout(go,900)};
  list.forEach(p=>mg(p,{g:'ready',name:g.name,how:h.t}));
  listen((p,d)=>{if(d.a==='ready'&&!ready.has(p)){ready.add(p);X.sfx('ready');mg(p,{g:'msg',msg:'Llest! Esperant els altres...'});upd()}});
  list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ready.has(p)){ready.add(p);upd()}},1200+Math.random()*2500));
  upd();
  await done;stop();$('#mg').classList.remove('intro');
}
/* =============== catàleg =============== */
/* ===== més repertori perquè no es repeteixi ===== */
QUIZ.push(
["Quin és l'oceà més gran del món?","Pacífic|Atlàntic|Índic|Àrtic"],
["Quin planeta és conegut com el planeta vermell?","Mart|Venus|Júpiter|Mercuri"],
["Quants ossos té un adult humà?","206|186|226|306"],
["Quin és l'animal terrestre més gran?","Elefant africà|Rinoceront|Hipopòtam|Girafa"],
["Qui va pintar la Mona Lisa?","Leonardo da Vinci|Miquel Àngel|Rafael|Botticelli"],
["En quin país hi ha Machu Picchu?","Perú|Bolívia|Xile|Mèxic"],
["Quin és el riu més llarg de Catalunya?","Ebre|Segre|Ter|Llobregat"],
["Quina és la muntanya més alta de Catalunya?","Pica d'Estats|Puigmal|Canigó|Montseny"],
["Quin metall és líquid a temperatura ambient?","Mercuri|Plom|Estany|Alumini"],
["Quina llengua es parla al Brasil?","Portuguès|Castellà|Brasiler|Francès"],
["Quants costats té un hexàgon?","6|5|7|8"],
["Quin és el símbol químic de l'or?","Au|Ag|Or|Go"],
["Qui va escriure 'Romeu i Julieta'?","Shakespeare|Cervantes|Molière|Dante"],
["Quina és la capital del Canadà?","Ottawa|Toronto|Vancouver|Mont-real"],
["Quin és el desert més gran del món (calent)?","Sàhara|Gobi|Kalahari|Atacama"],
["Quantes cordes té una guitarra clàssica?","6|5|7|12"],
["Quin gas respirem per viure?","Oxigen|Nitrogen|Heli|Hidrogen"],
["En quin any va arribar l'home a la Lluna?","1969|1965|1972|1959"],
["Quin és l'òrgan més gran del cos humà?","La pell|El fetge|El cervell|Els pulmons"],
["De quin país és la pizza?","Itàlia|Grècia|França|Espanya"],
["Quina és la capital de Portugal?","Lisboa|Porto|Coïmbra|Braga"],
["Quants jugadors té un equip de bàsquet a la pista?","5|6|7|4"],
["Com es diu el satèl·lit natural de la Terra?","La Lluna|Fobos|Europa|Titan"],
["Quin és el país més gran del món?","Rússia|Canadà|Xina|Estats Units"],
["Qui va inventar la bombeta elèctrica (la comercial)?","Edison|Tesla|Newton|Bell"],
["Quantes potes té una aranya?","8|6|10|12"],
["Quina és la moneda del Japó?","Ien|Won|Iuan|Rupia"],
["Quin color s'obté barrejant blau i groc?","Verd|Lila|Taronja|Marró"],
["Quin és l'instrument de Jordi Savall?","Viola de gamba|Violí|Piano|Guitarra"],
["En quina ciutat hi ha la Torre de Pisa?","Pisa|Florència|Roma|Siena"],
["Quin animal és el símbol de la WWF?","Panda|Tigre|Ós polar|Elefant"],
["Quina és la capital d'Itàlia?","Roma|Milà|Nàpols|Torí"],
["Quants mesos tenen 31 dies?","7|6|5|8"],
["Quina és la flor de Sant Jordi?","Rosa|Clavell|Tulipa|Lliri"],
["Qui va descobrir la penicil·lina?","Fleming|Pasteur|Curie|Darwin"],
["Quin és el punt més alt de la Terra?","Everest|K2|Kilimanjaro|Mont Blanc"],
["Com es diu la capital d'Andorra?","Andorra la Vella|Escaldes|Encamp|La Massana"],
["Quin és el llac més gran d'Àfrica?","Victòria|Tanganica|Txad|Malawi"],
["Quin escriptor va crear el Quixot?","Cervantes|Lope de Vega|Quevedo|Góngora"],
["Quina és la velocitat de la llum (aprox.)?","300.000 km/s|30.000 km/s|3.000 km/s|3 milions km/s"],
["Quantes dents té un adult (amb queixals del seny)?","32|28|30|36"],
["Quin és el país dels tulipes i els molins?","Països Baixos|Bèlgica|Dinamarca|Suïssa"],
["Quina és la capital de Grècia?","Atenes|Esparta|Salònica|Creta"],
["Quin animal fa mel?","Abella|Vespa|Formiga|Papallona"],
["Quantes hores té una setmana?","168|144|172|160"],
["Qui va pintar 'La nit estrellada'?","Van Gogh|Monet|Picasso|Dalí"],
["Quin és el continent més poblat?","Àsia|Àfrica|Europa|Amèrica"],
["Com es diu el monstre del llac escocès?","Nessie|Yeti|Kraken|Bigfoot"],
["Quina ciutat té el Coliseu?","Roma|Atenes|Pompeia|Nàpols"],
["Quin és el nom del pintor de Figueres famós pels bigotis?","Dalí|Miró|Tàpies|Picasso"],
["Quin vi escumós és típic del Penedès?","Cava|Xampany|Prosecco|Lambrusco"],
["Quina festa catalana té el Caga Tió?","Nadal|Sant Joan|Carnaval|Pasqua"],
["Què celebrem la revetlla de Sant Joan?","El solstici d'estiu|L'any nou|La collita|La tardor"],
["Quin esport practica el Barça Patins?","Hoquei patins|Bàsquet|Handbol|Futbol sala"],
["Quants punts val un tir lliure en bàsquet?","1|2|3|0"],
["Quina és la capital de Suècia?","Estocolm|Oslo|Hèlsinki|Copenhaguen"],
["Quin és l'ocell que no vola i corre més ràpid?","Estruç|Emú|Pingüí|Kiwi"],
["Quin és l'idioma oficial d'Àustria?","Alemany|Austríac|Francès|Hongarès"],
["Quantes vegades ha guanyat el Mundial de futbol el Brasil?","5|4|3|6"],
["Quin és el número atòmic de l'hidrogen?","1|2|8|6"],
["Quina és la capital de Marroc?","Rabat|Marràqueix|Casablanca|Fes"],
["Què mesura un termòmetre?","Temperatura|Pressió|Humitat|Pes"],
["Quina és la xifra romana de 50?","L|C|D|X"],
["Quin és el gentilici dels de Vilafranca del Penedès?","Vilafranquins|Vilafranquers|Penedesencs|Vilafrancs"],
["En quin mar hi ha les illes Balears?","Mediterrani|Cantàbric|Atlàntic|Negre"],
["Quina companyia va crear l'iPhone?","Apple|Samsung|Nokia|Google"],
["Quin és el nom científic de l'ésser humà?","Homo sapiens|Homo erectus|Homo habilis|Homo faber"],
["Quantes cames té un insecte?","6|8|4|10"],
["Quina és la ciutat dels canals a Itàlia?","Venècia|Gènova|Bolonya|Verona"],
["Quin país té forma de bota?","Itàlia|Xile|Grècia|Croàcia"],
["Qui va escriure 'Mecanoscrit del segon origen'?","Manuel de Pedrolo|Mercè Rodoreda|Joan Sales|Josep Pla"],
["Qui va escriure 'La plaça del Diamant'?","Mercè Rodoreda|Montserrat Roig|Caterina Albert|Maria Barbal"],
["Quants grams té un quilo?","1000|100|10000|500"],
["Quin és el gas que fa riure?","Òxid nitrós|Metà|Diòxid de carboni|Ozó"],
["Quina estrella és la més propera a la Terra?","El Sol|Pròxima Centauri|Sírius|Vega"],
["Com es diu el vent fred del nord a Catalunya?","Tramuntana|Garbí|Llevant|Mestral"],
["Quina és la capital de Bèlgica?","Brussel·les|Anvers|Bruges|Gant"],
["Quin és l'òrgan que bombeja la sang?","Cor|Fetge|Ronyó|Pulmó"],
["Quantes jugadores té un equip de voleibol a la pista?","6|5|7|4"],
["Quin és el riu que passa per París?","Sena|Loira|Roine|Garona"],
["Quin és el riu que passa per Londres?","Tàmesi|Severn|Mersey|Avon"],
["Quantes cares té un dau normal?","6|8|4|12"],
["Qui va formular la teoria de la relativitat?","Einstein|Newton|Hawking|Bohr"],
["Quina fruita té la vitamina C famosa?","Taronja|Plàtan|Poma|Raïm"],
["Quin és el país d'origen del sushi?","Japó|Xina|Corea|Tailàndia"],
["Quantes estrelles té la bandera de la UE?","12|15|27|10"],
["Quin és l'animal més ràpid de la Terra?","Falcó pelegrí|Guepard|Llebre|Tonyina"],
["Com es diu la crema catalana a França?","Crème brûlée|Flam|Natilla|Mousse"],
["Quin dels Beatles cantava 'Imagine'?","John Lennon|Paul McCartney|Ringo Starr|George Harrison"],
["Quina és la capital d'Irlanda?","Dublín|Cork|Belfast|Galway"],
["Quina part de la planta fa la fotosíntesi?","Les fulles|Les arrels|La tija|Les flors"],
["Quina és la temperatura d'ebullició de l'aigua al nivell del mar?","100 ºC|90 ºC|120 ºC|80 ºC"],
["Quin és el plat típic valencià amb arròs?","Paella|Fideuà|Risotto|Arròs negre"],
["Quin esport fa servir un volant (ploma)?","Bàdminton|Tennis|Esquaix|Pàdel"],
["Quin país va regalar l'Estàtua de la Llibertat als EUA?","França|Anglaterra|Espanya|Itàlia"]
);
TF.push(
["Els pingüins viuen al Pol Nord",0],["La Gran Muralla xinesa es veu fàcilment des de la Lluna",0],["Els pops tenen tres cors",1],
["El tomàquet és una fruita",1],["Els taurons són mamífers",0],["Les balenes són mamífers",1],["La Torre Eiffel és a Londres",0],
["Mercuri és el planeta més proper al Sol",1],["L'aigua bull a 100 ºC al nivell del mar",1],["El cor humà té quatre cavitats",1],
["Els ratpenats són cecs",0],["Els cargols poden dormir tres anys",1],["La Lluna té llum pròpia",0],["Barcelona va acollir els Jocs Olímpics de 1992",1],
["El Montseny és més alt que el Canigó",0],["L'Ebre desemboca a Tarragona",1],["Els elefants poden saltar",0],["Les formigues no dormen mai",0],
["Un any de traspàs té 366 dies",1],["La capital d'Austràlia és Sydney",0],["El diamant és carboni",1],["Els peixos poden ofegar-se",1],
["El cava es fa sobretot al Penedès",1],["Picasso va néixer a Barcelona",0],["Dalí va néixer a Figueres",1],["La sang humana és blava a les venes",0],
["Els humans tenen 5 sentits clàssics",1],["L'Everest és a l'Himàlaia",1],["El Sàhara és el desert més gran del món comptant-ho tot",0],
["Venus gira en sentit contrari a la majoria de planetes",1],["Els pingüins poden volar",0],["El plàtan creix en un arbre",0],
["La Terra és perfectament rodona",0],["L'or és més pesat que el plom (a igual volum)",1],["Els camells guarden aigua a la gepa",0],
["El vidre és un líquid molt lent",0],["Un llamp pot caure dues vegades al mateix lloc",1],["El gat té més ossos que l'humà",1],
["L'estrella de mar no té cervell",1],["Els flamencs són roses pel que mengen",1],["La Sagrada Família ja està acabada del tot",0],
["El cocodril pot treure la llengua",0],["Les girafes tenen set vèrtebres al coll, com els humans",1],["El Nil és a Àsia",0],
["Messi va començar a jugar al Barça de petit",1],["El bàsquet el va inventar un professor d'educació física",1],["En hoquei patins el porter porta patins",1],
["Els cavalls poden dormir drets",1],["La mel no caduca mai si està ben tancada",1],["Els humans fem servir només el 10% del cervell",0],
["El Tibidabo és més alt que Montjuïc",1],["La Seu d'Urgell és a la Cerdanya",0],["Lleida és la província més gran de Catalunya",1],
["Els óssos polars tenen la pell negra",1],["L'arc de Sant Martí té 7 colors",1],["Un octopus té vuit braços",1],["Els vampirs-ratpenats existeixen",1],
["Els Pirineus separen Espanya i Itàlia",0],["La pizza hawaiana es va inventar a Hawaii",0],["El coco és una nou",0],["Una aranya és un insecte",0]
);
EST.push(
["Quants km té la volta a la Terra per l'equador?",40075,"km"],["Quants metres fa la Torre Eiffel?",330,"m"],["En quin any va caure el mur de Berlín?",1989,""],
["Quantes tecles té un piano?",88,""],["Quants països hi ha a la Unió Europea?",27,""],["Quants metres fa l'Everest?",8849,"m"],
["En quin any es va inaugurar el Camp Nou?",1957,""],["Quants habitants té Catalunya (milions)?",8,"milions"],["Quants minuts dura un partit de futbol (sense afegit)?",90,"min"],
["Quants km hi ha de Barcelona a Madrid (carretera)?",620,"km"],["A quants graus es congela l'aigua (ºF)?",32,"ºF"],["Quants anys va viure Picasso?",91,"anys"],
["En quin any va començar la Primera Guerra Mundial?",1914,""],["Quants elements té la taula periòdica?",118,""],["Quantes cartes té una baralla de pòquer (sense jokers)?",52,""],
["Quants metres fa la Pica d'Estats?",3143,"m"],["En quin any es va descobrir Amèrica?",1492,""],["Quants cops batega un cor en repòs per minut (aprox.)?",70,"bpm"],
["Quants km fa una marató?",42.195,"km"],["En quin any va néixer Gaudí?",1852,""],["Quants dies tarda la Lluna a fer la volta a la Terra (aprox.)?",27,"dies"],
["Quantes vegades ha guanyat el Barça la Champions?",5,""],["Quants litres de sang té un adult (aprox.)?",5,"l"],["Quants anys té la Sagrada Família des de l'inici de l'obra (2026)?",144,"anys"],
["Quants km té la costa de Catalunya (aprox.)?",580,"km"],["Quantes comarques té Catalunya?",43,""],["Quants municipis té l'Alt Penedès?",27,""],
["Quants grams de sucre té una llauna de cola de 33 cl (aprox.)?",35,"g"],["A quina velocitat (km/h) pot anar un guepard?",110,"km/h"],["Quants anys viu una tortuga gegant (aprox.)?",150,"anys"],
["Quantes llengües oficials té Suïssa?",4,""],["Quants metres té de llarg una piscina olímpica?",50,"m"],["Quantes persones caben al Camp Nou nou (aprox.)?",105000,""],
["Quants segons té un dia?",86400,"s"],["En quin any es va crear Google?",1998,""],["Quants ulls té una aranya normalment?",8,""],
["Quantes estrelles té la bandera dels EUA?",50,""],["En quin any va morir Freddie Mercury?",1991,""],["Quants km/h va el TGV més ràpid en servei (aprox.)?",320,"km/h"],
["Quants metres fa el Burj Khalifa?",828,"m"],["Quants anys dura un mandat del president dels EUA?",4,"anys"],["Quants graus suma un triangle?",180,"º"]
);
MM.push(
{q:"Alçada",u:"m",it:[["Everest",8849],["Aneto",3404],["Pica d'Estats",3143],["Montserrat (Sant Jeroni)",1236],["Tibidabo",512],["Torre Eiffel",330],["Sagrada Família",172],["Mont Blanc",4806],["Teide",3715],["Kilimanjaro",5895],["Burj Khalifa",828],["Montseny (Turó de l'Home)",1706]]},
{q:"Població (milions)",u:"M",it:[["Xina",1410],["Índia",1430],["Estats Units",335],["Brasil",216],["Japó",124],["Alemanya",84],["França",68],["Espanya",48],["Catalunya",8],["Andorra",0.08],["Islàndia",0.38],["Portugal",10]]},
{q:"Any d'estrena",u:"",it:[["Titanic",1997],["Star Wars",1977],["El Rei Lleó",1994],["Shrek",2001],["Frozen",2013],["Toy Story",1995],["Harry Potter 3",2004],["Avatar",2009],["Jurassic Park",1993],["Barbie",2023],["Matrix",1999],["Coco",2017]]},
{q:"Pes mitjà",u:"kg",it:[["Balena blava",150000],["Elefant africà",6000],["Hipopòtam",1500],["Girafa",1200],["Ós polar",450],["Lleó",190],["Humà",70],["Gos labrador",30],["Gat",4.5],["Gallina",2],["Hàmster",0.1],["Colibrí",0.003]]},
{q:"Vida mitjana",u:"anys",it:[["Tortuga gegant",150],["Elefant",65],["Humà",80],["Cavall",28],["Gos",12],["Gat",15],["Conill",9],["Hàmster",2.5],["Papallona",0.1],["Lloro",50],["Balena de Groenlàndia",200],["Ratolí",2]]},
{q:"Distància des de Barcelona",u:"km",it:[["Girona",103],["Lleida",160],["Tarragona",98],["Madrid",505],["París",830],["Londres",1140],["Roma",860],["Nova York",6160],["Tòquio",10400],["Sydney",17200],["Vilafranca",50],["Andorra",150]]},
{q:"Graus de temperatura de fusió",u:"ºC",it:[["Gel",0],["Xocolata",34],["Mantega",35],["Plom",327],["Alumini",660],["Or",1064],["Ferro",1538],["Tungstè",3422],["Estany",232],["Cera d'espelma",60],["Plata",962],["Coure",1085]]}
);
LIAR.push(
["castell","palau",["torres","muralla","cavallers"],["rei","luxe","jardins"]],["dofí","tauró",["intel·ligent","salta","mar"],["dents","perill","mar"]],
["bicicleta","moto",["pedals","cadena","casc"],["motor","gasolina","casc"]],["violí","guitarra",["arc","cordes","orquestra"],["cordes","acords","foc de camp"]],
["xocolata","cafè",["dolç","cacau","rajola"],["amarg","tassa","matí"]],["fantasma","zombi",["llençol","transparent","por"],["cervells","caminar lent","por"]],
["iglú","tenda",["gel","esquimal","fred"],["acampada","piquetes","muntanya"]],["sushi","paella",["arròs","peix cru","palets"],["arròs","diumenge","safrà"]],
["Halloween","Carnaval",["carabassa","por","caramels"],["disfresses","rua","confeti"]],["pirata","mariner",["lloro","tresor","pota de pal"],["vaixell","nus","gorra"]],
["volcà","geiser",["lava","erupció","cràter"],["aigua calenta","Islàndia","vapor"]],["astronauta","pilot",["espai","coet","casc"],["avió","cabina","aeroport"]],
["metge","infermer",["recepta","bata","consulta"],["injecció","hospital","torn de nit"]],["ascensor","escales mecàniques",["botó","pis","cabina"],["centre comercial","pujar","esglaons"]],
["Netflix","cinema",["sèrie","sofà","subscripció"],["crispetes","pantalla gran","entrada"]],["selfie","fotografia",["mòbil","braç","filtre"],["càmera","àlbum","record"]],
["pingüí","foca",["gel","esmòquing","no vola"],["gel","bigotis","aplaudir"]],["hamburguesa","entrepà",["pa rodó","carn","patates"],["barra","pernil","esmorzar"]],
["discoteca","concert",["DJ","ballar","nit"],["escenari","entrades","cantant"]],["pastís","galetes",["espelmes","aniversari","nata"],["forn","xocolata","mullar a la llet"]],
["examen","deures",["nota","aula","nervis"],["casa","llibreta","professor"]],["platja nudista","spa",["sense roba","sorra","sol"],["massatge","jacuzzi","barnús"]],
["calçotada","barbacoa",["salsa","pitet","ceba"],["carn","brasa","jardí"]],["castellers","dansaires",["pinya","enxaneta","faixa"],["música","sardana","rotllana"]],
["Caga Tió","Pare Noel",["bastó","tronc","manta"],["barba","trineu","xemeneia"]],["hoquei patins","patinatge",["estic","porteria","bola"],["pista","girs","música"]],
["vermut","aperitiu",["diumenge","olives","vermell"],["patates","abans de dinar","cervesa"]],["festa major","revetlla",["envelat","orquestra","poble"],["coca","petards","Sant Joan"]],
["gimnàs","piscina",["peses","màquines","suar"],["aigua","banyador","nedar"]],["TikTok","Instagram",["vídeos curts","ball","algoritme"],["fotos","històries","seguidors"]]
);
Object.assign(HINT,{castell:'història',dofí:'aigua',bicicleta:'roda',violí:'música',xocolata:'llaminadura',fantasma:'nit',iglú:'casa',sushi:'menjar',Halloween:'festa',pirata:'aventura',volcà:'muntanya',astronauta:'feina',metge:'salut',ascensor:'edifici',Netflix:'pantalla',selfie:'foto',pingüí:'animal',hamburguesa:'menjar',discoteca:'festa',pastís:'celebració',examen:'escola','platja nudista':'vacances',calçotada:'menjar','castellers':'tradició','Caga Tió':'Nadal','hoquei patins':'esport',vermut:'beguda','festa major':'estiu',gimnàs:'esport',TikTok:'mòbil'});
WORDS.push("eclipse solar","ressaca","efecte papallona","déjà-vu","gravetat zero","ludopatia","influencer","teletreball","jet lag","nostàlgia","al·lèrgia al pol·len","embús de trànsit","examen de recuperació","calçotada","casteller","tramuntana","festa major","enxaneta","caga tió","sardana","porró","coca de Sant Joan","pubilla","correfoc","gegants i capgrossos","bolet verinós","pluja d'estels","forat negre","marea alta","terratrèmol","tsunami","boira","aurora boreal","càmping","flotador","dutxa d'aigua freda","despertador","insomni","esternut","singlot","mal de panxa","rentadora","paperera de reciclatge","contrasenya oblidada","bateria baixa","cobertura zero","àudio de WhatsApp","videotrucada","emoji","captura de pantalla","codi QR","autocorrector","spoiler","clickbait","maratonar una sèrie","palomitero","cita a cegues","primer petó","proposta de matrimoni","divorci","sogra","nòvia gelosa","mal perdedor","gol en pròpia porta","fora de joc","targeta vermella","VAR","penal fallat","pròrroga","hat-trick","dopatge","mascota de l'equip","olla a pressió","microones","congelador","nevera buida","rebaixes","cua del súper","tiquet de compra","propina","factura de la llum");

const GAMES=[
  {id:'memory',icon:'🃏',name:'Memory',desc:'Troba les parelles: si encertes, tornes a tirar',color:'#e63946',run:memory},
  {id:'quiz',icon:'❓',name:'Pregunta difícil',desc:'Cultura general per a cracks',color:'#2ec4b6',run:quiz},
  {id:'calcula',icon:'🧮',name:'Calcula',desc:'Qui s\'acosta més al número guanya',color:'#ffb400',run:calcula},
  {id:'dibuixa',icon:'🎨',name:'Dibuixa tu',desc:'Un dibuixa al mòbil i els altres endevinen',color:'#ff8fab',run:dibuixa},
  {id:'mentider',icon:'🕵️',name:'L\'impostor',desc:'Tots teniu la paraula menys l\'impostor, que només té una pista',color:'#8338ec',run:mentider},
  {id:'mesmenys',icon:'⚖️',name:'Més o menys',desc:'Encerta o quedes eliminat',color:'#06a77d',run:mesmenys},
  {id:'color',icon:'🖌️',name:'Pinta el color',desc:'Reprodueix el color de la tele',color:'#ff006e',run:color},
  {id:'bomba',icon:'💣',name:'Bomba calenta',desc:'Encerta per passar la bomba abans que esclati',color:'#d62828',run:bomba},
  {id:'atura',icon:'⏱️',name:'Atura el temps',desc:'Para el cronòmetre al segon exacte, a cegues',color:'#3a86ff',run:atura},
  {id:'cegues',icon:'🙈',name:'Cursa a cegues',desc:'Corre i atura\'t just als metres que et diuen',color:'#2e9e4f',run:cegues},
  {id:'laberint',icon:'🌀',name:'Laberint',desc:'Arriba al centre amb les 4 fletxes. Compte amb els remolins!',color:'#5a4fcf',run:laberint},
  {id:'salta',icon:'🦘',name:'Salta amunt',desc:'Salta de plataforma en plataforma fins al cel',color:'#3a86ff',run:salta},
  {id:'mapa',icon:'🌍',name:'On és?',desc:'Marca la ciutat al mapa del món',color:'#19b5c9',run:mapa}
];
/* =============== MÉS REPERTORI (desembre 2026) =============== */
/* On és?: més ciutats de cada nivell, repartides per tot el món */
CITY_E.push(['Venècia',45.44,12.32],['Amsterdam',52.37,4.90],['València',39.47,-0.38],['Sevilla',37.39,-5.98],['Palma',39.57,2.65],['Chicago',41.88,-87.63],['Washington',38.91,-77.04],['Hong Kong',22.32,114.17],['Jerusalem',31.77,35.21]);
CITY_M.push(['Estocolm',59.33,18.07],['Viena',48.21,16.37],['Praga',50.08,14.44],['Dublín',53.35,-6.26],['Varsòvia',52.23,21.01],['Oslo',59.91,10.75],['Hèlsinki',60.17,24.94],['Copenhaguen',55.68,12.57],['Kíev',50.45,30.52],['Bombai',19.08,72.88],['Xangai',31.23,121.47],['Mont-real',45.50,-73.57],['Vancouver',49.28,-123.12],['Casablanca',33.57,-7.59],['Melbourne',-37.81,144.96]);
CITY_H.push(['Kinshasa',-4.44,15.27],['Dakar',14.72,-17.47],['Caracas',10.48,-66.90],['Quito',-0.18,-78.47],['La Paz',-16.50,-68.15],['Montevideo',-34.90,-56.16],['Katmandú',27.72,85.32],['Taixkent',41.30,69.24],['Riad',24.71,46.68],['Kuala Lumpur',3.14,101.69],['Vladivostok',43.12,131.89],['Honolulu',21.31,-157.86],['Antananarivo',-18.88,47.51],['Wellington',-41.29,174.78],['Nuuk',64.18,-51.69]);
/* Més o menys: temes nous, sense empats dins de cada tema */
MM.push(
  {q:'Superfície',u:'km²',it:[['Rússia',17098246],['Canadà',9984670],['Xina',9596960],['Brasil',8515767],['Austràlia',7692024],['Índia',3287263],['Argentina',2780400],['França',551695],['Espanya',505990],['Japó',377975],['Itàlia',302073],['Catalunya',32108],['Andorra',468],['Mònaco',2]]},
  {q:'Any de fundació',u:'',it:[['Coca-Cola',1886],['Nintendo',1889],['FC Barcelona',1899],['Real Madrid',1902],['Lego',1932],['McDonald\'s',1940],['Ikea',1943],['Nike',1964],['Microsoft',1975],['Apple',1976],['Amazon',1994],['Netflix',1997],['Google',1998],['Facebook',2004]]},
  {q:'Dies d\'embaràs',u:'dies',it:[['Hàmster',16],['Ratolí',20],['Conill',31],['Gos',63],['Gat',65],['Porc',114],['Humà',280],['Vaca',283],['Balena blava',330],['Cavall',340],['Girafa',450],['Elefant',645]]},
  {q:'Diàmetre',u:'km',it:[['Sol',1392700],['Júpiter',139820],['Saturn',116460],['Urà',50724],['Neptú',49244],['Terra',12742],['Venus',12104],['Mart',6779],['Mercuri',4879],['Lluna',3474],['Plutó',2377]]},
  {q:'Any de llançament',u:'',it:[['Pac-Man',1980],['Tetris',1984],['Super Mario Bros.',1985],['Game Boy',1989],['PlayStation',1994],['Pokémon Vermell i Verd',1996],['Xbox',2001],['Wii',2006],['Minecraft',2011],['GTA V',2013],['Nintendo Switch',2017],['Among Us',2018],['PlayStation 5',2020]]}
);
/* Pregunta difícil: [pregunta, 'correcta|incorrecta|incorrecta|incorrecta'] */
QUIZ.push(
  ["Quina és la capital del Perú?","Lima|Quito|La Paz|Bogotà"],
  ["Quina és la capital de l'Argentina?","Buenos Aires|Córdoba|Rosario|Montevideo"],
  ["Quina és la capital d'Egipte?","El Caire|Alexandria|Luxor|Gizeh"],
  ["Quina és la capital de la Xina?","Pequín|Xangai|Hong Kong|Canton"],
  ["Quina és la capital de l'Índia?","Nova Delhi|Bombai|Calcuta|Bangalore"],
  ["Quina és la capital de Polònia?","Varsòvia|Cracòvia|Gdańsk|Praga"],
  ["Quina és la capital de Finlàndia?","Hèlsinki|Oslo|Tallinn|Estocolm"],
  ["Quina és la capital d'Hongria?","Budapest|Bucarest|Belgrad|Viena"],
  ["Quina és la capital de Xile?","Santiago|Valparaíso|Lima|Concepción"],
  ["Quin és el país amb més habitants del món?","Índia|Xina|Estats Units|Indonèsia"],
  ["Quin és el riu més llarg de la península Ibèrica?","Tajo|Ebre|Duero|Guadalquivir"],
  ["A quin país és el desert d'Atacama?","Xile|Mèxic|Austràlia|Namíbia"],
  ["Quina ciutat queda partida entre Europa i Àsia?","Istanbul|Atenes|Moscou|El Caire"],
  ["De quin país depèn Groenlàndia?","Dinamarca|Canadà|Noruega|Islàndia"],
  ["Quin és el llac més profund del món?","Baikal|Titicaca|Victòria|Superior"],
  ["Qui va dir 'Ciutadans de Catalunya, ja sóc aquí' el 1977?","Josep Tarradellas|Lluís Companys|Jordi Pujol|Francesc Macià"],
  ["Quin emperador va perdre la batalla de Waterloo?","Napoleó|Lluís XIV|Carlemany|Juli Cèsar"],
  ["Qui va construir les piràmides de Gizeh?","Els egipcis|Els romans|Els maies|Els grecs"],
  ["En quin any va començar la Guerra Civil espanyola?","1936|1931|1939|1923"],
  ["Qui va escriure el 'Manifest comunista' amb Engels?","Karl Marx|Lenin|Trotski|Stalin"],
  ["Quin vaixell es va enfonsar el 1912 en el seu primer viatge?","Titanic|Lusitania|Britannic|Queen Mary"],
  ["Quin és el símbol químic de la plata?","Ag|Pt|Au|Pl"],
  ["Quin planeta té els anells més visibles?","Saturn|Júpiter|Urà|Neptú"],
  ["Com es diu el pas de l'aigua líquida a vapor?","Evaporació|Condensació|Fusió|Sublimació"],
  ["Qui va descriure la llei de la gravitació universal?","Isaac Newton|Galileu|Kepler|Copèrnic"],
  ["En quina unitat es mesura la resistència elèctrica?","Ohm|Volt|Ampere|Watt"],
  ["Quants minuts triga, més o menys, la llum del Sol a arribar a la Terra?","8|1|30|60"],
  ["Quin mamífer pon ous i té bec d'ànec?","Ornitorinc|Koala|Cangur|Armadillo"],
  ["Quantes cavitats té l'estómac d'una vaca?","4|1|2|6"],
  ["Quin és el peix més gran del món?","Tauró balena|Tauró blanc|Manta|Peix lluna"],
  ["Com es diu la cria de l'ovella?","Xai|Cabrit|Vedell|Poltre"],
  ["Qui va escriure 'L'Odissea'?","Homer|Virgili|Sòfocles|Plató"],
  ["Qui va pintar 'La noia de la perla'?","Vermeer|Rembrandt|Rubens|Van Dyck"],
  ["Qui va fer la Casa Batlló?","Gaudí|Domènech i Montaner|Puig i Cadafalch|Le Corbusier"],
  ["Qui va escriure 'Canigó'?","Jacint Verdaguer|Àngel Guimerà|Joan Maragall|Narcís Oller"],
  ["Qui va escriure 'Terra baixa'?","Àngel Guimerà|Jacint Verdaguer|Mercè Rodoreda|Josep Pla"],
  ["Quin compositor era sord quan va escriure la Novena Simfonia?","Beethoven|Mozart|Bach|Chopin"],
  ["De quin país era Frida Kahlo?","Mèxic|Argentina|Espanya|Colòmbia"],
  ["Com es diu la princesa de 'Frozen' amb poders de gel?","Elsa|Anna|Rapunzel|Ariel"],
  ["A quina saga surt Darth Vader?","Star Wars|Star Trek|Dune|Matrix"],
  ["Quin superheroi és Peter Parker?","Spider-Man|Batman|Superman|Iron Man"],
  ["Com es diu el robot de Pixar que recull escombraries a la Terra?","WALL·E|EVE|R2-D2|Baymax"],
  ["A qui deien 'el Rei del Pop'?","Michael Jackson|Prince|Elvis Presley|Freddie Mercury"],
  ["De quin poble és la cantant Rosalía?","Sant Esteve Sesrovires|Sabadell|Badalona|Vilanova i la Geltrú"],
  ["En quin esport va destacar Rafa Nadal?","Tennis|Pàdel|Golf|Esquaix"],
  ["Quantes voltes a la pista són els 400 metres d'atletisme?","1|2|4|Mitja"],
  ["Quin país ha guanyat més Mundials de futbol masculins?","Brasil|Alemanya|Itàlia|Argentina"],
  ["En quin esport es fa un 'home run'?","Beisbol|Criquet|Rugbi|Golf"],
  ["De quin país és la feijoada?","Brasil|Portugal|Mèxic|Argentina"],
  ["Quin és l'ingredient principal del gaspatxo?","Tomàquet|Pebrot|Cogombre|Ceba"],
  ["De quin animal es fa el pernil ibèric?","Porc|Vaca|Xai|Cabra"],
  ["Qui va fundar Apple amb Steve Wozniak?","Steve Jobs|Bill Gates|Elon Musk|Mark Zuckerberg"],
  ["Quantes lletres té l'abecedari català?","26|27|24|29"]
);
/* Calcula: [pregunta, resposta, unitat] */
EST.push(
  ["Quantes cordes té un violí?",4,''],
  ["Quantes peces té cada jugador d'escacs al començar?",16,''],
  ["Quants km fa el diàmetre de la Terra (aprox.)?",12742,'km'],
  ["A quants km de la Terra és la Lluna (aprox.)?",384400,'km'],
  ["Quants km² fa Andorra?",468,'km²'],
  ["Quants metres fa el Canigó?",2784,'m'],
  ["En quin any es va inaugurar el metro de Barcelona?",1924,''],
  ["En quin any va néixer Messi?",1987,''],
  ["Quants gols oficials va marcar Messi amb el Barça?",672,''],
  ["En quin any es va fundar l'Espanyol?",1900,''],
  ["Quantes persones han caminat per la Lluna?",12,''],
  ["Quantes dents de llet té un nen?",20,''],
  ["A quants graus és el zero absolut (aprox.)?",-273,'ºC'],
  ["A quina velocitat cau en picat un falcó pelegrí (aprox.)?",390,'km/h'],
  ["Quantes notes té l'escala (do, re, mi...)?",7,''],
  ["Quants jugadors té un equip de waterpolo a l'aigua?",7,''],
  ["Quants dies té febrer en un any de traspàs?",29,''],
  ["En quin any va sortir el primer llibre de Harry Potter?",1997,''],
  ["En quin any es va estrenar 'Toy Story'?",1995,''],
  ["Quants km fa de llarg l'Ebre?",910,'km'],
  ["Quants cm fa el cèrcol d'una cistella de bàsquet?",45,'cm'],
  ["En quin any es va construir el mur de Berlín?",1961,''],
  ["Quants anys va regnar Isabel II del Regne Unit?",70,''],
  ["Quants metres fa d'alt l'Empire State Building (sense antena)?",381,'m'],
  ["Quants minuts dura un partit de bàsquet FIBA (sense pròrroga)?",40,'min'],
  ["En quin any va morir Gaudí?",1926,'']
);
/* Bomba calenta: [frase, 1 = cert / 0 = fals] */
TF.push(
  ["La capital del Canadà és Toronto",0],["L'Amazones desemboca a l'oceà Atlàntic",1],["Groenlàndia és més gran que Austràlia",0],["El Japó està format per illes",1],
  ["Andorra té mar",0],["La Xina té més habitants que l'Índia",0],["Saturn és l'únic planeta amb anells",0],["Un any a Mart dura més que un any a la Terra",1],
  ["L'aigua salada es congela a la mateixa temperatura que la dolça",0],["Les ungles creixen més ràpid que els cabells",0],["Els pingüins tenen genolls",1],["Els koales mengen sobretot eucaliptus",1],
  ["L'ornitorinc pon ous",1],["Les abelles poden veure la llum ultraviolada",1],["El Guernica és al Museu del Prado",0],["Gaudí va morir atropellat per un tramvia",1],
  ["Montserrat Caballé era cantant d'òpera",1],["Beethoven era italià",0],["Mercè Rodoreda era pintora",0],["Els Jocs Olímpics moderns van començar el 1896",1],
  ["El Titanic es va enfonsar el 1912",1],["Colom va arribar a l'Índia",0],["La capital de l'Imperi Romà era Atenes",0],["S'han fet castells de 10 pisos",1],
  ["La sardana es balla en rotllana",1],["Sant Jordi és el 23 d'abril",1],["La Diada de Catalunya és el 12 d'octubre",0],["La Mercè és la festa major de Girona",0],
  ["El Barça va guanyar el sextet el 2009",1],["Una marató fa més de 40 km",1],["En tennis, 'love' vol dir zero",1],["El rugbi es juga amb una pilota rodona",0],
  ["Una pilota de golf té clotets",1],["WhatsApp el va crear Google",0],["El primer iPhone va sortir el 2007",1],["Pac-Man és groc",1],
  ["La pizza va néixer a Nàpols",1],["El cacauet creix sota terra",1],["El guacamole es fa amb alvocat",1],["La xocolata blanca porta cacau en pols",0],
  ["El Montsec és a la Garrotxa",0],["Tarragona té un amfiteatre romà",1],["El Delta de l'Ebre és a la Catalunya Central",0],["L'Estany de Banyoles és el llac natural més gran de Catalunya",1]
);
/* L'impostor: [paraula, paraula semblant, pistes dels bots normals, pistes del bot impostor] i la categoria que veu l'impostor */
LIAR.push(
  ['tortuga','cargol',['closca','mar','lenta'],['closca','bava','jardí']],
  ['paraigua','impermeable',['pluja','obrir','vareta'],['pluja','caputxa','botons']],
  ['bombeta','espelma',['llum','endoll','interruptor'],['llum','foc','cera']],
  ['ratolí','hàmster',['formatge','cua','trampa'],['gàbia','roda','mascota']],
  ['bruixa','mag',['escombra','olla','berruga'],['barret','conill','vareta']],
  ['cangur','koala',['bossa','salt','Austràlia'],['eucaliptus','arbre','Austràlia']],
  ['escacs','dames',['rei','alfil','torre'],['fitxes','tauler','menjar']],
  ['patinet','monopatí',['manillar','rodes','fre'],['taula','trucs','rampa']],
  ['rellotge','calendari',['agulles','hores','tictac'],['dies','mesos','paret']],
  ['vaixell','submarí',['vela','port','coberta'],['periscopi','fons','torpede']],
  ['microones','forn',['escalfar','minuts','girar'],['pastís','graus','safata']],
  ['tobogan','gronxador',['baixar','parc','relliscar'],['amunt','cadenes','parc']],
  ['ninot de neu','iglú',['pastanaga','bufanda','boles'],['gel','esquimal','casa']],
  ['futbolí','ping-pong',['barres','ninots','bar'],['raqueta','taula','xarxa']],
  ['carta','correu electrònic',['segell','sobre','bústia'],['arrova','ordinador','adjunt']],
  ['veterinari','metge',['animals','vacuna','gos'],['hospital','bata','pacient']],
  ['xurros','bunyols',['xocolata','sucre','fregits'],['Quaresma','crema','fregits']],
  ['tió','arbre de Nadal',['bastó','manta','cantar'],['boles','llums','estrella']],
  ['Park Güell','Sagrada Família',['drac','banc','trencadís'],['torres','obres','temple']],
  ['casteller','dansaire',['pinya','faixa','enxaneta'],['ball','vestit','música']]
);
Object.assign(HINT,{tortuga:'animal',paraigua:'roba',bombeta:'casa',ratolí:'animal',bruixa:'conte',cangur:'animal',escacs:'joc',patinet:'transport',rellotge:'temps',vaixell:'mar','microones':'cuina',tobogan:'parc','ninot de neu':'hivern',futbolí:'joc',carta:'missatge',veterinari:'feina',xurros:'esmorzar',tió:'Nadal','Park Güell':'Barcelona',casteller:'tradició'});
/* Dibuixa tu: paraules fàcils de dibuixar */
WORD1.push('avió','bicicleta','cavall','cotxe','gelat','guitarra','hamburguesa','lluna','ocell','ou ferrat','pastís','peix','pilota','pizza','plàtan','poma','porc','serp','sol','tren','vaixell','vaca','dinosaure','elefant','globus','ulleres','sabata','mitjó','barret','bolet','núvol','arbre','flor','casa','ampolla','tassa','porró','calçot','gegant','llamp','muntanya','illa','pont','campana','espelma','regal','nau espacial','extraterrestre','cuc','cranc','conill','gos','gat','ànec','gira-sol','pastanaga','raïm','cirera','maduixa','síndria');
/* fora repetits (la mateixa pregunta o paraula dues vegades) */
{const dedup=(a,k)=>{const s=new Set(),o=a.filter(x=>{const t=k(x);if(s.has(t))return false;s.add(t);return true});a.length=0;a.push(...o)};
 const nk=t=>String(t).toLowerCase().replace(/[‘’'"«»]/g,'').replace(/\s+/g,' ').trim();
 [QUIZ,EST,TF].forEach(a=>dedup(a,x=>nk(x[0])));dedup(WORD1,nk);dedup(LIAR,x=>[nk(x[0]),nk(x[1])].sort().join('/'));[CITY_E,CITY_M,CITY_H].forEach(a=>dedup(a,x=>nk(x[0])))}

/* proves guardades per més endavant: reflexos, memòria, qui és */
const SPARE={reflexos,memoria,quies,cursa,tir,pintura,paraules,ordena,rara,equilibri,sumo,meteorits};
let last=[],timers=new Set();
window.Minigames={
  GAMES,
  _t:{makeMaze,mazeMove,mazeDist,moleEvents,geo2n,n2geo,hav},
  iris,
  async play(list,ctx,forced){
    X=ctx;
    /* a l'atzar entre els jocs que encara no han sortit en aquesta partida; quan s'han jugat tots, torna a començar */
    const played=ctx.played||new Set();
    let pool=GAMES.filter(g=>!played.has(g.id));if(!pool.length){played.clear();pool=GAMES.filter(g=>!last.includes(g.id))}
    const g=forced?GAMES.find(x=>x.id===forced)||GAMES[0]:pool[Math.floor(Math.random()*pool.length)];
    if(!ctx.duel)played.add(g.id);
    last=[g.id,...last].slice(0,2);
    X.sfx('zone');await iris(true,g.name+'!');screen(g.name,g.desc,g.color);await iris(false);
    let skipRes;const skipP=new Promise(r=>skipRes=r);
    const doSkip=()=>{EPOCH++;stop();timers.forEach(t=>{clearTimeout(t);clearInterval(t)});timers.clear();skipRes('skip')};
    if(ctx.practice){const b=document.createElement('button');b.textContent='✖ Sortir del joc';b.id='mgSkip';b.style.cssText='position:absolute;bottom:14px;left:18px;z-index:5;min-height:44px;padding:0 18px;font-size:18px;background:#1f2d3d';b.onclick=doSkip;$('#mg').appendChild(b)}
    /* pantalla de preparació: instruccions, exemple animat i qui està llest */
    const oT=window.setTimeout,oI=window.setInterval;timers=new Set();
    /* els temporitzadors de la xarxa (mqtt/net.js) no s'han d'esborrar en sortir del joc, o el mòbil es queda sense connexió */
    const mine=()=>!/mqtt|net\.js/.test(new Error().stack||'');
    window.setTimeout=(f,ms,...a)=>{const id=oT(f,ms,...a);if(mine())timers.add(id);return id};window.setInterval=(f,ms,...a)=>{const id=oI(f,ms,...a);if(mine())timers.add(id);return id};
    let ranked;
    try{
      const r0=await Promise.race([readyScreen(g,list),skipP]);
      $('#mg').classList.toggle('show',['quiz','calcula','mesmenys','bomba','mentider','dibuixa','color','atura','mapa'].includes(g.id));list.forEach(figImg);
      if(r0!=='skip')ranked=await Promise.race([g.run(list).catch(e=>{if(e===SKIP)return'skip';throw e}),skipP]);else ranked='skip';
    }finally{window.setTimeout=oT;window.setInterval=oI}
    if(ranked==='skip'){EPOCH++;timers.forEach(t=>{clearTimeout(t);clearInterval(t)});ranked=shuffle(list);ranked.forEach(p=>p.mgLabel='—');mgAll(list,{g:'msg',msg:'Joc saltat'})}
    else{try{ranked=await tieBreak(ranked)}catch(e){if(e!==SKIP)throw e}}
    stop();await iris(true);closeScreen();iris(false);
    return ranked;
  },
  onAct(p,d){if(handler){handler(p,d);return true}return false},
  /* ---- mòbil ---- */
  phone(d,send,box){
    css();box.classList.add('mgp');
    if(d.g==='mem'){box.innerHTML=`<h2>Tria 2 cartes 🃏</h2><p style="margin:0 0 8px">Mateixa posició que a la tele</p><div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${Array.from({length:d.n},(_,i)=>`<button data-i="${i}" ${d.done[i]?'disabled style="opacity:.35;min-height:46px;padding:0;font-size:20px;background:#fff"':'style="background:#e63946;min-height:46px;padding:0"'}>${d.done[i]||''}</button>`).join('')}</div>`;
      box.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{send('pick',+b.dataset.i);b.disabled=true;b.style.opacity=.4});return}
    if(d.g==='msg'){box.innerHTML=`<h2>SambaParty</h2><p>${esc(d.msg)}</p>`;return}
    if(d.g==='die'){box.innerHTML=`<h2>Empat! 🎲</h2><p>Tira el dau per desempatar</p><button class="big" id="dieB" style="background:#7b61ff;min-height:45vh;font-size:44px">🎲 TIRA!</button>`;$('#dieB').addEventListener('pointerdown',e=>{e.preventDefault();send('roll',1);try{navigator.vibrate(40)}catch(z){}box.innerHTML='<h2>🎲</h2><p>Mira la tele!</p>'});return}
    if(d.g==='ready'){box.innerHTML=`<h2>${esc(d.name)}</h2><ol style="text-align:left;font-weight:800;line-height:1.35;padding-left:22px">${(d.how||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol><button class="big" id="rdyB" style="background:#2ec4b6">Llest!</button>`;$('#rdyB').onclick=()=>{send('ready',1);box.innerHTML='<h2>Llest!</h2><p>Esperant els altres...</p>'};return}
    if(d.g==='reflex'){
      if(d.phase==='wait'){box.innerHTML=`<h2>Reflexos</h2><p>Encara no!</p><button class="big wait" id="rb" style="background:#ff5a5f">Espera...</button>`;$('#rb').onclick=()=>{send('press',{early:true});box.innerHTML='<h2>Massa d\'hora!</h2>'}}
      else{const t0=performance.now();box.innerHTML=`<h2>ARA!</h2><button class="big" id="rb" style="background:#2ec4b6">PREM!</button>`;$('#rb').addEventListener('pointerdown',()=>{const ms=Math.round(performance.now()-t0);send('press',ms);box.innerHTML=`<h2>${ms} ms</h2><p>Mira la tele!</p>`},{once:true});try{navigator.vibrate(60)}catch(e){}}
      return;
    }
    if(d.g==='tap'){
      let n=0,total=0;box.innerHTML=`<h2>Toca, toca!</h2><p id="tc">0 / ${d.goal}</p><button class="big" id="rb" style="background:#f77f00;touch-action:manipulation">TOCA!</button>`;
      $('#rb').addEventListener('pointerdown',e=>{e.preventDefault();n++;total++;const t=$('#tc');if(t)t.textContent=total+' / '+d.goal});
      const iv=setInterval(()=>{if(!document.body.contains($('#rb'))){clearInterval(iv);return}if(n){send('tap',n);n=0}},150);
      return;
    }
    if(d.g==='simon'){
      const seq=[];box.innerHTML=`<h2>Repeteix la seqüència</h2><p id="sc">0 / ${d.n}</p><div class="grid4">${COLS.map((c,i)=>`<button data-i="${i}" style="background:${c[0]};box-shadow:0 6px 0 rgba(0,0,0,.25)" aria-label="${c[1]}"></button>`).join('')}</div>`;
      box.querySelectorAll('.grid4 button').forEach(b=>b.onclick=()=>{seq.push(+b.dataset.i);$('#sc').textContent=seq.length+' / '+d.n;try{navigator.vibrate(20)}catch(e){}if(seq.length>=d.n){send('seq',seq);box.innerHTML='<h2>Enviat!</h2><p>Mira la tele</p>'}});
      return;
    }
    if(d.g==='choice'||d.g==='quiz'){
      const LC=['#ff5a5f','#ffb400','#2ec4b6','#3a86ff','#7b61ff','#f77f00'];
      box.innerHTML=`<h2>${esc(d.title||'Tria la resposta')}</h2><div class="opts">${d.opts.map((o,i)=>`<button data-id="${esc(o.id)}" style="background:${LC[i%6]}">${esc(o.name)}</button>`).join('')}</div>`;
      box.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>send('choice',b.dataset.id));
      return;
    }
    if(d.g==='number'){
      box.innerHTML=`<h2>Calcula</h2><p>${esc(d.q)}</p><input id="nv" type="number" inputmode="numeric" placeholder="El teu número"><div class="row"><button id="nb">Enviar</button></div>`;
      $('#nb').onclick=()=>{const v=$('#nv').value.trim();if(v!=='')send('number',v)};
      return;
    }
    if(d.g==='swing'){
      box.innerHTML=`<h2>Balanceja't! 🌿</h2><p>Mira la fletxa de la tele: <b>PUJA</b> el mòbil o <b>BAIXA'l</b> al ritme de la liana. Tens 15 s.</p>
        <button id="sp" style="background:#3a86ff">Activa el moviment</button>
        <div class="row" style="margin-top:8px"><button id="pu" style="background:#2ec4b6;min-height:70px;font-size:28px">⬆ PUJA</button><button id="pd" style="background:#ff9f1c;min-height:70px;font-size:28px">⬇ BAIXA</button></div>
        <button id="sj" style="background:#ff5a5f;min-height:150px;font-size:48px;width:100%;margin-top:10px;touch-action:manipulation">SALTA!</button>`;
      let acc=0,lastB=null;
      /* inclinar el mòbil amunt / avall (beta); sense sensor, els botons PUJA / BAIXA */
      const on=e=>{const b=e.beta;if(b==null)return;if(lastB!=null){const dl=b-lastB;if(Math.abs(dl)<40)acc+=dl}lastB=b};
      const start=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){if(await DeviceOrientationEvent.requestPermission()!=='granted')throw 0}window.addEventListener('deviceorientation',on);$('#sp').textContent='Moviment activat! ✔';$('#sp').style.background='#2ec4b6'}catch(e){$('#sp').textContent='Sense moviment: fes servir PUJA / BAIXA'}};
      $('#sp').onclick=start;if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission!=='function')start();
      $('#pu').addEventListener('pointerdown',e=>{e.preventDefault();acc+=15});$('#pd').addEventListener('pointerdown',e=>{e.preventDefault();acc-=15});
      $('#sj').addEventListener('pointerdown',e=>{e.preventDefault();send('jump',1);if(navigator.vibrate)navigator.vibrate(60);$('#sj').disabled=true;$('#sj').textContent='🌿'});
      const iv=setInterval(()=>{if(!document.body.contains($('#sj'))){clearInterval(iv);window.removeEventListener('deviceorientation',on);return}if(acc){send('pmv',Math.round(acc));acc=0}},100);
      return;
    }
    if(d.g==='tilt'){
      let v=0,keys=0;const has='DeviceOrientationEvent' in window;
      box.innerHTML=`<h2>${esc(d.title)}</h2><p>${esc(d.sub||'')}</p>${d.wheel?'<svg id="twh" viewBox="0 0 100 100" style="display:block;width:130px;margin:0 auto 8px;transition:transform .08s"><circle cx="50" cy="50" r="42" fill="none" stroke="#1f2d3d" stroke-width="10"/><circle cx="50" cy="50" r="9" fill="#1f2d3d"/><path d="M50 50L12 44M50 50L88 44M50 50L50 90" stroke="#1f2d3d" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="8" r="5" fill="#ff5a5f"/></svg>':''}<button id="tp" hidden>Moviment</button><p style="font-size:14px;opacity:.8">Si no funciona el moviment, mantén premudes les fletxes:</p><div class="row"><button id="tl" style="min-height:90px;font-size:34px">◀</button><button id="tr" style="min-height:90px;font-size:34px">▶</button></div><div id="tbar" style="height:14px;border-radius:9px;background:#e6edf0;margin-top:12px;position:relative"><i id="tdot" style="position:absolute;top:-4px;left:50%;width:22px;height:22px;border-radius:50%;background:#ff5a5f;transform:translateX(-50%)"></i></div>`;
      /* inclinació amb la gravetat (acceleròmetre): estable encara que aguantis el mòbil dret o pla; es calibra al començar */
      let zero=null,flip=null;
      const onM=e=>{if(keys)return;const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
        if(flip==null)flip=(a.z||0)<-3?-1:1; /* iOS dona els eixos amb el signe girat */
        const ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0;
        let raw=ang===90?a.y:(ang===-90||ang===270)?-a.y:-a.x;raw*=flip; /* positiu = dreta */
        if(zero==null)zero=Math.max(-2,Math.min(2,raw));raw-=zero;
        let t=raw/(d.wheel?4.2:3.4);if(Math.abs(t)<.06)t=0;t=Math.max(-1,Math.min(1,t));v=v*.35+t*.65};
      const go=()=>{window.addEventListener('devicemotion',onM);$('#tp').textContent='Moviment activat!';$('#tp').style.background='#2ec4b6'};
      const start=async()=>{try{if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission==='function'){const r=await DeviceMotionEvent.requestPermission();if(r!=='granted')throw 0}go()}catch(e){$('#tp').textContent='Sense moviment: fes servir les fletxes'}};
      /* sense demanar permís: on el sensor va sol (Android) s'activa; si no, fletxes */
      if(typeof DeviceMotionEvent!=='undefined'&&typeof DeviceMotionEvent.requestPermission!=='function')go();
      const hold=(b,val)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();keys=val;v=val});['pointerup','pointerleave','pointercancel'].forEach(t=>b.addEventListener(t,()=>{if(keys===val){keys=0;v=0}}))};
      hold($('#tl'),-1);hold($('#tr'),1);
      const iv=setInterval(()=>{if(!document.body.contains($('#tdot'))){clearInterval(iv);window.removeEventListener('devicemotion',onM);return}$('#tdot').style.left=(50+v*45)+'%';const wh=$('#twh');if(wh)wh.style.transform=`rotate(${v*70}deg)`;send('tilt',Math.round(v*100)/100)},50);
      return;
    }
    if(d.g==='aim'){
      let ax=.5,ay=.5;
      box.innerHTML=`<h2>Tir de cocos</h2><p>Mou el dit pel quadre per apuntar</p><div id="pad" style="position:relative;width:100%;aspect-ratio:4/3;border-radius:22px;background:linear-gradient(#7fd6f5,#c8f0fc);touch-action:none;border:4px solid #1f2d3d"><i id="cross" style="position:absolute;width:36px;height:36px;border:4px solid #ff5a5f;border-radius:50%;transform:translate(-50%,-50%);left:50%;top:50%"></i></div><button id="fire" class="big" style="background:#f77f00;margin-top:12px;min-height:110px;touch-action:manipulation">DISPARA!</button>`;
      const pad=$('#pad'),cr=$('#cross');
      const mv=e=>{const r=pad.getBoundingClientRect();ax=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));ay=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));cr.style.left=ax*100+'%';cr.style.top=ay*100+'%'};
      pad.addEventListener('pointerdown',e=>{pad.setPointerCapture(e.pointerId);mv(e)});pad.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')mv(e)});
      $('#fire').addEventListener('pointerdown',e=>{e.preventDefault();send('shot',1);try{navigator.vibrate(25)}catch(x){}});
      let lx=-1,ly=-1;const iv=setInterval(()=>{if(!document.body.contains(pad)){clearInterval(iv);return}if(ax!==lx||ay!==ly){lx=ax;ly=ay;send('aim',[Math.round(ax*1000)/1000,Math.round(ay*1000)/1000])}},70);
      return;
    }
    if(d.g==='drawer'){
      let col='#1f2d3d',buf=[],nw=true;
      const cols=['#1f2d3d','#ff5a5f','#3a86ff','#2ec4b6','#ffb400','#8a5a2b'];
      box.innerHTML=`<h2>Dibuixa: ${esc(d.word.toUpperCase())}</h2><p style="font-size:14px">No escriguis lletres! Els altres ho han d'endevinar</p><canvas id="pc" width="600" height="400" style="width:100%;aspect-ratio:3/2;background:#fffdf6;border-radius:18px;border:3px solid #1f2d3d;touch-action:none"></canvas><div class="row">${cols.map(c=>`<button data-c="${c}" style="background:${c};min-height:48px;padding:0"></button>`).join('')}<button id="pclr" class="alt" style="min-height:48px">Esborra</button></div>`;
      const c=$('#pc'),g=c.getContext('2d');g.lineCap='round';g.lineJoin='round';g.lineWidth=8;let last=null;
      const pos=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
      c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);last=pos(e);nw=true;buf=[last]});
      c.addEventListener('pointermove',e=>{if(!last)return;const p=pos(e);g.strokeStyle=col;g.beginPath();g.moveTo(last[0]*600,last[1]*400);g.lineTo(p[0]*600,p[1]*400);g.stroke();last=p;buf.push([Math.round(p[0]*1000)/1000,Math.round(p[1]*1000)/1000])});
      c.addEventListener('pointerup',()=>{last=null});
      box.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c});
      $('#pclr').onclick=()=>{g.clearRect(0,0,600,400);send('stroke',{clear:1})};
      const iv=setInterval(()=>{if(!document.body.contains(c)){clearInterval(iv);return}if(buf.length>1||(buf.length&&nw)){send('stroke',{c:col,w:8,n:nw,p:buf});nw=false;buf=last?[buf[buf.length-1]]:[]}},90);
      return;
    }
    if(d.g==='order'){
      const sel=[];
      const draw=()=>{box.innerHTML=`<h2>${esc(d.title)}</h2><p>Toca-les en ordre (toca-la un altre cop per treure-la)</p><div class="opts">${d.items.map(it=>{const k=sel.indexOf(it.id);return`<button data-id="${esc(it.id)}" style="background:${k<0?'#3a86ff':'#2ec4b6'};display:flex;align-items:center;gap:10px;justify-content:center"><b style="display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.3)">${k<0?'':k+1}</b>${esc(it.name)}</button>`}).join('')}</div><div class="row"><button id="osend" ${sel.length<d.items.length?'disabled style="opacity:.5"':''}>Enviar</button></div>`;
        box.querySelectorAll('.opts button').forEach(b=>b.onclick=()=>{const id=b.dataset.id,k=sel.indexOf(id);if(k<0)sel.push(id);else sel.splice(k,1);try{navigator.vibrate(15)}catch(e){}draw()});
        $('#osend').onclick=()=>{if(sel.length===d.items.length)send('order',sel)}};
      draw();return;
    }
    if(d.g==='color'){
      let c=[180,60,50];const ct0=Date.now(),secs=d.secs||22;
      box.innerHTML=`<h2>Pinta el color</h2><p>Mou les barres fins que sigui igual que el de la tele</p><div id="csw" style="height:150px;border-radius:26px;border:4px solid #1f2d3d;margin-bottom:12px"></div>
        <label style="font-weight:800">To<input id="ch" type="range" class="crng" min="0" max="359" value="180" style="width:100%;height:44px;background:linear-gradient(90deg,hsl(0 80% 50%),hsl(60 80% 50%),hsl(120 80% 50%),hsl(180 80% 50%),hsl(240 80% 50%),hsl(300 80% 50%),hsl(359 80% 50%));border-radius:12px"></label>
        <label style="font-weight:800">Intensitat<input id="cs" type="range" class="crng" min="0" max="100" value="60" style="width:100%;height:44px"></label>
        <label style="font-weight:800">Llum<input id="cl" type="range" class="crng" min="0" max="100" value="50" style="width:100%;height:44px"></label>
        <div class="row"><button id="csend">Enviar</button></div>`;
      let lp=0;const up=()=>{c=[+$('#ch').value,+$('#cs').value,+$('#cl').value];if(Date.now()-lp>250){lp=Date.now();send('cprev',c)}$('#csw').style.background=`hsl(${c[0]} ${c[1]}% ${c[2]}%)`;$('#cs').style.background=`linear-gradient(90deg,hsl(${c[0]} 0% ${c[2]}%),hsl(${c[0]} 100% ${c[2]}%))`;$('#cl').style.background=`linear-gradient(90deg,#000,hsl(${c[0]} ${c[1]}% 50%),#fff)`};
      if(!$('#crngCss')){const st=document.createElement('style');st.id='crngCss';st.textContent='.mgp input.crng{-webkit-appearance:none;appearance:none;height:40px;border-radius:14px;border:3px solid #1f2d3d;padding:0;margin:6px 0 12px}.mgp input.crng::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:46px;border-radius:12px;background:#fff;border:4px solid #1f2d3d}.mgp input.crng::-moz-range-thumb{width:30px;height:42px;border-radius:12px;background:#fff;border:4px solid #1f2d3d}';document.head.appendChild(st)}
      ['#ch','#cs','#cl'].forEach(s=>$(s).addEventListener('input',up));up();
      let sentC=false;$('#csend').onclick=()=>{if(sentC)return;sentC=true;send('color',c)};
      box.insertAdjacentHTML('afterbegin','<div id="ccd" style="float:right;font:400 34px \'Lilita One\'"></div>');
      const civ=setInterval(()=>{const e=$('#ccd');if(!e){clearInterval(civ);return}const l=Math.max(0,Math.ceil(secs-(Date.now()-ct0)/1000));e.textContent=l+' s';e.style.color=l<=5?'#ff5a5f':'';if(l<=5&&l>0){try{navigator.vibrate(60)}catch(x){}}if(l<=2&&!sentC){sentC=true;send('color',c)}if(l<=0)clearInterval(civ)},1000);
      return;
    }
    if(d.g==='tilt2'){
      /* joystick "flotant": allà on poses el dit és el centre; es mou amb el dit i envia sovint */
      let x=0,y=0,base=null,touch=null,tiltOn=false,ox=0,oy=0;
      const R0=Math.min(innerWidth*.22,110);
      box.innerHTML=`<h2>${esc(d.title)}</h2><p style="font-size:15px">${esc(d.sub||'')}</p>${d.joy?'':'<button id="tp" style="width:100%;min-height:52px;background:#19b5c9">Activa la inclinació</button>'}
        <div id="pad" style="position:relative;height:min(56vh,460px);margin-top:10px;border-radius:24px;background:repeating-linear-gradient(45deg,#eef3f5 0 16px,#e6edf0 16px 32px);border:3px dashed #b9c6cf;touch-action:none;overflow:hidden">
          <div id="jb" style="position:absolute;left:50%;top:50%;width:${R0*2}px;height:${R0*2}px;margin:-${R0}px 0 0 -${R0}px;border-radius:50%;background:radial-gradient(#dfe7ec,#c4d0d8);border:4px solid #1f2d3d;opacity:.55"></div>
          <div id="knob" style="position:absolute;left:50%;top:50%;width:${R0*.9}px;height:${R0*.9}px;margin:-${R0*.45}px 0 0 -${R0*.45}px;border-radius:50%;background:#ff5a5f;border:5px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.25)"></div>
          <p style="position:absolute;bottom:6px;left:0;right:0;text-align:center;font-size:13px;opacity:.7">Posa el dit on vulguis d'aquesta zona i arrossega'l</p></div>`;
      const pad=$('#pad'),kn=$('#knob'),jb=$('#jb');
      const on=e=>{if(e.gamma==null)return;if(!base)base={b:e.beta||0,g:e.gamma||0};tiltOn=true;if(touch!==null)return;x=clamp(((e.gamma||0)-base.g)/22,-1,1);y=clamp(((e.beta||0)-base.b)/22,-1,1)};
      if(!d.joy){const tp=$('#tp');const start=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')throw 0}window.addEventListener('deviceorientation',on);base=null;tp.textContent='Inclinació activada (toca per recalibrar)';tp.style.background='#2ec4b6'}catch(e){tp.textContent='Sense inclinació: fes servir el dit'}};tp.onclick=start}
      let lx=9,ly=9,lt=0;
      const push=force=>{const rx=Math.round(x*100)/100,ry=Math.round(y*100)/100;const now=performance.now();if(force||((rx!==lx||ry!==ly)&&now-lt>45)||now-lt>300){lx=rx;ly=ry;lt=now;send('mv',[rx,ry])}};
      const show=()=>{const pr=pad.getBoundingClientRect();if(touch!==null){jb.style.left=(ox-pr.left)+'px';jb.style.top=(oy-pr.top)+'px';kn.style.left=(ox-pr.left+x*R0)+'px';kn.style.top=(oy-pr.top+y*R0)+'px'}else{jb.style.left='50%';jb.style.top='50%';kn.style.left=`calc(50% + ${x*R0}px)`;kn.style.top=`calc(50% + ${y*R0}px)`}};
      const mv=e=>{let dx=(e.clientX-ox)/R0,dy=(e.clientY-oy)/R0;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m}if(m<.12){dx=0;dy=0}x=dx;y=dy;show();push()};
      pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);touch=e.pointerId;ox=e.clientX;oy=e.clientY;x=0;y=0;show();try{navigator.vibrate(10)}catch(z){}});
      pad.addEventListener('pointermove',e=>{if(e.pointerId===touch)mv(e)});
      ['pointerup','pointercancel'].forEach(t=>pad.addEventListener(t,e=>{if(e.pointerId!==touch)return;touch=null;if(!tiltOn){x=0;y=0}show();push(true)}));
      const iv=setInterval(()=>{if(!document.body.contains(pad)){clearInterval(iv);window.removeEventListener('deviceorientation',on);return}if(tiltOn&&touch===null)show();push()},60);
      return;
    }
    if(d.g==='pen'){
      if(d.role==='shoot'){box.innerHTML=`<h2>Xutes contra ${esc(d.vs)}</h2><p>Tria on vols xutar (tal com es veu a la tele)</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px;border:8px solid #fff;border-bottom:none;box-shadow:0 0 0 3px #1f2d3d;background:repeating-linear-gradient(90deg,#3cae55 0 20px,#36a04d 20px 40px);border-radius:10px 10px 0 0">${Array.from({length:9},(_,i)=>`<button data-z="${i}" style="aspect-ratio:1.4;min-height:0;font-size:30px;background:rgba(255,255,255,.25);border:2px dashed #fff">⚽</button>`).join('')}</div>`;
        box.querySelectorAll('button[data-z]').forEach(b=>b.onclick=()=>{send('pen',+b.dataset.z);box.innerHTML='<h2>Xut! ⚽</h2><p>Mira la tele</p>'});return}
      box.innerHTML=`<h2>Ets el porter contra ${esc(d.vs)}</h2><p>Cap a on et llances? (tal com es veu a la tele)</p><div class="row" style="gap:10px"><button data-c="0" style="min-height:140px;font-size:44px">⬅️</button><button data-c="1" style="min-height:140px;font-size:44px">⬆️</button><button data-c="2" style="min-height:140px;font-size:44px">➡️</button></div>`;
      box.querySelectorAll('button[data-c]').forEach(b=>b.onclick=()=>{send('pen',+b.dataset.c);box.innerHTML='<h2>🧤 Preparat!</h2><p>Mira la tele</p>'});return;
    }
    if(d.g==='bowl'){
      let ph=0,aim=0,pow=0;const t0=performance.now();
      box.innerHTML=`<h2>Et toca tirar! 🎳</h2><p id="bh">1) Toca quan la fletxa apunti on vols</p><div id="bl" style="position:relative;height:60px;border-radius:12px;background:linear-gradient(90deg,#3a3f4a 0 6%,#e7b87a 6% 94%,#3a3f4a 94%)"><div id="ba" style="position:absolute;top:4px;font-size:40px;transform:translateX(-50%)">⬆️</div></div>
        <div style="position:relative;height:40px;margin-top:16px;border-radius:12px;background:linear-gradient(90deg,#2ec4b6,#ffd166,#ff5a5f)"><i id="bp" style="position:absolute;top:-6px;width:10px;height:52px;border-radius:5px;background:#1f2d3d;left:0"></i></div>
        <button id="bb" class="big" style="margin-top:16px;background:#3a86ff">FIXA!</button>`;
      let lt=0;const loop=()=>{if(ph>1||!document.body.contains($('#bb')))return;const t=(performance.now()-t0)/1000;
        if(ph===0){aim=Math.asin(Math.sin(t*7))*2/Math.PI*.95; /* velocitat constant i ràpida: costa més clavar el mig */$('#ba').style.left=(50+aim*44)+'%';if(performance.now()-lt>90){lt=performance.now();send('baim',Math.round(aim*100)/100)}}
        else{pow=(Math.sin((t-pt)*8-Math.PI/2)+1)/2;$('#bp').style.left=`calc(${pow*100}% - 5px)`;if(performance.now()-lt>90){lt=performance.now();send('bpow',Math.round(pow*100)/100)}}requestAnimationFrame(loop)};let pt=0;
      $('#bb').addEventListener('pointerdown',e=>{e.preventDefault();if(ph===0){ph=1;pt=(performance.now()-t0)/1000;send('baim',Math.round(aim*100)/100);$('#bh').textContent='2) Ara la força: toca quan sigui al màxim (vermell)';$('#bb').style.background='#ff5a5f'}else if(ph===1){ph=2;send('bowl',[Math.round(aim*100)/100,Math.round(pow*100)/100]);box.innerHTML='<h2>Allà va! 🎳</h2><p>Mira la tele</p>'}});
      requestAnimationFrame(loop);return;
    }
    if(d.g==='stopwatch'){
      const t0=performance.now();let done=false;
      box.innerHTML=`<h2>Atura a ${String(d.target).replace('.',',')} s</h2><p>Mira la tele i compta. Prem quan creguis que hi ets!</p><button id="swb" class="big" style="background:#ff5a5f;min-height:55vh;font-size:54px;touch-action:manipulation">PARA!</button>`;
      const fin=()=>{if(done)return;done=true;send('swstop',Math.round(performance.now()-t0));try{navigator.vibrate(40)}catch(x){}box.innerHTML='<h2>Aturat!</h2><p>Mira la tele per saber com t\'ha anat</p>'};
      $('#swb').addEventListener('pointerdown',e=>{e.preventDefault();fin()});
      setTimeout(()=>{if(!done)fin()},(d.target+10)*1000);
      return;
    }
    if(d.g==='run'){
      let dist=0,hold=false,tiltRun=false,base=null,ended=false,last=performance.now();const t0=performance.now();
      box.innerHTML=`<h2>Atura't als ${d.target} metres</h2><p style="font-size:15px">Mentre inclines el mòbil endavant (o mantens premut el botó) corres a ritme constant. Quan creguis que ets a ${d.target} m, prem <b>HE ARRIBAT</b>.</p>
        <button id="rtilt" hidden></button>
        <div id="rst" style="font:400 40px 'Lilita One';text-align:center;margin:10px 0">🧍 Quiet</div>
        <button id="rhold" class="big" style="background:#f77f00;touch-action:none;user-select:none">MANTÉN PER CÓRRER</button>
        <div class="row"><button id="rend" style="background:#2ec4b6;min-height:64px;font-size:22px">HE ARRIBAT!</button></div>`;
      const on=e=>{if(e.beta==null)return;if(base==null)base=e.beta;tiltRun=Math.abs(e.beta-base)>22};
      const en=async()=>{try{if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){const r=await DeviceOrientationEvent.requestPermission();if(r!=='granted')throw 0}base=null;window.addEventListener('deviceorientation',on);$('#rtilt').textContent='Inclinació activada (aguanta el mòbil recte i inclina per córrer)';$('#rtilt').style.background='#2ec4b6'}catch(x){$('#rtilt').textContent='Sense inclinació: fes servir el botó'}};
      if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission!=='function')en(); /* sense demanar permís */
      const hb=$('#rhold');hb.addEventListener('pointerdown',e=>{e.preventDefault();hb.setPointerCapture(e.pointerId);hold=true});['pointerup','pointercancel','pointerleave'].forEach(t=>hb.addEventListener(t,()=>{hold=false}));
      const end=()=>{if(ended)return;ended=true;window.removeEventListener('deviceorientation',on);send('runend',Math.round(dist*10)/10);box.innerHTML='<h2>Has parat!</h2><p>Mira la tele per veure on ets</p>'};
      $('#rend').onclick=end;
      let ls=0;const loop=()=>{if(ended||!document.body.contains(hb))return;const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;const r=hold||tiltRun;if(r)dist+=d.speed*dt;
        const s=$('#rst');if(s)s.textContent=r?'🏃 Corrent...':'🧍 Quiet';
        if(now-ls>200){ls=now;send('dist',[Math.round(dist*10)/10,r?1:0])}
        if(now-t0>d.secs*1000){end();return}requestAnimationFrame(loop)};requestAnimationFrame(loop);
      return;
    }
    if(d.g==='arrows'){
      const rot=d.rot||0;let hold=null,iv=null;
      box.innerHTML=`<h2>Laberint ${rot?'<span style="color:#3a86ff">🌀 controls girats!</span>':''}</h2><p style="font-size:15px">Arriba al centre. Mantén premuda una fletxa per caminar.</p>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:min(86vw,340px);margin:18px auto;touch-action:none">${['','↑','','←','','→','','↓',''].map((a,i)=>a?`<button data-k="${{'↑':0,'→':1,'↓':2,'←':3}[a]}" style="aspect-ratio:1;font-size:54px;min-height:0;padding:0;background:#3a86ff">${a}</button>`:`<div style="display:grid;place-items:center;font-size:30px">${i===4&&rot?'🌀':''}</div>`).join('')}</div>`;
      box.querySelectorAll('button[data-k]').forEach(b=>{const k=+b.dataset.k;
        b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);send('dir',k);clearInterval(iv);hold=k;b.style.background='#ffd166';iv=setInterval(()=>{if(!document.body.contains(b)){clearInterval(iv);return}send('dir',k)},190)});
        ['pointerup','pointercancel'].forEach(t=>b.addEventListener(t,()=>{if(hold===k){clearInterval(iv);hold=null}b.style.background='#3a86ff'}))});
      return;
    }
    if(d.g==='maze'){
      const open=makeMaze(d.seed,d.c,d.r),goal=d.c*d.r-1;let cur=0,armed=false,done=false;const t0=Date.now();
      box.innerHTML=`<h2>Laberint</h2><p style="font-size:15px">Posa el dit a la sortida <b style="color:#2ec4b6">verda</b> i arrossega'l fins a la <b style="color:#e0a000">groga</b> sense tocar les parets</p><canvas id="mzc" style="width:100%;touch-action:none;background:#fffdf6;border-radius:14px;border:3px solid #1f2d3d"></canvas><div id="mzm" style="text-align:center;font:400 22px 'Lilita One';min-height:28px"></div>`;
      const cv=$('#mzc'),wpx=Math.min(box.clientWidth||340,520),cs=Math.floor(wpx/d.c);cv.width=cs*d.c+8;cv.height=cs*d.r+8;cv.style.aspectRatio=cv.width+'/'+cv.height;
      const g=cv.getContext('2d'),trail=[0],msg=t=>{const m=$('#mzm');if(m)m.textContent=t};
      const draw=(flash)=>{g.fillStyle=flash?'#ffd6d6':'#fffdf6';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#2ec4b6';g.fillRect(6,6,cs-4,cs-4);g.fillStyle='#ffd166';g.fillRect(4+(d.c-1)*cs+2,4+(d.r-1)*cs+2,cs-4,cs-4);
        g.strokeStyle='rgba(58,134,255,.55)';g.lineWidth=cs*.32;g.lineCap='round';g.lineJoin='round';g.beginPath();trail.forEach((a,i)=>{const x=4+(a%d.c+.5)*cs,y=4+(((a/d.c)|0)+.5)*cs;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
        drawMaze(g,open,d.c,d.r,4,4,cs,Math.max(3,cs*.09));const x=4+(cur%d.c+.5)*cs,y=4+(((cur/d.c)|0)+.5)*cs;g.beginPath();g.arc(x,y,cs*.28,0,Math.PI*2);g.fillStyle='#ff5a5f';g.fill()};
      draw();msg('Toca la casella verda per començar');
      const cellAt=e=>{const r=cv.getBoundingClientRect(),sx=cv.width/r.width,px=(e.clientX-r.left)*sx-4,py=(e.clientY-r.top)*sx-4;return{px,py,cx:px/cs,cy:py/cs}};
      const crash=()=>{cur=0;trail.length=0;trail.push(0);armed=false;send('crash',1);send('mp',0);try{navigator.vibrate([60,40,60])}catch(x){}draw(true);msg('💥 Paret! Torna a la sortida verda');setTimeout(()=>{if(!done)draw()},250)};
      cv.addEventListener('pointerdown',e=>{if(done)return;cv.setPointerCapture(e.pointerId);const p=cellAt(e),i=Math.floor(p.cy)*d.c+Math.floor(p.cx);if(i===cur){armed=true;msg('Endavant!')}else msg(cur===0?'Comença a la casella verda':'Posa el dit on és el punt vermell')});
      cv.addEventListener('pointermove',e=>{if(!armed||done)return;const p=cellAt(e);if(p.cx<0||p.cy<0||p.cx>=d.c||p.cy>=d.r){crash();return}
        const fx=Math.floor(p.cx),fy=Math.floor(p.cy),i=fy*d.c+fx;if(i===cur)return;
        const inx=p.cx-fx,iny=p.cy-fy;if(Math.min(inx,1-inx,iny,1-iny)<.12)return; /* encara al límit: no decidim */
        if(mazeMove(open,d.c,cur,i)){cur=i;const k=trail.indexOf(i);if(k>=0)trail.length=k+1;else trail.push(i);send('mp',cur);draw();
          if(cur===goal){done=true;send('mazedone',Date.now()-t0);box.innerHTML='<h2>Has sortit! 🎉</h2><p>Mira la tele</p>';try{navigator.vibrate(120)}catch(x){}}}
        else crash()});
      cv.addEventListener('pointerup',()=>{armed=false;if(!done&&cur!==0)msg('Torna a posar el dit al punt vermell')});
      return;
    }
    if(d.g==='moles'){
      const ev=moleEvents(d.seed,d.secs);let score=0,ended=false;const t0=performance.now(),act=new Array(9).fill(null);
      box.innerHTML=`<h2>Talps! <span id="mls" style="float:right">0</span></h2><p style="font-size:14px">🐹 +1 · ⭐ +3 · 💣 −3</p><div id="mlg" style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;touch-action:manipulation">${Array.from({length:9},(_,i)=>`<button data-h="${i}" style="aspect-ratio:1;border-radius:50%;background:radial-gradient(#5e3d27 55%,#8a5a2b 56%);font-size:52px;padding:0;min-height:0;box-shadow:inset 0 -6px 0 rgba(0,0,0,.3)"></button>`).join('')}</div><div id="mlt" style="text-align:center;font:400 22px 'Lilita One';margin-top:8px">${d.secs} s</div>`;
      const btn=[...box.querySelectorAll('#mlg button')];
      const set=(h,e)=>{act[h]=e;btn[h].textContent=e?(e.type==='bomb'?'💣':e.type==='gold'?'⭐':'🐹'):''};
      btn.forEach(b=>b.addEventListener('pointerdown',ev2=>{ev2.preventDefault();if(ended)return;const h=+b.dataset.h,e=act[h];if(!e)return;
        if(e.type==='bomb'){score-=3;try{navigator.vibrate([80,40,80])}catch(x){}b.style.background='#ff5a5f';setTimeout(()=>b.style.background='',250)}else{score+=e.type==='gold'?3:1;try{navigator.vibrate(20)}catch(x){}}
        e.hit=1;set(h,null);$('#mls').textContent=score;send('mhit',[h,e.type]);send('mscore',score)}));
      let i0=0;const loop=()=>{if(ended||!document.body.contains(btn[0]))return;const t=performance.now()-t0;
        while(i0<ev.length&&ev[i0].t<=t){const e=ev[i0++];set(e.h,e)}
        act.forEach((e,h)=>{if(e&&t>e.t+e.dur)set(h,null)});
        const m=$('#mlt');if(m)m.textContent=Math.max(0,Math.ceil(d.secs-t/1000))+' s';
        if(t>d.secs*1000){ended=true;send('mscore',score);box.innerHTML=`<h2>Temps!</h2><p>Has fet ${score} punts. Mira la tele</p>`;return}requestAnimationFrame(loop)};
      requestAnimationFrame(loop);
      return;
    }
    if(d.g==='duel'){
      let n=0;box.innerHTML=`<h2>Duel contra ${esc(d.vs)}!</h2><p>Toca tan ràpid com puguis per estirar la corda</p><button class="big" id="db" style="background:#ff5a5f;min-height:52vh;font-size:44px;touch-action:manipulation">TOCA!</button>`;
      const b=$('#db');b.addEventListener('pointerdown',e=>{e.preventDefault();n++;b.style.transform='scale(.97)';setTimeout(()=>b.style.transform='',60)});
      const iv=setInterval(()=>{if(!document.body.contains(b)){clearInterval(iv);return}if(n){send('tap',n);n=0}},120);
      return;
    }
    if(d.g==='map'){
      let pin=null,sent=false,sc=1,tx=0,ty=0;const ptrs=new Map();let pinch=null,pan=null,down=null;
      box.innerHTML=`<h2>On és ${esc(d.city)}?</h2><p style="font-size:14px">Fes zoom amb dos dits (o amb + i −), arrossega per moure't i toca per marcar</p>
        <div id="mpb" style="position:relative;width:100%;height:min(58vh,520px);border-radius:14px;overflow:hidden;border:3px solid #1f2d3d;touch-action:none;background:#7fcbe8"><div id="mpi" style="position:absolute;left:0;top:0;transform-origin:0 0"><img src="${MAPV.img}" alt="" style="width:100%;height:100%;display:block;pointer-events:none"><i id="mpp" style="display:none;position:absolute;width:20px;height:20px;border-radius:50%;background:#ff5a5f;border:3px solid #fff;box-shadow:0 0 0 2px #1f2d3d;transform:translate(-50%,-50%)"></i></div></div>
        <div class="row"><button id="mzo" style="min-height:52px;font-size:28px;flex:0 0 64px">−</button><button id="mzi" style="min-height:52px;font-size:28px;flex:0 0 64px">+</button><button id="mpok" disabled style="opacity:.5;min-height:52px;font-size:22px">Confirmar</button></div>`;
      const mb=$('#mpb'),mi=$('#mpi'),pp=$('#mpp'),ok=$('#mpok');
      const BH=mb.clientHeight,MW=BH*MAPV.W/MAPV.H;mi.style.width=MW+'px';mi.style.height=BH+'px';tx=(mb.clientWidth-MW)/2;
      const apply=()=>{const W=mb.clientWidth,H=mb.clientHeight;sc=clamp(sc,1,12);tx=clamp(tx,W-MW*sc,0);ty=clamp(ty,H-BH*sc,0);mi.style.transform=`translate(${tx}px,${ty}px) scale(${sc})`;pp.style.transform=`translate(-50%,-50%) scale(${1/sc})`};
      const zoomAt=(f,cx,cy)=>{const ns=clamp(sc*f,1,12);tx=cx-(cx-tx)*ns/sc;ty=cy-(cy-ty)*ns/sc;sc=ns;apply()};
      $('#mzi').onclick=()=>zoomAt(1.8,mb.clientWidth/2,mb.clientHeight/2);$('#mzo').onclick=()=>zoomAt(1/1.8,mb.clientWidth/2,mb.clientHeight/2);
      const loc=e=>{const r=mb.getBoundingClientRect();return{x:e.clientX-r.left-mb.clientLeft,y:e.clientY-r.top-mb.clientTop}};
      mb.addEventListener('pointerdown',e=>{e.preventDefault();mb.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,loc(e));
        if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),s:sc,tx,ty,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};down=null;pan=null}
        else if(ptrs.size===1){const q=loc(e);down={x:q.x,y:q.y,t:Date.now()};pan={x:q.x,y:q.y,tx,ty}}});
      mb.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,loc(e));
        if(pinch&&ptrs.size>=2){const [a,b]=[...ptrs.values()],dd=Math.hypot(a.x-b.x,a.y-b.y),ns=clamp(pinch.s*dd/pinch.d,1,12),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
          tx=mx-(pinch.mx-pinch.tx)*ns/pinch.s;ty=my-(pinch.my-pinch.ty)*ns/pinch.s;sc=ns;apply()}
        else if(pan&&ptrs.size===1){const q=loc(e);if(down&&Math.hypot(q.x-down.x,q.y-down.y)>8)down=null;if(!down){tx=pan.tx+(q.x-pan.x);ty=pan.ty+(q.y-pan.y);apply()}}});
      const up=e=>{if(!ptrs.has(e.pointerId))return;ptrs.delete(e.pointerId);
        if(down&&ptrs.size===0&&!sent&&Date.now()-down.t<600){pin=[clamp((down.x-tx)/sc/MW,0,1),clamp((down.y-ty)/sc/BH,0,1)];pp.style.display='block';pp.style.left=pin[0]*100+'%';pp.style.top=pin[1]*100+'%';ok.disabled=false;ok.style.opacity=1}
        if(ptrs.size<2)pinch=null;if(ptrs.size===1){const q=[...ptrs.values()][0];pan={x:q.x,y:q.y,tx,ty}}else pan=null;down=null};
      ['pointerup','pointercancel'].forEach(t=>mb.addEventListener(t,up));
      ok.onclick=()=>{if(!pin||sent)return;sent=true;send('map',pin.map(v=>Math.round(v*100000)/100000))};
      apply();
      return;
    }
    if(d.g==='chain'){
      const words=[];let sent=false;const t0=Date.now();
      const draw=()=>{box.innerHTML=`<h2>${esc(d.a)} → … → ${esc(d.b)}</h2><p id="ct">${d.secs}s</p><div style="font:400 20px 'Lilita One';margin:6px 0 12px;line-height:1.5">${[d.a,...words].map(esc).join(' → ')} → <span style="opacity:.5">${esc(d.b)}</span></div><input id="cw" autocomplete="off" autocapitalize="off" placeholder="Següent paraula"><div class="row"><button id="ca">Afegir</button><button id="cu" class="alt">Desfer</button></div><div class="row"><button id="cs" style="background:#2ec4b6">Arribo a ${esc(d.b)}!</button></div>`;
        const add=()=>{const v=$('#cw').value.trim();if(v&&words.length<12){words.push(v);send('prog',words.length);draw();$('#cw').focus()}};
        $('#ca').onclick=add;$('#cw').addEventListener('keydown',e=>{if(e.key==='Enter')add()});
        $('#cu').onclick=()=>{words.pop();send('prog',words.length);draw()};
        $('#cs').onclick=()=>{if(sent)return;sent=true;send('chain',words);box.innerHTML='<h2>Cadena enviada!</h2><p>'+[d.a,...words,d.b].map(esc).join(' → ')+'</p>'};
        $('#cw').focus();
      };
      draw();
      const iv=setInterval(()=>{const e=$('#ct');if(!e){clearInterval(iv);return}const l=Math.max(0,d.secs-Math.floor((Date.now()-t0)/1000));e.textContent=l+'s';if(!l&&!sent){sent=true;send('chain',words);clearInterval(iv)}},500);
      return;
    }
    if(d.g==='word'){
      box.innerHTML=`<h2>${esc(d.title)}</h2><p>${esc(d.sub||'')}</p><input id="txv" autocomplete="off" autocapitalize="off" maxlength="30" placeholder="Una paraula"><div class="row"><button id="tb">Enviar</button></div><div class="msg" id="tm"></div>`;
      const go=()=>{const v=$('#txv').value.trim();if(!v)return;if(/\s/.test(v)){$('#tm').textContent='Només una paraula!';return}send('text',v)};
      $('#txv').addEventListener('input',()=>{$('#txv').value=$('#txv').value.replace(/\s+/g,'');$('#tm').textContent=''});
      $('#tb').onclick=go;$('#txv').addEventListener('keydown',e=>{if(e.key==='Enter')go()});$('#txv').focus();
      return;
    }
    if(d.g==='text'){
      box.innerHTML=`<h2>${esc(d.title)}</h2><input id="txv" autocomplete="off" autocapitalize="off" placeholder="Escriu la resposta"><div class="row"><button id="tb">Enviar</button></div>`;
      const go=()=>{const v=$('#txv').value.trim();if(v){send('text',v);$('#txv').value=''}};
      $('#tb').onclick=go;$('#txv').addEventListener('keydown',e=>{if(e.key==='Enter')go()});$('#txv').focus();
      return;
    }
  }
};
})();
