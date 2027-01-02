/* SambaParty · música i efectes, sintetitzats amb WebAudio (sense fitxers).
   Música: ambient tranquil de platja (acords suaus i notes espaiades), volum baix. */
(function(){
'use strict';
/* músiques en fitxers a audio/: tauler, minijoc i victoria (en bucle) i entrada i classificacio (curtes).
   Si un fitxer no hi és, sona la cançó d'abans (music.mp3) al tauler i res als minijocs. VOL: volum de cada peça, ajustat perquè totes se sentin igual de fortes (la de victòria, una mica més) */
const BGV=.01,VOL={menu:.28,tauler:.28,minijoc:.25,'minijoc-calma1':.235,'minijoc-calma2':.235,'minijoc-accio':.22,'minijoc-mig':.26,prova:.23,victoria:.34,entrada:.45,classificacio:.45},AU={};let curV=BGV,want=null,held=false,dk=1,dkT=0; /* dk: quant s'abaixa la música mentre parla algú per damunt */
/* corba de potència constant: quan una cançó en tapa una altra, el volum total no fa cap clot */
function fade(a,to,done,ms){if(!a)return;clearInterval(a._ft);const from=a.volume,t0=performance.now(),d=ms||1200;a._ft=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/d);const c=to>from?Math.sin(k*Math.PI/2):1-Math.cos(k*Math.PI/2);a.volume=Math.max(0,Math.min(1,from+(to-from)*c));if(k>=1){clearInterval(a._ft);if(done)done()}},40)}
const fadeBgm=(to,done,ms)=>fade(window.__bgm,to,done,ms);
/* carrega una sola vegada; cb(null) si el fitxer no existeix */
function get(n,cb){if(n in AU){const v=AU[n];if(v&&v.then)v.then(cb);else cb(v);return}
  AU[n]=new Promise(r=>{const a=new Audio('audio/'+n+'.mp3?v=2');a.preload='auto';a.addEventListener('canplaythrough',()=>r(a),{once:true});a.addEventListener('error',()=>r(null),{once:true});a.load()}).then(a=>AU[n]=a);AU[n].then(cb)}
function track(n){if(n==='tauler')n='menu'; /* de moment, a l'illa sona la mateixa cançó del menú */
  want=n;if(!n){const o=window.__bgm;if(o)fade(o,0,()=>o.pause(),900);window.__bgm=null;return} /* track(null): silenci */
  get(n,a=>{if(want!==n)return;let el=a,v=VOL[n];
  if(!a){if(n==='victoria')return; /* sense fitxer de victòria, segueix la que sonava */
    if(n==='tauler'){el=AU.music||(AU.music=new Audio('audio/music.mp3'));v=BGV}else el=null}
  const old=window.__bgm;if(old&&old!==el)fade(old,0,()=>old.pause());window.__bgm=el;curV=v;if(!el)return;
  el.loop=true;if(el!==old){if(el.paused){if(n!=='menu')el.currentTime=0;el.volume=0}el.playbackRate=1} /* si encara s'estava apagant, torna a pujar des d'on és */if(on&&musicOn!==false&&!held){el.play().catch(()=>{});fade(el,v*dk)}})}
