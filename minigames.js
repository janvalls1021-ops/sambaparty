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
  ['En quins Jocs es va córrer la primera marató olímpica?','Atenes 1896|París 1900|Londres 1908|Estocolm 1912'],
  ['La distància de 42,195 km de la marató ve dels Jocs de...','Londres 1908|Atenes 1896|Amsterdam 1928|Berlín 1936'],
  ['Quin és el múscul principal de la inspiració?','Diafragma|Intercostals externs|Escalè|Recte de l\'abdomen'],
  ['Quin és l\'os més llarg del cos humà?','Fèmur|Tíbia|Húmer|Peroné'],
  ['Quin és l\'os més petit del cos humà?','Estrep|Martell|Enclusa|Pisiforme'],
  ['Quin és el nervi més llarg del cos humà?','Ciàtic|Femoral|Vague|Radial'],
  ['Quin tipus de fibra muscular predomina en un maratonià d\'elit?','Tipus I (lentes)|Tipus IIx|Tipus IIa|Totes igual'],
  ['Quin sistema energètic domina en un esprint de 8-10 segons?','ATP-fosfocreatina|Glicòlisi aeròbica|Oxidació de greixos|Cicle de Krebs'],
  ['Quin és el rècord mundial masculí dels 100 m llisos?','9,58 s|9,63 s|9,69 s|9,72 s'],
  ['On es van fer els primers Jocs Olímpics d\'hivern (1924)?','Chamonix|Sankt Moritz|Lake Placid|Oslo'],
  ['Quin país ha organitzat més Jocs Olímpics d\'estiu?','Estats Units|Regne Unit|França|Grècia'],
  ['Quina és l\'articulació més mòbil del cos humà?','Espatlla|Maluc|Genoll|Turmell'],
  ['Quina d\'aquestes proves forma part del decatló?','400 m|200 m|800 m|3.000 m obstacles'],
  ['Quina prova NO forma part de l\'heptatló femení?','Salt amb perxa|Llançament de javelina|800 m|Salt de llargada'],
  ['En quin any va inventar James Naismith el bàsquet?','1891|1905|1878|1920'],
  ['Qui va inventar el voleibol?','William G. Morgan|James Naismith|Walter Camp|Pierre de Coubertin'],
  ['Quina cèl·lula de la sang és clau en la coagulació?','Plaquetes|Limfòcits|Eritròcits|Neutròfils'],
  ['En quina unitat s\'expressa habitualment el VO2 màxim?','ml/kg/min|l/h|mmol/l|bpm'],
  ['Quin és l\'únic esport que s\'ha practicat a la Lluna?','Golf|Beisbol|Futbol|Tennis'],
  ['Quina vitamina sintetitza la pell amb la llum del sol?','Vitamina D|Vitamina C|Vitamina B12|Vitamina K'],
  ['Quin lòbul del cervell processa principalment la visió?','Occipital|Frontal|Temporal|Parietal'],
  ['Qui té més títols de Grand Slam individual masculí?','Novak Djokovic|Rafael Nadal|Roger Federer|Pete Sampras'],
  ['Quin múscul forma part dels isquiotibials?','Bíceps femoral|Recte femoral|Vast intern|Sartori'],
  ['Quin és l\'òrgan que emmagatzema el glucogen a més del múscul?','Fetge|Pàncrees|Melsa|Ronyó']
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
  {w:['sol','platja','sol i platja'],d:[['p','M0 150Q50 140 100 150T200 150V200H0Z','#19b5c9'],['p','M0 170H200V200H0Z','#f4d48c'],['c','100 80 32','#ffd166'],['p','M100 32V14M100 128V146M52 80H34M148 80H166M66 46L54 34M134 46L146 34M66 114L54 126M134 114L146 126',null],['p','M86 76a4 4 0 1 0 1 0M114 76a4 4 0 1 0 1 0M86 92Q100 104 114 92',null]]}
];
async function pintura(list){
  const pts=new Map(list.map(p=>[p,0])),rounds=pickN(DRAW,4);/* ~17 s per dibuix */let n=0;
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
  'Una cosa de fusta','Una excusa per arribar tard a classe','El pitjor regal d\'aniversari','Un esport que hauria de ser olímpic',
  'Una cosa que portaries a una illa deserta','Què diries a un pingüí si el trobessis a la Diagonal','Un nom per a una mascota',
  'Una cosa que no faries mai en un entrenament','Què hi ha a la motxilla d\'un monitor d\'esplai','Un superpoder inútil',
  'El pitjor nom per a un equip de bàsquet','Una cosa que trobaries sota el llit','Un plat que mai demanaries en un restaurant',
  'Una frase que no voldries sentir del teu entrenador','Una cosa que fa soroll'
];
const BOT_RARA=['una cullera pensativa','un pop amb corbata','la meva àvia en patinet','un iogurt de pernil','una piscina de gelatina','un cactus que parla francès','el veí del cinquè','un ascensor rancuniós','mitjons per a gallines'];
async function rara(list){
  const pts=new Map(list.map(p=>[p,0])),qs=pickN(RARA,3);let n=0;
  for(const q of qs){
    n++;info('Ronda '+n+' de '+qs.length+' · guanya la resposta més rara');foot(list,null,p=>pts.get(p)+' pts');
    body(`<div style="display:grid;justify-items:center;gap:16px"><div class="big" style="font-size:clamp(34px,4.4vw,64px);max-width:950px">“${esc(q)}”</div><div style="font:800 20px Nunito;opacity:.85">Escriviu la resposta més rara que se us acudeixi</div></div>`);
    const ans=new Map();
    mgAll(list,{g:'text',title:q+' · escriu la resposta més rara'});
    listen((p,d)=>{if(d.a==='text'&&!ans.has(p)&&String(d.v).trim()){ans.set(p,String(d.v).slice(0,80));mg(p,{g:'msg',msg:'Resposta enviada! Mira la tele'});foot(list,x=>ans.has(x)?'ok':'',x=>pts.get(x)+' pts')}});
    list.filter(p=>p.bot).forEach(p=>setTimeout(()=>{if(!ans.has(p))ans.set(p,BOT_RARA[Math.floor(Math.random()*BOT_RARA.length)])},3000+Math.random()*15000));
    await timerBar(35000,()=>ans.size>=list.length);stop();
    const entries=shuffle([...ans.entries()]);
    if(!entries.length){body('<div class="big">Ningú ha respost!</div>');await sleep(1500);continue}
    const L='ABCDEFGH';
    body(`<div style="display:grid;gap:10px;width:min(900px,100%)">${entries.map(([p,t],i)=>`<div style="background:rgba(255,255,255,.14);border-radius:16px;padding:12px 18px;font:400 28px 'Lilita One'"><b style="color:#ffd166">${L[i]}</b> · ${esc(t)}</div>`).join('')}</div>`);
    let order=null,comment='';
    if(window.AI&&AI.on()){
      info('La IA està decidint...');
      const r=await AI.json(`Ets el jutge divertit d'un joc de festa entre amics universitaris catalans. La consigna era: "${q}". Respostes:\n${entries.map(([p,t],i)=>L[i]+': '+t).join('\n')}\nOrdena-les de la més rara, original i graciosa a la menys. Respon NOMÉS amb JSON: {"ordre":["A","B",...],"comentari":"una frase curta i graciosa en català sobre la guanyadora"}`);
      if(r&&Array.isArray(r.ordre)){order=r.ordre.map(x=>L.indexOf(String(x).trim().toUpperCase()[0])).filter(i=>i>=0&&i<entries.length);entries.forEach((_,i)=>{if(!order.includes(i))order.push(i)});comment=r.comentari||''}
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
    order.forEach((i,k)=>{const p=entries[i][0];pts.set(p,pts.get(p)+Math.max(1,list.length-k)*10)});
    const w=entries[order[0]];X.sfx('fanfare');
    mgAll(list,{g:'msg',msg:'Guanya '+w[0].name+': '+w[1]});
    await table(order.map(i=>({p:entries[i][0],txt:entries[i][1]})),'Guanya '+w[0].name+(comment?' · '+comment:''),4800);
  }
  const ranked=rankBy(list,p=>pts.get(p));ranked.forEach(p=>p.mgLabel=pts.get(p)+' pts');return ranked;
}

/* =============== 9. DE PARAULA A PARAULA =============== */
const PAIRS=[['vaixell','formiga'],['platja','neu'],['pilota','lluna'],['gat','avió'],['pizza','muntanya'],['rellotge','peix'],['guitarra','bosc'],['cotxe','mar'],['llibre','foc'],['sabata','estrella'],['pa','tren'],['bicicleta','xocolata'],['hospital','festa'],['ordinador','platan'],['volcà','gelat']];
const BOT_W=['aigua','mar','sol','casa','arbre','foc','vent','terra','llum','cel','fusta','sal','sorra','roda','camí'];
async function paraules(list){
  const pts=new Map(list.map(p=>[p,0])),rounds=pickN(PAIRS,2);let n=0;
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

/* =============== catàleg =============== */
const GAMES=[
  {id:'cursa',name:'Cursa de cocos',desc:'Toqueu el botó tan ràpid com pugueu',color:'#f77f00',run:cursa},
  {id:'quiz',name:'Pregunta difícil',desc:'Només per a cracks de l\'esport i el cos humà',color:'#2ec4b6',run:quiz},
  {id:'calcula',name:'Calcula',desc:'Qui s\'acosta més al número guanya',color:'#ffb400',run:calcula},
  {id:'pintura',name:'Pinturillo',desc:'Endevineu el dibuix mentre es fa',color:'#e8452c',run:pintura},
  {id:'rara',name:'Resposta rara',desc:'La resposta més estranya guanya',color:'#7b61ff',run:rara},
  {id:'paraules',name:'De paraula a paraula',desc:'Connecteu dues paraules amb el mínim de passes',color:'#3a86ff',run:paraules}
];
/* proves guardades per més endavant: reflexos, memòria, qui és */
const SPARE={reflexos,memoria,quies};
let last=[];
window.Minigames={
  GAMES,
  async play(list,ctx,forced){
    X=ctx;
    const pool=GAMES.filter(g=>!last.includes(g.id));
    const g=forced?GAMES.find(x=>x.id===forced)||pool[0]:pool[Math.floor(Math.random()*pool.length)];
    last=[g.id,...last].slice(0,2);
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
    if(d.g==='text'){
      box.innerHTML=`<h2>${esc(d.title)}</h2><input id="tv" autocomplete="off" autocapitalize="off" placeholder="Escriu la resposta"><div class="row"><button id="tb">Enviar</button></div>`;
      const go=()=>{const v=$('#tv').value.trim();if(v){send('text',v);$('#tv').value=''}};
      $('#tb').onclick=go;$('#tv').addEventListener('keydown',e=>{if(e.key==='Enter')go()});$('#tv').focus();
      return;
    }
  }
};
})();
