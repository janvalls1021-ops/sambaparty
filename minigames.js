/* SambaParty · proves (minijocs). Cada prova dura ~1-2 minuts i retorna la classificació.
   La tele dibuixa la prova; els mòbils reben {t:'ui',mode:'mg',g:<joc>,...} i responen amb {t:'act',a,v}. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pickN=(a,n)=>shuffle(a).slice(0,n);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,'').trim();
const charOf=p=>window.CHARS&&CHARS.find(c=>c.id===p.char);
const headHTML=(p,s)=>charOf(p)?`<img src="${charOf(p).img}" alt="" style="height:${s}px;width:auto">`:`<b style="display:inline-grid;place-items:center;width:${s}px;height:${s}px;border-radius:50%;background:${p.color};color:#fff;font:400 ${s*.5}px 'Lilita One'">${esc(p.name[0])}</b>`;

let X=null; /* context de game.js: {ui, players, sfx, listen} */
let handler=null;
function listen(fn){handler=fn}
function stop(){handler=null}
function mg(p,data){X.ui(p,'mg',data)}
function mgAll(list,data){list.forEach(p=>mg(p,data))}

/* ---------- pantalla de la prova a la tele ---------- */
function css(){
  if($('#mgCss'))return;const st=document.createElement('style');st.id='mgCss';st.textContent=`
#mg{position:absolute;inset:0;z-index:4;display:grid;grid-template-rows:auto 1fr auto;background:linear-gradient(160deg,rgba(11,40,60,.92),rgba(20,70,95,.9));color:#fff;padding:18px 22px;gap:12px;font-family:Nunito,sans-serif}
#mg h2{margin:0;font:400 clamp(28px,3.4vw,44px) "Lilita One",sans-serif;display:flex;justify-content:space-between;align-items:center;gap:12px}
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
.qopts div{background:rgba(255,255,255,.14);border-radius:18px;padding:14px 18px;font:400 26px "Lilita One";display:flex;gap:12px;align-items:center}
.qopts div b{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;font-size:22px;flex:none}
.qopts div.ok{background:#2ec4b6}
.draw{width:min(440px,56vh);aspect-ratio:1;background:#fffdf6;border-radius:26px;box-shadow:0 10px 0 rgba(0,0,0,.3)}
.draw path,.draw circle,.draw ellipse,.draw rect{fill:none;stroke:#1f2d3d;stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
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
const body=h=>{$('#mgBody').innerHTML=h};
const info=t=>{$('#mgInfo').textContent=t};
function foot(list,cls,extra){$('#mgFoot').innerHTML=list.map(p=>`<span class="chip ${cls?cls(p):''}">${headHTML(p,30)}${esc(p.name)}${extra?' · '+esc(extra(p)):''}</span>`).join('')}
async function countdown(){for(const n of['3','2','1']){body(`<div class="big">${n}</div>`);X.sfx('tick');await sleep(700)}body(`<div class="big">Som-hi!</div>`);X.sfx('go');await sleep(500)}
async function timerBar(ms,stopIf){
  const t0=Date.now();if(!$('#mgTimer'))$('#mgBody').insertAdjacentHTML('beforeend','<div class="timer" id="mgTimer" style="position:absolute;bottom:0"><i style="width:100%"></i></div>');
  while(Date.now()-t0<ms){if(stopIf&&stopIf())break;const i=$('#mgTimer i');if(i)i.style.width=(100-(Date.now()-t0)/ms*100)+'%';await sleep(200)}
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
  ['Quants jugadors té un equip de bàsquet a la pista?',['5','4','6','7']],
  ['Quants jugadors per equip hi ha a la pista en voleibol?',['6','5','7','4']],
  ['Quina distància té una marató?','42,195 km|40 km|42 km|45,5 km'],
  ['On es van fer els Jocs Olímpics del 1992?','Barcelona|Atlanta|Seül|Madrid'],
  ['Quants anells té el símbol olímpic?','5|4|6|7'],
  ['Quina és la llargada d\'una piscina olímpica?','50 m|25 m|100 m|33 m'],
  ['Quantes kcal aporta 1 g de greix?','9|4|7|12'],
  ['Quantes kcal aporta 1 g de proteïna?','4|9|7|2'],
  ['On es faran els Jocs Olímpics d\'estiu del 2028?','Los Angeles|Brisbane|París|Tòquio'],
  ['Quin òrgan produeix la insulina?','Pàncrees|Fetge|Ronyó|Melsa'],
  ['Quina fórmula clàssica estima la freqüència cardíaca màxima?','220 − edat|200 − edat|180 + edat|220 + edat'],
  ['Quants jugadors té un equip de futbol sala a la pista?','5|6|7|4'],
  ['Quants jugadors per equip hi ha a la pista en hoquei patins?','5|6|4|7'],
  ['Quina proteïna de la sang transporta l\'oxigen?','Hemoglobina|Insulina|Col·lagen|Queratina'],
  ['Quin país va guanyar el Mundial de futbol del 2010?','Espanya|Països Baixos|Alemanya|Brasil'],
  ['A quina ciutat té la seu el Comitè Olímpic Internacional?','Lausana|Ginebra|Atenes|París'],
  ['Quants quilòmetres fa, aproximadament, una mitja marató?','21,1 km|20 km|25 km|18,5 km'],
  ['Quin és el múscul més gran del cos humà?','Gluti major|Quàdriceps|Pectoral|Bessó'],
  ['Quants ossos té un adult, aproximadament?','206|180|250|312'],
  ['En pàdel, quantes vegades pot botar la pilota al teu camp abans de tornar-la?','1|2|0|3'],
  ['Quants punts val un tir lliure en bàsquet?','1|2|3|0'],
  ['Quants minuts dura una part d\'un partit de futbol?','45|40|30|50'],
  ['Quina és l\'alçada oficial de la cistella de bàsquet?','3,05 m|2,90 m|3,20 m|3,00 m'],
  ['Quants sets cal guanyar en un partit masculí de Grand Slam de tennis?','3|2|4|5']
];
async function quiz(list){
  const pts=new Map(list.map(p=>[p,0])),qs=pickN(QUIZ,6),L=['A','B','C','D'],LC=['#ff5a5f','#ffb400','#2ec4b6','#3a86ff'];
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
    const ri=sh.indexOf(right);$('#qo'+ri).classList.add('ok');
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
  ['Quantes caselles té el tauler de SambaParty?',45,'']
];
async function calcula(list){
  const pts=new Map(list.map(p=>[p,0])),qs=pickN(EST,5);let n=0;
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
const DRAW=[
  {w:['sol'],d:['M100 100m-34 0a34 34 0 1 0 68 0a34 34 0 1 0-68 0','M100 30V8','M100 170v22','M30 100H8','M170 100h22','M50 50L35 35','M150 50l15-15','M50 150l-15 15','M150 150l15 15']},
  {w:['casa'],d:['M45 95v75h110V95','M30 100l70-60 70 60','M85 170v-40h30v40','M60 115h18v18H60z','M122 115h18v18h-18z']},
  {w:['arbre','arbol'],d:['M90 180v-60h20v60','M100 125c-50 0-60-40-35-60-10-30 30-50 45-30 25-20 60 5 45 35 25 25 0 60-55 55z']},
  {w:['peix','pez','pescado'],d:['M40 100c30-45 90-45 120 0-30 45-90 45-120 0z','M160 100l30-28v56z','M70 92a4 4 0 1 0 1 0','M100 75c8 15 8 35 0 50']},
  {w:['cor','corazon'],d:['M100 170C40 125 25 90 45 65c18-22 45-15 55 8 10-23 37-30 55-8 20 25 5 60-55 105z']},
  {w:['estrella'],d:['M100 25l21 48 52 5-39 35 11 51-45-27-45 27 11-51-39-35 52-5z']},
  {w:['lluna','luna'],d:['M125 30a75 75 0 1 0 45 120a60 60 0 1 1-45-120z']},
  {w:['paraigua','paraguas'],d:['M30 100a70 70 0 0 1 140 0','M30 100c10-12 25-12 35 0 10-12 25-12 35 0 10-12 25-12 35 0 10-12 25-12 35 0','M100 100v60c0 15-22 15-22 0']},
  {w:['ulleres','gafas'],d:['M60 105m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0','M140 105m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0','M92 100c5-8 11-8 16 0','M28 100L10 80','M172 100l18-20']},
  {w:['vaixell','barca','barco','veler'],d:['M30 140h140l-25 30H55z','M100 140V30','M100 35l55 95h-55','M95 45l-45 85h45']},
  {w:['muntanya','montana','muntanyes','montanas'],d:['M10 170l60-110 40 70 25-40 55 80z','M55 88l15-28 15 28-8-6-7 8-7-8z']},
  {w:['cotxe','coche','auto'],d:['M20 135v-25l25-5 25-30h60l25 30 25 5v25z','M60 145m-16 0a16 16 0 1 0 32 0a16 16 0 1 0-32 0','M145 145m-16 0a16 16 0 1 0 32 0a16 16 0 1 0-32 0','M78 82v23','M110 82v23']},
  {w:['gat','gato'],d:['M100 120m-50 0a50 45 0 1 0 100 0a50 45 0 1 0-100 0','M58 95l-8-50 35 30','M142 95l8-50-35 30','M80 115a4 4 0 1 0 1 0','M120 115a4 4 0 1 0 1 0','M95 132l5 5 5-5','M60 135H25','M60 145l-32 10','M140 135h35','M140 145l32 10']},
  {w:['bicicleta','bici'],d:['M50 135m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0','M150 135m-32 0a32 32 0 1 0 64 0a32 32 0 1 0-64 0','M50 135l35-50h50l15 50','M85 85l25 50 40-50','M80 75h20','M135 85l-5-20h20']},
  {w:['pilota','pelota','bola','balon'],d:['M100 100m-60 0a60 60 0 1 0 120 0a60 60 0 1 0-120 0','M40 100h120','M100 40v120','M58 58c25 25 25 59 0 84','M142 58c-25 25-25 59 0 84']}
];
async function pintura(list){
  const pts=new Map(list.map(p=>[p,0])),rounds=pickN(DRAW,4);let n=0;
  for(const dr of rounds){
    n++;info('Dibuix '+n+' de '+rounds.length+' · escriviu què és!');foot(list,null,p=>pts.get(p)+' pts');
    body(`<svg class="draw" viewBox="0 0 200 200">${dr.d.map((d,i)=>`<path id="dp${i}" d="${d}" pathLength="1" style="stroke-dasharray:1;stroke-dashoffset:1"/>`).join('')}</svg>`);
    const got=new Map(),t0=Date.now(),D=16000;
    mgAll(list,{g:'text',title:'Què és el dibuix?'});
    listen((p,d)=>{if(d.a!=='text'||got.has(p))return;if(dr.w.includes(norm(d.v))||dr.w.some(w=>norm(d.v).split(' ').includes(w))){got.set(p,Date.now());mg(p,{g:'msg',msg:'Correcte!'});X.sfx('good');foot(list,q=>got.has(q)?'ok':'',q=>pts.get(q)+' pts')}else mg(p,{g:'text',title:'No... torna-ho a provar!'})});
    list.filter(p=>p.bot).forEach(p=>{if(Math.random()<.75)setTimeout(()=>{if(!got.has(p)){got.set(p,Date.now());foot(list,q=>got.has(q)?'ok':'',q=>pts.get(q)+' pts')}},4000+Math.random()*10000)});
    /* el dibuix es fa traç a traç */
    const per=(D*.75)/dr.d.length;
    (async()=>{for(let i=0;i<dr.d.length;i++){const e=$('#dp'+i);if(!e)return;e.style.transition=`stroke-dashoffset ${per}ms linear`;e.style.strokeDashoffset='0';await sleep(per)}})();
    await timerBar(D,()=>got.size>=list.length);stop();
    dr.d.forEach((_,i)=>{const e=$('#dp'+i);if(e){e.style.transition='none';e.style.strokeDashoffset='0'}});
    [...got.entries()].forEach(([p,t])=>pts.set(p,pts.get(p)+Math.max(20,100-Math.round((t-t0)/170))));
    info('Era: '+dr.w[0].toUpperCase());foot(list,q=>got.has(q)?'ok':'bad',q=>pts.get(q)+' pts');
    mgAll(list,{g:'msg',msg:'Era: '+dr.w[0]});
    await sleep(2400);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== catàleg =============== */
const GAMES=[
  {id:'reflexos',name:'Reflexos',desc:'5 rondes: premeu quan es posi verd',color:'#7b61ff',run:reflexos},
  {id:'cursa',name:'Cursa de cocos',desc:'Toqueu el botó tan ràpid com pugueu',color:'#f77f00',run:cursa},
  {id:'memoria',name:'Memòria de colors',desc:'Repetiu la seqüència, cada cop més llarga',color:'#3a86ff',run:memoria},
  {id:'quies',name:'Qui és?',desc:'Endevineu qui és abans que ningú',color:'#ff5a5f',run:quies},
  {id:'quiz',name:'Pregunta ràpida',desc:'Esport i cos humà: encerteu i correu',color:'#2ec4b6',run:quiz},
  {id:'calcula',name:'Calcula',desc:'Qui s\'acosta més al número guanya',color:'#ffb400',run:calcula},
  {id:'pintura',name:'Pinturillo',desc:'Endevineu el dibuix mentre es fa',color:'#e8452c',run:pintura}
];
let last=[];
window.Minigames={
  GAMES,
  async play(list,ctx,forced){
    X=ctx;
    const pool=GAMES.filter(g=>!last.includes(g.id));
    const g=forced?GAMES.find(x=>x.id===forced)||pool[0]:pool[Math.floor(Math.random()*pool.length)];
    last=[g.id,...last].slice(0,3);
    screen(g.name,g.desc,g.color);
    body(`<div class="big">${esc(g.name)}<br><small style="font:800 22px Nunito;opacity:.85">${esc(g.desc)}</small></div>`);
    mgAll(list,{g:'msg',msg:'Prova: '+g.name+' · '+g.desc});
    X.sfx('zone');await sleep(3200);
    const ranked=await g.run(list);
    stop();closeScreen();
    return ranked;
  },
  onAct(p,d){if(handler){handler(p,d);return true}return false},
  /* ---- mòbil ---- */
  phone(d,send,box){
    box.classList.add('mgp');
    if(d.g==='msg'){box.innerHTML=`<h2>SambaParty</h2><p>${esc(d.msg)}</p>`;return}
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
    if(d.g==='text'){
      box.innerHTML=`<h2>${esc(d.title)}</h2><input id="tv" autocomplete="off" autocapitalize="off" placeholder="Escriu la resposta"><div class="row"><button id="tb">Enviar</button></div>`;
      const go=()=>{const v=$('#tv').value.trim();if(v){send('text',v);$('#tv').value=''}};
      $('#tb').onclick=go;$('#tv').addEventListener('keydown',e=>{if(e.key==='Enter')go()});$('#tv').focus();
      return;
    }
  }
};
})();