let ctx=null,master=null,fx=null,mus=null,lp=null,on=true,musicOn=true,timer=null;
function ac(){
  if(!ctx){
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
    ctx=new A();master=ctx.createGain();master.gain.value=.8;master.connect(ctx.destination);
    lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(master);
    fx=ctx.createGain();fx.gain.value=.55;fx.connect(lp);
    mus=ctx.createGain();mus.gain.value=.05;mus.connect(lp);
  }
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
}
const N=m=>440*Math.pow(2,(m-69)/12);
function tone(f,t,d,type,vol,dest,slide,att){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.2,t+(att||.01));g.gain.exponentialRampToValueAtTime(.0006,t+d);
  o.connect(g);g.connect(dest||fx);o.start(t);o.stop(t+d+.05);
}
function noise(t,d,vol,freq,dest){
  const n=Math.floor(ctx.sampleRate*d),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  const s=ctx.createBufferSource();s.buffer=b;
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq||2000;f.Q.value=.8;
  const g=ctx.createGain();g.gain.setValueAtTime(vol||.1,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  s.connect(f);f.connect(g);g.connect(dest||fx);s.start(t);
}
/* campaneta suau tipus kalimba */
const bell=(m,t,v,d)=>{tone(N(m),t,d||1.2,'sine',v||.12);tone(N(m+12),t,(d||1.2)*.4,'sine',(v||.12)*.25)};
const FX={
  hop(t){tone(N(79),t,.16,'sine',.08,null,N(86))},
  roll(t){for(let i=0;i<10;i++)noise(t+i*.11+Math.random()*.04,.04,.09,1400+Math.random()*900)},
  good(t){[72,76,79].forEach((m,i)=>bell(m,t+i*.1,.12,.8))},
  bad(t){[67,64,60].forEach((m,i)=>bell(m,t+i*.13,.1,.9))},
  chest(t){[84,88,91,96].forEach((m,i)=>bell(m,t+i*.07,.07,.9))},
  swap(t){noise(t,1,.06,900);tone(300,t,1,'sine',.06,null,900)},
  ready(t){bell(69,t,.1,.4)},
  go(t){bell(81,t,.16,.6);bell(88,t+.05,.08,.5)},
  zone(t){[60,67,72,76].forEach((m,i)=>bell(m,t+i*.12,.1,1.4))},
  fanfare(t){bell(76,t,.05,.5);bell(83,t+.09,.04,.6)} /* discret: sona molt sovint */,
  win(t){[72,79,84].forEach((m,i)=>bell(m,t+i*.14,.07,1))},
  rumble(t){for(let i=0;i<8;i++)tone(60+Math.random()*20,t+i*.12,.4,'sine',.2,null,40);noise(t,1.2,.12,200)},
  crash(t){noise(t,.6,.25,500);tone(90,t,.6,'sine',.3,null,40)},
  splash(t){noise(t,.7,.18,1800);noise(t+.1,.5,.1,700)},
  'teló'(t){[[48,55,60,64,67],[53,60,65,69,72],[55,62,67,71,74],[48,60,67,72,76]].forEach((c,i)=>{const u=t+[0,.36,.54,.9][i],d=[.3,.16,.3,2.2][i];c.forEach(m=>{tone(N(m),u,d,'sawtooth',.06,null,null,.02);tone(N(m)*1.004,u,d,'sawtooth',.04,null,null,.03)});tone(70,u,.5,'sine',.4,null,40)});noise(t,1.6,.16,5000);noise(t+.9,2,.2,6000);[84,88,91,96,100].forEach((m,i)=>bell(m,t+1+i*.07,.07,1.4))},
  /* esternut del cíclope del volcà */
  atxim(t){noise(t,.32,.5,1500);noise(t+.02,.6,.3,600);tone(260,t,.38,'sawtooth',.2,null,70)},
  /* reaccions de la sala */
  pet(t,k){const d=k?.28:1.25,v=k?.22:.4;for(let i=0;i<(k?1:3);i++){const s=t+i*d/3;tone(112-i*9+(k?60:0),s,d/(k?1:2.4),'sawtooth',v,null,(k?95:56)-i*4);tone(101-i*8,s+.02,d/(k?1:2.6),'square',v*.4,null,46)}noise(t,d,.12,260)},
  muac(t){noise(t,.06,.35,2600);tone(520,t,.13,'sine',.3,null,1500);tone(1500,t+.1,.12,'sine',.12,null,700)},
  pop(t){noise(t,.05,.3,1800);tone(420,t,.12,'sine',.35,null,1200)},
  infla(t){tone(170,t,.75,'triangle',.2,null,560,.1)},
  estrellat(t){[84,88,91].forEach((m,i)=>bell(m,t+i*.06,.09,.5))},
  riure(t,k){for(let i=0;i<9;i++)tone((k?560:450)-i%5*34,t+i*.135,.1,'triangle',.26,null,(k?380:310)-i%5*22)},
  plor(t,k){if(k){tone(720,t,1,'triangle',.24,null,330,.05);tone(727,t+.05,.95,'sawtooth',.05,null,335,.05)}else for(let i=0;i<3;i++)tone(520-i*40,t+i*.2,.16,'triangle',.2,null,420-i*40)},
  olla(t){tone(240,t,1.1,'sawtooth',.09,null,980,.2);noise(t+.35,.8,.16,3200)},
  foc(t){noise(t,.9,.3,700);noise(t+.05,1.3,.12,1700)},
  crit(t){tone(620,t,.75,'sawtooth',.13,null,1250);tone(1240,t,.6,'triangle',.1,null,1900)},
  tremola(t){for(let i=0;i<9;i++)noise(t+i*.09,.03,.13,2300)},
  apaga(t){tone(440,t,.95,'square',.1,null,55)},
  engega(t){tone(90,t,.4,'square',.1,null,700);bell(88,t+.35,.09,.4)},
  coc(t){tone(520,t,.07,'square',.1,null,380);tone(480,t+.13,.07,'square',.1,null,360);tone(560,t+.26,.24,'square',.12,null,980)},
  closca(t){for(let i=0;i<4;i++)noise(t+i*.05,.03,.3,3000)},
  piu(t){tone(1900,t,.08,'sine',.13,null,2700);tone(2000,t+.12,.09,'sine',.13,null,2900)},
  whoosh(t){noise(t,.6,.1,1200)},
  tick(t){bell(91,t,.05,.15)},
  /* el drac de la corda: mossegada (dents i cop sord) i empassada amb un rotet */
  mos(t){noise(t,.05,.35,2600);tone(170,t,.16,'square',.12,null,60);tone(95,t+.02,.22,'sine',.5,null,45)},
  glup(t,k){t+=k||0;tone(220,t,.16,'sine',.35,null,90);tone(150,t+.18,.2,'sine',.35,null,60);tone(82,t+.62,.4,'sawtooth',.13,null,58)},
  /* k = d'aquí a quants segons ha de sonar */
  tambor(t,k){t+=k||0;tone(120,t,.34,'sine',.6,null,52);tone(240,t,.12,'triangle',.16,null,120);noise(t,.06,.2,1100)},
  /* molla: cada bot més agut (k = 0, 1, 2...) */
  boing(t,k){const f=N(55+(k||0)*4);tone(f,t,.45,'sine',.22,null,f*2.6);tone(f*1.5,t,.25,'triangle',.06,null,f*3)},
  /* moneda per casella: una escala que puja (k = 0, 1, 2...) */
  coin(t,k){const m=79+[0,2,4,7,9,12,14,16][Math.min(7,k||0)];bell(m,t,.11,.5);bell(m+7,t+.06,.06,.4)}
};
/* música: acords amples i notes espaiades, sense percussió */
const PROG=[[57,60,64,67],[53,57,60,64],[48,55,60,64],[55,59,62,67]];
let nextT=0,bar=0;
function scheduleBar(t){
  const ch=PROG[bar%4],len=4.2;
  ch.forEach(m=>tone(N(m),t,len+.8,'sine',.12,mus,null,1.2));
  tone(N(ch[0]-12),t,len+.5,'triangle',.1,mus,null,.8);
  const mel=[ch[3]+12,ch[2]+12,ch[1]+12,ch[2]+12];
  for(let i=0;i<4;i++)if(Math.random()<.65)bell(mel[(i+bar)%4],t+i*1.05+.5,.09,1.6);
  bar++;return len;
}
function tick(){if(!ctx||!musicOn)return;while(nextT<ctx.currentTime+1.5)nextT+=scheduleBarWrap(nextT)}
function scheduleBarWrap(t){const g=mus;return scheduleBar(t)}
/* el navegador no deixa sonar música fins que algú toca la pantalla: al primer toc (o tecla), si la música està parada, la torna a engegar */
['pointerdown','keydown'].forEach(t=>document.addEventListener(t,()=>{const a=window.__bgm;if(a&&a.paused&&on&&musicOn!==false&&!held)a.play().then(()=>fade(a,curV*dk)).catch(()=>{})},true));
/* efectes en fitxer (audio/fx/): [fitxer, volum]. Al tauler, el dau; als minijocs, encert i error en lloc de les campanetes */
const FILE={roll:['dau',.9],compte:['compte',.5],whoosh:['whoosh',.5],fall:['aterra',.8],crash:['cop',.6],cop:['cop',.6],foto:['foto',1]},MGF={good:['encert',.9],bad:['error',.6]},FF={};
function ffGet(f){return FF[f]||(FF[f]=Object.assign(new Audio('audio/fx/'+f+'.mp3?v=2'),{preload:'auto'}))}
if(!window.QRIN)['dau','compte','encert','error','whoosh','aterra','cop','foto'].forEach(ffGet); /* els fa sonar la tele: un mòbil que entra pel QR no se'ls baixa */
/* els cops es repeteixen molt: cada vegada una mica més greu o més agut, perquè no sonin tots iguals */
const VARIA=new Set(['cop','aterra','whoosh']);
/* si el mateix so encara sona, en fa servir un de recanvi (3 com a molt): abans, cada cop tallava en sec l'anterior */
const MES={};function lliure(f){const a=ffGet(f);if(!VARIA.has(f)||a.paused||a.ended)return a;const L=MES[f]||(MES[f]=[]);let b=L.find(x=>x.paused||x.ended);if(!b&&L.length<3)L.push(b=a.cloneNode());return b||a}
function ff(e){if(!on)return;const a=lliure(e[0]);if(VARIA.has(e[0])){a.preservesPitch=false;a.playbackRate=.93+Math.random()*.14}a.currentTime=0;a.volume=e[1];a.play().catch(()=>{})}
/* quina cançó toca a cada minijoc */
let triada=null;
const canco=id=>id==='drac'||id==='corda'?null:['salta','punys','gel','cadires','pica','kart','comba','ganxo','allau','pop'].includes(id)?'minijoc-accio':['golf','castellers','talla','trilero','tren','cec','tira','cegues'].includes(id)?'minijoc-mig':'minijoc-calma'+(1+Math.floor(Math.random()*2));
window.Sfx={
  /* música de fons a l'illa: la cançó, fluixeta i en bucle */
  start(){ac();track('tauler');get('prova',()=>{})},
  warm(){ac()}, /* obrir l'àudio atura la pantalla 0,3 s: es fa mentre hi ha el cartell de càrrega */
  /* canvia la música de fons amb un fos: 'menu', 'tauler', 'minijoc', 'victoria' o null (silenci) */
  track,
  /* peça curta per damunt de la música, que s'abaixa mentre sona: 'entrada' o 'classificacio' */
  jingle(n){if(!on)return;get(n,a=>{if(!a)return;a.loop=false;a.currentTime=0;a.volume=VOL[n];Sfx.duck(true);a.onended=()=>Sfx.duck(false);a.play().catch(()=>Sfx.duck(false))})},
  play(n,k){if(FILE[n])return ff(FILE[n]);if(!on||!ac()||!FX[n])return;try{FX[n](ctx.currentTime+.01,k)}catch(e){}},
  /* so d'un minijoc: encert/error en fitxer, la resta com sempre */
  mgPlay(n,k){if(MGF[n])return ff(MGF[n]);Sfx.play(n,k)},
  toggle(){on=!on;if(ac())master.gain.value=on?.8:0;if(window.__bgm){if(on&&musicOn!==false&&!held){window.__bgm.play().catch(()=>{});fadeBgm(curV*dk,null,300)}else window.__bgm.pause()}return on},
  /* true: música del tauler; false: la del minijoc */
  music(v){track(v?'tauler':null)},
  /* música de cada minijoc, quan comença a jugar-se: el drac i la corda (hi ha el tambor) en silenci; els de moure's, la d'acció; els d'acció mitjana, la del mig; els altres, una de les dues tranquil·les a l'atzar */
  mg(id){track(triada&&triada[0]===id?triada[1]:canco(id));triada=null},
  /* la baixa mentre es fa la prova, perquè entri a l'instant quan comença el joc */
  prep(id){triada=[id,canco(id)];if(triada[1])get(triada[1],()=>{})},
  /* talla la música en sec (true) i la torna a engegar on era (false): cadires musicals */
  hold(v){held=v;const a=window.__bgm;if(!a)return;if(v)a.pause();else if(on&&musicOn!==false){a.play().catch(()=>{});fade(a,curV*dk,null,60)}},
  /* canvia la velocitat (1 = normal) i el volum de la música sense aturar-la: trampes de cadires musicals */
  warp(r,v){const a=window.__bgm;if(!a)return;a.preservesPitch=false;a.playbackRate=r;clearInterval(a._ft);a.volume=Math.min(1,curV*v)},
  duck(v){clearTimeout(dkT);dk=v?.35:1;if(v)dkT=setTimeout(()=>Sfx.duck(false),6000); /* si la veu no arriba a acabar, la música torna igualment */
    const a=window.__bgm;if(a&&!a.paused)fadeBgm(curV*dk,null,300)}
};
})();
