/* SambaParty · música i efectes, sintetitzats amb WebAudio (sense fitxers) */
(function(){
'use strict';
let ctx=null,master=null,musicGain=null,on=true,musicTimer=null;
function ac(){
  if(!ctx){
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
    ctx=new A();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination);
    musicGain=ctx.createGain();musicGain.gain.value=.16;musicGain.connect(master);
  }
  if(ctx.state==='suspended')ctx.resume();
  return ctx;
}
function tone(f,t,d,type,vol,dest,slide){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.3,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);
  o.connect(g);g.connect(dest||master);o.start(t);o.stop(t+d+.05);
}
function noise(t,d,vol,freq,dest){
  const n=ctx.sampleRate*d,b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);
  for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
  const s=ctx.createBufferSource();s.buffer=b;
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=freq||3000;f.Q.value=1.2;
  const g=ctx.createGain();g.gain.setValueAtTime(vol||.2,t);g.gain.exponentialRampToValueAtTime(.001,t+d);
  s.connect(f);f.connect(g);g.connect(dest||master);s.start(t);
}
const N=m=>440*Math.pow(2,(m-69)/12);
const FX={
  hop(t){tone(520,t,.12,'square',.07,null,900)},
  roll(t){for(let i=0;i<14;i++)noise(t+i*.085+Math.random()*.03,.05,.25,1800+Math.random()*2500)},
  land(t){tone(160,t,.25,'sine',.5,null,60);noise(t,.08,.3,800)},
  good(t){[72,76,79,84].forEach((m,i)=>tone(N(m),t+i*.08,.25,'triangle',.25))},
  bad(t){[67,63,60,55].forEach((m,i)=>tone(N(m),t+i*.1,.3,'sawtooth',.12))},
  chest(t){for(let i=0;i<10;i++)tone(N(84+Math.floor(Math.random()*12)),t+i*.06,.4,'sine',.15)},
  swap(t){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(1400,t+.6);o.frequency.exponentialRampToValueAtTime(300,t+1.2);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.08,t+.3);g.gain.exponentialRampToValueAtTime(.001,t+1.2);o.connect(g);g.connect(master);o.start(t);o.stop(t+1.3);noise(t,1.1,.12,1200)},
  ready(t){tone(N(69),t,.18,'square',.12)},
  go(t){tone(N(81),t,.35,'square',.18);tone(N(88),t,.35,'square',.1)},
  zone(t){[60,64,67,72,76].forEach((m,i)=>tone(N(m),t+i*.07,.5,'triangle',.18))},
  fanfare(t){[[67,0],[72,.12],[76,.24],[79,.36],[76,.5],[79,.62]].forEach(([m,d])=>{tone(N(m),t+d,.35,'square',.09);tone(N(m-12),t+d,.35,'triangle',.12)})},
  win(t){const seq=[72,72,72,76,79,79,76,79,84];seq.forEach((m,i)=>{tone(N(m),t+i*.15,.4,'square',.1);tone(N(m-12),t+i*.15,.4,'triangle',.15)});for(let i=0;i<12;i++)noise(t+1.4+i*.05,.2,.08,6000)}
};
/* música: marimba tropical sobre C - Am - F - G */
const PROG=[[60,64,67],[57,60,64],[53,57,60],[55,59,62]];
function scheduleBar(t,bar){
  const ch=PROG[bar%4],beat=60/112/2;
  for(let i=0;i<8;i++){
    const m=ch[[0,1,2,1,0,2,1,2][i]]+12+(i===7&&bar%2?2:0);
    tone(N(m),t+i*beat,.28,'sine',.35,musicGain);tone(N(m+12),t+i*beat,.12,'triangle',.08,musicGain);
    if(i%2===0)tone(N(ch[0]-12),t+i*beat,.3,'triangle',.4,musicGain);
    noise(t+i*beat+beat*.5,.04,.06,7000,musicGain);
  }
}
let nextT=0,bar=0;
function musicTick(){if(!ctx)return;while(nextT<ctx.currentTime+1.2){scheduleBar(nextT,bar++);nextT+=8*(60/112/2)}}
window.Sfx={
  start(){if(!ac())return;nextT=ctx.currentTime+.2;if(!musicTimer)musicTimer=setInterval(musicTick,300)},
  play(n){if(!on||!ac()||!FX[n])return;try{FX[n](ctx.currentTime+.01)}catch(e){}},
  toggle(){on=!on;if(ac())master.gain.value=on?.7:0;return on}
};
})();
