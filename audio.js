/* SambaParty · música i efectes, sintetitzats amb WebAudio (sense fitxers).
   Música: ambient tranquil de platja (acords suaus i notes espaiades), volum baix. */
(function(){
'use strict';
/* volum de la cançó i fos suau (sense talls bruscos) */
const BGV=.01;let fadeT=null;
function fadeBgm(to,done,ms){const a=window.__bgm;if(!a)return;clearInterval(fadeT);const from=a.volume,t0=performance.now(),d=ms||1500;fadeT=setInterval(()=>{const k=Math.min(1,(performance.now()-t0)/d);a.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(k>=1){clearInterval(fadeT);if(done)done()}},40)}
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
  land(t){tone(180,t,.3,'sine',.25,null,90)},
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
  whoosh(t){noise(t,.6,.1,1200)},
  tick(t){bell(91,t,.05,.15)},
  /* molla: cada bot més agut (k = 0, 1, 2...) */
  boing(t,k){const f=N(55+(k||0)*4);tone(f,t,.45,'sine',.22,null,f*2.6);tone(f*1.5,t,.25,'triangle',.06,null,f*3)},
  /* moneda per casella: una escala que puja (k = 0, 1, 2...) */
  coin(t,k){const m=79+[0,2,4,7,9,12,14,16][Math.min(7,k||0)];bell(m,t,.11,.5);bell(m+7,t+.06,.06,.4)},
  /* gran impacte final */
  slam(t){tone(150,t,.5,'sine',.35,null,45);noise(t,.35,.2,700);[72,76,79,84].forEach((m,i)=>bell(m,t+.08+i*.07,.1,1.1))}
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
window.Sfx={
  /* música de fons a l'illa: la cançó, fluixeta i en bucle */
  start(){ac();if(!window.__bgm){const a=new Audio('audio/music.mp3');a.loop=true;a.volume=0;window.__bgm=a}if(on&&musicOn!==false){window.__bgm.play().catch(()=>{});fadeBgm(BGV)}},
  play(n,k){if(!on||!ac()||!FX[n])return;try{FX[n](ctx.currentTime+.01,k)}catch(e){}},
  toggle(){on=!on;if(ac())master.gain.value=on?.8:0;if(window.__bgm){if(on&&musicOn!==false)window.__bgm.play().catch(()=>{});else window.__bgm.pause()}return on},
  music(v){musicOn=v;const a=window.__bgm;if(a){if(v&&on){a.play().catch(()=>{});fadeBgm(BGV)}else fadeBgm(0,()=>a.pause())}},
  duck(v){const a=window.__bgm;if(a&&!a.paused)fadeBgm(v?BGV*.35:BGV,null,300)}
};
})();
